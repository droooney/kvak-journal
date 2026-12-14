import { useSfx } from '@/app/hooks/use-sfx';
import { useIsOpen, UseIsOpen } from '@/common/hooks/use-is-open';

export type OpenOptions = {
  withSfx?: boolean;
};

export type CloseOptions = {
  withSfx?: boolean;
};

export type UseDialogOptions = {
  type?: 'error';
  initialOpen?: boolean;
};

export type UseDialog = Omit<UseIsOpen, 'componentProps' | 'open' | 'close'> & {
  componentProps: Omit<UseIsOpen['componentProps'], 'onClose'> & {
    onClose: (options?: CloseOptions) => void;
  };
  open: (options?: OpenOptions) => void;
  close: (options?: CloseOptions) => void;
};

export function useDialog(options: UseDialogOptions = {}): UseDialog {
  const { type, initialOpen } = options;

  const dialog = useIsOpen(initialOpen);

  const openSfx = useSfx('open2');
  const errorSfx = useSfx('error1');
  const closeSfx = useSfx('close1');

  const playOpen = () => {
    if (type === 'error') {
      errorSfx.play();
    } else {
      openSfx.play();
    }
  };

  const open = (options: OpenOptions = {}) => {
    const { withSfx = true } = options;

    if (!dialog.isOpen && withSfx) {
      playOpen();
    }

    dialog.open();
  };

  const close = (options: CloseOptions = {}) => {
    const { withSfx = true } = options;

    if (dialog.isOpen && withSfx) {
      closeSfx.play();
    }

    dialog.close();
  };

  return {
    ...dialog,
    componentProps: {
      ...dialog.componentProps,
      onClose: close,
    },
    open,
    close,
    setValue: (open) => {
      if (open && dialog.isOpen) {
        playOpen();
      } else if (!open && dialog.isOpen) {
        closeSfx.play();
      }

      dialog.setValue(open);
    },
  };
}
