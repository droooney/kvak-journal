import Link from 'next/link';
import { ComponentProps, FC, HTMLAttributeAnchorTarget } from 'react';

import styles from './ButtonLink.module.scss';

import { Button, ButtonProps } from '@/app/components/Button';

export type ButtonLinkProps = ButtonProps & {
  href: ComponentProps<typeof Link>['href'];
  target?: HTMLAttributeAnchorTarget | undefined;
};

export const ButtonLink: FC<ButtonLinkProps> = (props) => {
  const { className, href, target, ...buttonProps } = props;

  return (
    <Link className={styles.root} href={href} target={target} tabIndex={-1}>
      <Button className={className} {...buttonProps} />
    </Link>
  );
};
