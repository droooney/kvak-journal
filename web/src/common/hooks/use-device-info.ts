import { useMediaQuery } from '@/common/hooks/use-media-query';

export type UseDeviceInfo = {
  isMobile: boolean;
  isDesktop: boolean;
};

export function useDeviceInfo(): UseDeviceInfo {
  const isMobile = useMediaQuery('(max-width: 1024px)');

  return {
    isMobile,
    isDesktop: !isMobile,
  };
}
