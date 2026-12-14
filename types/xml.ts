import { ZodType, z } from 'zod';

export const XmlElement: ZodType<XmlElement> = z
  .object({
    ':@': z.optional(z.record(z.string(), z.string())),
    '#text': z.optional(z.string()),
  })
  .and(
    z.looseRecord(
      z.string().refine((key) => key !== ':@' && key !== '#text'),
      z.lazy(() => z.array(XmlElement)),
    ),
  );

export type XmlElement = {
  [Type in string]?: XmlElement[];
} & {
  ':@'?: Partial<Record<string, string>>;
  '#text'?: string;
};

export const Xml = z.array(XmlElement);

export type Xml = z.output<typeof Xml>;
