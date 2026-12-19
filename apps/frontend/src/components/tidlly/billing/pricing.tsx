'use client';

// Pricing pieces shared by the paywall and Billing: the Monthly/Yearly control
// with the yearly saving, the USD formatter and the check list.
import React, { FC } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  Icon,
  Pill,
  RollingNumber,
  SegmentedControl,
} from '@gitroom/frontend/components/tidlly/ui';

export type BillingPeriod = 'MONTHLY' | 'YEARLY';

export const formatUsd = (n: number) => {
  const r = Math.round(n * 100) / 100;
  const digits = Number.isInteger(r) ? 0 : 2;
  return `$${r.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
};

// A price with its cents set smaller ($7.99 → $7 and .99), kept left to right
// on Arabic pages (RollingNumber). A new value (Monthly ↔ Yearly) rolls its
// digits column by column, cents included; the cents fold away on a whole price.
export const PriceAmount: FC<{ value: number; className?: string }> = ({
  value,
  className,
}) => (
  <span className={className}>
    <RollingNumber
      value={value}
      decimals={2}
      digits={3}
      group=","
      prefix="$"
      label={formatUsd(value)}
      fractionClassName="tdw-price-cents"
    />
  </span>
);

export const PeriodToggle: FC<{
  value: BillingPeriod;
  onChange: (v: BillingPeriod) => void;
  save: number;
}> = ({ value, onChange, save }) => {
  const t = useT();
  return (
    <div className="pz-pricing-toggle">
      <SegmentedControl<BillingPeriod>
        label={t('tdw_billing_period', 'Billing period')}
        value={value}
        onChange={onChange}
        options={[
          { value: 'MONTHLY', label: t('tdw_monthly', 'Monthly') },
          { value: 'YEARLY', label: t('tdw_yearly', 'Yearly') },
        ]}
      />
      {save > 0 ? (
        <Pill tone="ok">
          {t('tdw_save_percent', 'Save {{n}}%', { n: save })}
        </Pill>
      ) : null}
    </div>
  );
};

// Check list used inside tier cards and the paywall
export const CheckList: FC<{ items: string[] }> = ({ items }) => (
  <ul className="pz-plan-list">
    {items.map((f) => (
      <li key={f}>
        <Icon name="check" />
        {f}
      </li>
    ))}
  </ul>
);
