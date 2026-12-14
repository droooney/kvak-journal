import { Howl } from 'howler';
import { useCallback, useLayoutEffect, useRef } from 'react';

import background from '../../../public/assets/music/background.mp3';

import { Settings, SETTINGS_OPTIONS } from '@/app/hooks/use-settings';
import { useWindowFocus } from '@/app/hooks/use-window-focus';
import { useLocalStorageValue } from '@/common/hooks/use-local-storage-value';

type MusicType = 'background';

const MUSIC_FILE_MAP: Record<MusicType, string> = {
  background,
};

export type UseMusicOptions = {
  autoplay?: boolean;
  loop?: boolean;
};

export type Music = {
  play: () => void;
  pause: () => void;
};

export function useMusic(type: MusicType, options: UseMusicOptions = {}): Music {
  const { autoplay = true, loop = false } = options;

  const howlRef = useRef<Howl | null>(null);

  const isFocused = useWindowFocus();

  const getMusicVolume = useCallback(
    (settings: Settings) => {
      const { musicVolume, muteMusicOnWindowBlur } = settings;

      return !isFocused && muteMusicOnWindowBlur ? 0 : musicVolume;
    },
    [isFocused],
  );

  const { getValue: getSettings } = useLocalStorageValue({
    ...SETTINGS_OPTIONS,
    lazy: true,
    onChange: (settings) => {
      howlRef.current?.volume(getMusicVolume(settings));
    },
  });

  useLayoutEffect(() => {
    if (howlRef.current) {
      return;
    }

    howlRef.current = new Howl({
      src: MUSIC_FILE_MAP[type],
      autoplay,
      loop,
      volume: getMusicVolume(getSettings()),
    });
  }, [autoplay, getMusicVolume, getSettings, loop, type]);

  useLayoutEffect(() => {
    howlRef.current?.loop(loop);
  }, [loop]);

  useLayoutEffect(() => {
    howlRef.current?.volume(getMusicVolume(getSettings()));
  }, [getMusicVolume, getSettings]);

  useLayoutEffect(() => {
    return () => {
      howlRef.current?.unload();

      howlRef.current = null;
    };
  }, []);

  return {
    play: () => {
      howlRef.current?.play();
    },
    pause: () => {
      howlRef.current?.pause();
    },
  };
}
