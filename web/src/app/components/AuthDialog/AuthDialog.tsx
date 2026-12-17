'use client';

import { useMutation } from '@tanstack/react-query';
import clsx from 'clsx';
import { useRouter } from 'next/navigation';
import { FC, useCallback, useState } from 'react';
import { z } from 'zod';

import styles from './AuthDialog.module.scss';

import { Dialog } from '@/app/components/Dialog';
import { DialogActions } from '@/app/components/DialogActions';
import { LoadingButton } from '@/app/components/LoadingButton';
import { Text } from '@/app/components/Text';
import { useTRPC } from '@/app/trpc/browser';
import { Flex } from '@/common/components/Flex';
import { BrandGoogleFilledIcon } from '@/common/components/icons/BrandGoogleFilledIcon';
import { BrandTelegramIcon } from '@/common/components/icons/BrandTelegramIcon';
import { WithClassName } from '@/common/types/react';

type AuthDialogProps = WithClassName & {
  telegramClientId: number;
  googleClientId: string;
};

export const AuthDialog: FC<AuthDialogProps> = (props) => {
  const { className, telegramClientId, googleClientId } = props;

  const [isError, setIsError] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isTelegramPending, setIsTelegramPending] = useState(false);
  const [isGooglePending, setIsGooglePending] = useState(false);

  const router = useRouter();

  const trpc = useTRPC();
  const { mutateAsync: telegramLogin } = useMutation(trpc.telegramLogin.mutationOptions());
  const { mutateAsync: googleLogin } = useMutation(trpc.googleLogin.mutationOptions());

  const isPending = isTelegramPending || isGooglePending;

  const handleTelegramLogin = useCallback(async () => {
    if (isPending) {
      return;
    }

    setIsTelegramPending(true);

    // eslint-disable-next-line react-hooks/todo
    try {
      const data = await new Promise((resolve) => {
        window.Telegram.Login.auth(
          {
            client_id: telegramClientId,
            scope: ['write'],
            lang: 'ru',
          },
          resolve,
        );
      });

      const parsed = z
        .object({
          id_token: z.string(),
        })
        .safeParse(data);

      if (!parsed.success) {
        setIsError(true);

        return;
      }

      await telegramLogin({
        idToken: parsed.data.id_token,
      });

      setIsSuccess(true);

      router.refresh();
    } catch (err) {
      setIsError(true);
    } finally {
      setIsTelegramPending(false);
    }
  }, [isPending, telegramLogin, router, telegramClientId]);

  const handleGoogleLogin = useCallback(async () => {
    if (isPending) {
      return;
    }

    setIsGooglePending(true);

    // eslint-disable-next-line react-hooks/todo
    try {
      const { promise, resolve, reject } = Promise.withResolvers();

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: resolve,
      });
      window.google.accounts.id.prompt((notification) => {
        if (notification.isSkippedMoment()) {
          reject();
        }
      });

      const credentialResponse = await promise;

      const parsed = z
        .object({
          credential: z.string(),
        })
        .safeParse(credentialResponse);

      if (!parsed.success) {
        setIsError(true);

        return;
      }

      await googleLogin({
        credential: parsed.data.credential,
      });

      setIsSuccess(true);

      router.refresh();
    } catch (err) {
      setIsError(true);
    } finally {
      setIsGooglePending(false);
    }
  }, [googleClientId, googleLogin, isPending, router]);

  return (
    <Dialog
      className={clsx(styles.root, className)}
      title={isSuccess ? 'Доступ разрешен' : isError ? 'Ошибка' : 'Доступ ограничен'}
      open
      width={450}
    >
      <Flex direction="column" gap={4}>
        <Text>
          {isSuccess ? (
            'Авторизация прошла успешно'
          ) : isError ? (
            'Произошла ошибка, попробуйте снова'
          ) : (
            <span>
              Авторизуйтесь, чтобы получить доступ к дневнику
              <span className={styles.mobileWarning}>. Рекомендуется использовать компьютер.</span>
            </span>
          )}
        </Text>

        {!isSuccess && (
          <DialogActions direction="column">
            <LoadingButton isLoading={isTelegramPending} iconLeft={<BrandTelegramIcon />} onClick={handleTelegramLogin}>
              Зайти с Telegram
            </LoadingButton>

            <LoadingButton isLoading={isGooglePending} iconLeft={<BrandGoogleFilledIcon />} onClick={handleGoogleLogin}>
              Зайти с Google
            </LoadingButton>
          </DialogActions>
        )}
      </Flex>
    </Dialog>
  );
};
