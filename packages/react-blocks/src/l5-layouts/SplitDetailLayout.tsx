import * as React from 'react';

export interface SplitDetailLayoutProps {
  aside?: React.ReactNode;
  main?: React.ReactNode;
}

export function SplitDetailLayout({ aside, main }: SplitDetailLayoutProps) {
  return (
    <div className="grid grid-cols-12 gap-6">
      <div className="col-span-12 lg:col-span-4">{aside}</div>
      <div className="col-span-12 lg:col-span-8">{main}</div>
    </div>
  );
}
