import { Howl } from 'howler';
import { useCallback, useLayoutEffect, useRef } from 'react';

import click1 from '../../../public/assets/sfx/click1.mp3';
import close1 from '../../../public/assets/sfx/close1.mp3';
import close2 from '../../../public/assets/sfx/close2.mp3';
import error1 from '../../../public/assets/sfx/error1.mp3';
import open1 from '../../../public/assets/sfx/open1.mp3';
import open2 from '../../../public/assets/sfx/open2.mp3';
import success1 from '../../../public/assets/sfx/success1.mp3';
import tap1 from '../../../public/assets/sfx/tap1.mp3';
import tap2 from '../../../public/assets/sfx/tap2.mp3';
import tap3 from '../../../public/assets/sfx/tap3.mp3';
import tap4 from '../../../public/assets/sfx/tap4.mp3';

import { Settings, SETTINGS_OPTIONS } from '@/app/hooks/use-settings';
import { useWindowFocus } from '@/app/hooks/use-window-focus';
import { useLocalStorageValue } from '@/common/hooks/use-local-storage-value';

type SoundType =
  | 'tap1'
  | 'tap2'
  | 'tap3'
  | 'tap4'
  | 'open1'
  | 'open2'
  | 'click1'
  | 'close1'
  | 'close2'
  | 'error1'
  | 'success1';

const SOUNDS_FILE_MAP: Record<SoundType, string> = {
  tap1,
  tap2,
  tap3,
  tap4,
  open1,
  open2,
  click1,
  close1,
  close2,
  error1,
  success1,
};

const SOUND_COEFFICIENTS: Partial<Record<SoundType, number>> = {
  success1: 0.2,
};

export type Sfx = {
  play: () => void;
};

export function useSfx(type: SoundType): Sfx {
  const howlRef = useRef<Howl | null>(null);

  const isFocused = useWindowFocus();

  const getSoundVolume = useCallback(
    (settings: Settings) => {
      const { sfxVolume, muteMusicOnWindowBlur } = settings;

      return !isFocused && muteMusicOnWindowBlur ? 0 : sfxVolume * (SOUND_COEFFICIENTS[type] ?? 1);
    },
    [isFocused, type],
  );

  const { getValue: getSettings } = useLocalStorageValue({
    ...SETTINGS_OPTIONS,
    lazy: true,
    onChange: (settings) => {
      howlRef.current?.volume(getSoundVolume(settings));
    },
  });

  useLayoutEffect(() => {
    howlRef.current = new Howl({
      src: SOUNDS_FILE_MAP[type],
      volume: getSoundVolume(getSettings()),
    });
  }, [getSettings, getSoundVolume, type]);

  useLayoutEffect(() => {
    howlRef.current?.volume(getSoundVolume(getSettings()));
  }, [getSoundVolume, getSettings]);

  useLayoutEffect(() => {
    return () => {
      const unload = () => {
        howlRef.current?.unload();

        howlRef.current = null;
      };

      if (howlRef.current?.playing()) {
        howlRef.current?.once('end', unload);
      } else {
        unload();
      }
    };
  }, []);

  return {
    play: () => {
      // howlRef.current?.seek(0);
      howlRef.current?.play();
    },
  };
}
