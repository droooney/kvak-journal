import { DEFAULT_THEME, Theme, THEME_COOKIE_NAME } from '@/app/constants/theme';
import { useCookie } from '@/common/hooks/use-cookie';

export function useTheme() {
  const { value: theme, setValue: setTheme } = useCookie({
    name: THEME_COOKIE_NAME,
    schema: Theme,
    defaultValue: DEFAULT_THEME,
  });

  return {
    theme,
    setTheme,
  };
}
