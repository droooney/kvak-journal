import { Metadata, ResolvingMetadata } from 'next';
import { NextRequest, NextResponse } from 'next/server';
import { ReactNode } from 'react';

import { MaybePromise } from '@/common/types/common';

export type NextParams = {
  [key in string]?: string | string[];
};

export type NextSearchParams = {
  [key in string]?: string | string[];
};

export type NextLayoutProps = {
  children: ReactNode;
  params: Promise<NextParams>;
};

export type NextLayout = (props: NextLayoutProps) => MaybePromise<ReactNode>;

export type NextPageProps = {
  params: Promise<NextParams>;
  searchParams: Promise<NextSearchParams>;
};

export type NextPage = (props: NextPageProps) => MaybePromise<ReactNode>;

export type GenerateMetadataProps = {
  params: Promise<NextParams>;
  searchParams: Promise<NextSearchParams>;
};

export type GenerateMetadata = (props: GenerateMetadataProps, parent: ResolvingMetadata) => MaybePromise<Metadata>;

export type NextRouteProps = {
  params: Promise<NextParams>;
};

export type NextRouteHandler = (request: NextRequest, props: NextRouteProps) => MaybePromise<NextResponse>;
