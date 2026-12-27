'use client';

// Loading shape for Billing (replaces upstream's purple spinner): the title,
// the current plan with its figures, then AI credits and the invoices.
import React, { FC } from 'react';
import {
  Skeleton,
  TidllyScope,
} from '@gitroom/frontend/components/tidlly/ui';

export const BillingSkeleton: FC = () => (
  <TidllyScope className="tdw-billing-page">
    <div className="tdw-billing-head" aria-busy="true">
      <div className="grid gap-[8px]">
        <Skeleton width={260} height={30} />
        <Skeleton width={320} />
      </div>
    </div>
    <section className="tdw-sub">
      <div className="grid gap-[8px]">
        <Skeleton width={80} />
        <Skeleton width={180} height={30} />
        <Skeleton width={140} height={36} />
      </div>
      <div className="tdw-sub-stats">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="grid gap-[8px]">
            <Skeleton width="40%" />
            <Skeleton width={96} height={26} />
            <Skeleton height={6} radius={999} />
          </div>
        ))}
      </div>
    </section>
    <Skeleton height={180} radius={20} />
    <Skeleton height={220} radius={20} />
  </TidllyScope>
);
