import * as React from 'react';

export interface DashboardGridLayoutProps {
  children?: React.ReactNode;
}

export function DashboardGridLayout({ children }: DashboardGridLayoutProps) {
  return <div className="grid grid-cols-12 gap-5">{children}</div>;
}
