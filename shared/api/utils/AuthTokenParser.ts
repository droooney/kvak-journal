import { TRPCError } from '@trpc/server';
import jwt from 'jsonwebtoken';
import jwksClient, { JwksClient } from 'jwks-rsa';
import { z, ZodType } from 'zod';

import { withRetries } from '../../utils/promise';

export type AuthTokenParserOptions<TokenData> = {
  jwksUri: string;
  issuer: string;
  audience: string;
  tokenDataSchema: ZodType<TokenData>;
};

export class AuthTokenParser<TokenData> {
  readonly client: JwksClient;
  readonly issuer: string;
  readonly audience: string;
  readonly tokenDataSchema: ZodType<TokenData>;

  constructor(options: AuthTokenParserOptions<TokenData>) {
    this.client = jwksClient({
      jwksUri: options.jwksUri,
    });
    this.issuer = options.issuer;
    this.audience = options.audience;
    this.tokenDataSchema = options.tokenDataSchema;
  }

  async parse(token: string): Promise<TokenData> {
    return await withRetries({
      retriesCount: 5,
      timeout: 500,
      task: () =>
        new Promise<TokenData>((resolve, reject) => {
          jwt.verify(
            token,
            (header, callback) => {
              this.client.getSigningKey(header.kid, function (err, key) {
                if (err || !key) {
                  callback(err);
                } else {
                  callback(null, key.getPublicKey());
                }
              });
            },
            {
              algorithms: ['RS256'],
              ignoreExpiration: false,
              audience: this.audience,
              issuer: this.issuer,
              complete: true,
            },
            (err, decoded) => {
              if (err || !decoded) {
                reject(err);

                return;
              }

              const parsed = this.tokenDataSchema.safeParse(decoded.payload);

              if (!parsed.success) {
                reject(
                  new TRPCError({
                    code: 'BAD_REQUEST',
                  }),
                );

                return;
              }

              resolve(parsed.data);
            },
          );
        }),
    });
  }
}
