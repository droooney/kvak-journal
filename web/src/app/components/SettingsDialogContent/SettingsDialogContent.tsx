import clsx from 'clsx';
import { FC } from 'react';

import styles from './SettingsDialogContent.module.scss';

import { Checkbox } from '@/app/components/Checkbox';
import { OptionsSlider } from '@/app/components/OptionsSlider';
import { RangeInput } from '@/app/components/RangeInput';
import { Text } from '@/app/components/Text';
import { Theme } from '@/app/constants/theme';
import { useSettings } from '@/app/hooks/use-settings';
import { useTheme } from '@/app/hooks/use-theme';
import { Flex } from '@/common/components/Flex';
import { useFullscreenInfo } from '@/common/hooks/use-fullscreen-info';
import { WithClassName } from '@/common/types/react';

type SettingsDialogContentProps = WithClassName & {};

const THEME_NAMES: Record<Theme, string> = {
  system: 'Системная',
  light: 'Светлая',
  dark: 'Темная',
};

export const SettingsDialogContent: FC<SettingsDialogContentProps> = (props) => {
  const { className } = props;

  const { settings, setSetting } = useSettings();
  const { theme, setTheme } = useTheme();

  const fullscreenInfo = useFullscreenInfo();

  const adjustedMusicVolume = Math.round(settings.musicVolume * 100);
  const adjustedSfxVolume = Math.round(settings.sfxVolume * 100);

  return (
    <Flex className={clsx(styles.root, className)} direction="column" gap={4}>
      <div className={styles.settingRow}>
        <Text type="r3">Тема</Text>

        <div className={styles.settingValue}>
          <OptionsSlider
            className={styles.optionsSlider}
            options={Theme.options.map((theme) => ({
              value: theme,
              label: THEME_NAMES[theme],
            }))}
            value={theme}
            onChange={setTheme}
          />
        </div>
      </div>

      <div className={styles.settingRow}>
        <Text type="r3">Музыка</Text>

        <div className={styles.settingValue}>
          <RangeInput
            className={styles.rangeInput}
            value={adjustedMusicVolume}
            min={0}
            max={100}
            step={1}
            onChange={(newValue) => {
              setSetting('musicVolume', newValue / 100);
            }}
          />
        </div>
      </div>

      <div className={styles.settingRow}>
        <Text type="r3">Эффекты</Text>

        <div className={styles.settingValue}>
          <RangeInput
            className={styles.rangeInput}
            value={adjustedSfxVolume}
            min={0}
            max={100}
            step={1}
            onChange={(newValue) => {
              setSetting('sfxVolume', newValue / 100);
            }}
          />
        </div>
      </div>

      {fullscreenInfo.isSupported && (
        <div className={styles.settingRow}>
          <Text type="r3">Полный экран</Text>

          <div className={styles.settingValue}>
            <Checkbox
              checked={fullscreenInfo.isEnabled}
              disabled={fullscreenInfo.isBrowserFullscreen}
              onChange={async (checked) => {
                if (checked) {
                  await document.documentElement.requestFullscreen({
                    navigationUI: 'hide',
                  });
                } else {
                  await document.exitFullscreen();
                }
              }}
            />
          </div>
        </div>
      )}

      <div className={styles.settingRow}>
        <Text type="r3">Звук только при фокусе окна</Text>

        <div className={styles.settingValue}>
          <Checkbox
            checked={settings.muteMusicOnWindowBlur}
            onChange={(checked) => {
              setSetting('muteMusicOnWindowBlur', checked);
            }}
          />
        </div>
      </div>

      <div className={styles.settingRow}>
        <Text type="r3">Ошибки в секции правил</Text>

        <div className={styles.settingValue}>
          <Checkbox
            checked={settings.showErrorsInRules}
            onChange={(checked) => {
              setSetting('showErrorsInRules', checked);
            }}
          />
        </div>
      </div>

      <div className={styles.settingRow}>
        <Text type="r3">Ошибки на поле</Text>

        <div className={styles.settingValue}>
          <Checkbox
            checked={settings.showErrorsOnMap}
            onChange={(checked) => {
              setSetting('showErrorsOnMap', checked);
            }}
          />
        </div>
      </div>

      <div className={clsx(styles.settingRow, styles.desktopOnly)}>
        <Text type="r3">Памятка управления</Text>

        <div className={styles.settingValue}>
          <Checkbox
            checked={settings.showControlsPanel}
            onChange={(checked) => {
              setSetting('showControlsPanel', checked);
            }}
          />
        </div>
      </div>
    </Flex>
  );
};
