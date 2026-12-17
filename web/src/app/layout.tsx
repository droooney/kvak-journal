import '@/app/styles/reset.scss';
import '@/app/styles/globals.scss';

import clsx from 'clsx';
import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import Image from 'next/image';

import styles from './layout.module.scss';

import { AuthDialog } from '@/app/components/AuthDialog';
import { BackgroundMusic } from '@/app/components/BackgroundMusic';
import { ClientProviders } from '@/app/components/ClientProviders';
import { DEFAULT_THEME, Theme, THEME_COOKIE_NAME } from '@/app/constants/theme';
import { makeTrpcClient } from '@/app/trpc/client';
import { Flex } from '@/common/components/Flex';
import { NextLayout } from '@/common/types/next';
import backgroundImage from '@/images/background.jpeg';

export const metadata: Metadata = {
  title: 'Дневник Квака',
};

const RootLayout: NextLayout = async (props) => {
  const { children } = props;

  const cookieValues = await cookies();
  const trpcClient = makeTrpcClient(await headers());

  const userInfo = await trpcClient.getUserInfo.query();

  return (
    <ClientProviders>
      <html lang="ru">
        <head>
          <script async src="https://oauth.telegram.org/js/telegram-login.js" />
          <script async src="https://accounts.google.com/gsi/client"></script>
        </head>

        <body>
          <div
            className={clsx(
              styles.root,
              styles[`theme_${Theme.safeParse(cookieValues.get(THEME_COOKIE_NAME)?.value)?.data ?? DEFAULT_THEME}`],
            )}
            data-root
          >
            <Image className={styles.background} src={backgroundImage} alt="Background" />

            <BackgroundMusic />

            <Flex className={styles.content} direction="column">
              {userInfo ? (
                children
              ) : (
                <AuthDialog
                  telegramClientId={Number(process.env.KVAK_TELEGRAM_CLIENT_ID)}
                  googleClientId={process.env.KVAK_GOOGLE_CLIENT_ID ?? ''}
                />
              )}
            </Flex>
          </div>
        </body>
      </html>
    </ClientProviders>
  );
};

export default RootLayout;
