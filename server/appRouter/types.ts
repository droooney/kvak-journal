import { z } from 'zod';

export const SolveResult = z.union([
  z.object({
    code: z.enum(['invalid']),
    isValid: z.literal(false),
  }),
  z.object({
    code: z.enum(['new', 'existing']),
    isValid: z.literal(true),
  }),
]);

export type SolveResult = z.output<typeof SolveResult>;
