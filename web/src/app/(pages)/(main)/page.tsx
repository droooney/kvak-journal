import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { Map } from '@/app/(pages)/(main)/components/Map';
import { urls } from '@/app/constants/urls';
import { makeTrpcClient } from '@/app/trpc/client';
import { NextPage } from '@/common/types/next';

const MainPage: NextPage = async () => {
  const trpcClient = makeTrpcClient(await headers());

  const userInfo = await trpcClient.getUserInfo.query();

  if (!userInfo) {
    return redirect(urls.ROOT);
  }

  return <Map userInfo={userInfo} />;
};

export default MainPage;
