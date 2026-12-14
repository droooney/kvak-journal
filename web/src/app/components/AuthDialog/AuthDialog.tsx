'use client';

import { useMutation } from '@tanstack/react-query';
import clsx from 'clsx';
import { useRouter } from 'next/navigation';
import { FC, useCallback, useState } from 'react';
import { z } from 'zod';

import styles from './AuthDialog.module.scss';

import { Dialog } from '@/app/components/Dialog';
import { DialogActions } from '@/app/components/DialogActions';
import { LoadingButton } from '@/app/components/LoadingButton';
import { Text } from '@/app/components/Text';
import { useTRPC } from '@/app/trpc/browser';
import { Flex } from '@/common/components/Flex';
import { BrandTelegramIcon } from '@/common/components/icons/BrandTelegramIcon';
import { WithClassName } from '@/common/types/react';

type AuthDialogProps = WithClassName & {
  telegramClientId: number;
  noAuthLogin: boolean;
};

declare global {
  interface Window {
    onTelegramAuthCompleted?: (data: unknown) => void;
  }
}

export const AuthDialog: FC<AuthDialogProps> = (props) => {
  const { className, telegramClientId, noAuthLogin: propsNoAuthLogin } = props;

  const [isError, setIsError] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const router = useRouter();

  const trpc = useTRPC();
  const { mutateAsync: noAuthLogin } = useMutation(trpc.noAuthLogin.mutationOptions());
  const { mutateAsync: login } = useMutation(trpc.login.mutationOptions());

  const handleNoAuthLogin = useCallback(async () => {
    if (isPending) {
      return;
    }

    setIsPending(true);

    // eslint-disable-next-line react-hooks/todo
    try {
      await noAuthLogin();

      setIsSuccess(true);

      router.refresh();
    } catch (err) {
      setIsError(true);
    } finally {
      setIsPending(false);
    }
  }, [isPending, noAuthLogin, router]);

  const handleLogin = useCallback(async () => {
    if (isPending) {
      return;
    }

    setIsPending(true);

    // eslint-disable-next-line react-hooks/todo
    try {
      const data = await new Promise((resolve) => {
        window.Telegram.Login.auth(
          {
            client_id: telegramClientId,
            scope: ['write'],
            lang: 'ru',
          },
          resolve,
        );
      });

      const parsed = z
        .object({
          id_token: z.string(),
        })
        .safeParse(data);

      if (!parsed.success) {
        setIsError(true);

        return;
      }

      await login({
        idToken: parsed.data.id_token,
      });

      setIsSuccess(true);

      router.refresh();
    } catch (err) {
      setIsError(true);
    } finally {
      setIsPending(false);
    }
  }, [isPending, login, router, telegramClientId]);

  return (
    <Dialog
      className={clsx(styles.root, className)}
      title={isSuccess ? 'Доступ разрешен' : isError ? 'Ошибка' : 'Доступ ограничен'}
      open
      width={450}
    >
      <Flex direction="column" gap={4}>
        <Text>
          {isSuccess ? (
            'Авторизация прошла успешно'
          ) : isError ? (
            'Произошла ошибка, попробуйте снова'
          ) : (
            <span>
              Авторизуйтесь, чтобы получить доступ к дневнику
              <span className={styles.mobileWarning}>. Рекомендуется использовать компьютер.</span>
            </span>
          )}
        </Text>

        {!isSuccess && (
          <DialogActions>
            <LoadingButton
              isLoading={isPending}
              iconLeft={<BrandTelegramIcon />}
              onClick={propsNoAuthLogin ? handleNoAuthLogin : handleLogin}
            >
              Зайти с Telegram
            </LoadingButton>
          </DialogActions>
        )}
      </Flex>
    </Dialog>
  );
};
