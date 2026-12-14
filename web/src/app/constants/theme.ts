import { z } from 'zod';

export const Theme = z.enum(['system', 'light', 'dark']);

export type Theme = z.output<typeof Theme>;

export const THEME_COOKIE_NAME = 'settings.theme';
export const DEFAULT_THEME: Theme = 'system';
