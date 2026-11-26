import * as React from 'react';

export interface SingleColumnLayoutProps {
  children?: React.ReactNode;
}

export function SingleColumnLayout({ children }: SingleColumnLayoutProps) {
  return <div className="flex flex-col gap-5">{children}</div>;
}
