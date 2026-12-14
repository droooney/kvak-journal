import { Children, FC, Fragment, ReactNode } from 'react';

type JoinWithNodeProps = {
  children: ReactNode;
  node: ReactNode;
};

export const JoinWithNode: FC<JoinWithNodeProps> = (props) => {
  const { children, node } = props;

  // Children.toArray().map вместо Children.map, чтобы сразу отфильтровать null, undefined, false
  return Children.toArray(children).map((child, index) => (
    <Fragment key={index}>
      {index > 0 && node}
      {child}
    </Fragment>
  ));
};
