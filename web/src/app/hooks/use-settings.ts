import { z } from 'zod';

import { useLocalStorageValue } from '@/common/hooks/use-local-storage-value';

export const Settings = z.object({
  musicVolume: z.number().min(0).max(1),
  sfxVolume: z.number().min(0).max(1),
  muteMusicOnWindowBlur: z.boolean(),
  showErrorsInRules: z.boolean(),
  showErrorsOnMap: z.boolean(),
  showControlsPanel: z.boolean(),
});

export type Settings = z.output<typeof Settings>;

export const SETTINGS_OPTIONS = {
  key: 'settings/values',
  schema: Settings,
  defaultValue: {
    musicVolume: 0.2,
    sfxVolume: 1,
    muteMusicOnWindowBlur: true,
    showErrorsInRules: true,
    showErrorsOnMap: true,
    showControlsPanel: true,
  },
};

export function useSettings() {
  const { value, setValue } = useLocalStorageValue(SETTINGS_OPTIONS);

  return {
    settings: value,
    setSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => {
      setValue((settings) => ({
        ...settings,
        [key]: value,
      }));
    },
  };
}
