'use client';

import { useId, useState } from 'react';
import type { ReferralCopy } from '@/content/types';
import { fill } from './fill';
import { Segmented } from './Segmented';

/** A paid plan the estimate offers, at the monthly price new customers pay today. */
export interface EstimatePlan {
  key: string;
  name: string;
  monthly: number;
  popular: boolean;
}

const MAX_CUSTOMERS = 50;

/** The partners page's estimate: a plan and a number of paying customers give 12 months of
    their monthly payments at the rate for that many customers (the ladder's rungs), and what
    that commission is worth as Tadween balance. Amounts stay left to right in Arabic. */
export function EarningsEstimate({ copy, plans, rungs, numberLocale, balanceTimes }: { copy: ReferralCopy['page']['estimate']; plans: EstimatePlan[]; rungs: ReferralCopy['rungs']; numberLocale: string; balanceTimes: number }) {
  const [plan, setPlan] = useState((plans.find((p) => p.popular) ?? plans[Math.min(1, plans.length - 1)]).key);
  const [count, setCount] = useState(10);
  const countId = useId();
  const fmt = new Intl.NumberFormat(numberLocale, { maximumFractionDigits: 0 });
  const plural = new Intl.PluralRules(numberLocale);
  const monthly = plans.find((p) => p.key === plan)?.monthly ?? 0;
  // The highest rung reached; below the first one (never, it starts at 1) the first rate.
  const percent = rungs.filter((r) => count >= r.n).at(-1)?.percent ?? rungs[0].percent;
  const commission = (count * monthly * 12 * percent) / 100;
  const customers = (copy.customers[plural.select(count)] ?? copy.customers.other).replace('{n}', fmt.format(count));
  const usd = (n: number) => (
    <bdi dir="ltr" className="pz-usd">
      ${fmt.format(Math.round(n))}
    </bdi>
  );
  return (
    <div className="pz-estimate" data-reveal>
      <div className="pz-estimate-controls">
        <div className="pz-estimate-field">
          <span className="pz-estimate-label" aria-hidden="true">
            {copy.planLabel}
          </span>
          <Segmented label={copy.planLabel} value={plan} options={plans.map((p) => ({ value: p.key, label: p.name }))} onChange={setPlan} />
        </div>
        <div className="pz-estimate-field">
          <label className="pz-estimate-label" htmlFor={countId}>
            {copy.countLabel}
          </label>
          <span className="pz-estimate-count" aria-hidden="true">
            {customers}
          </span>
          <input id={countId} className="pz-range" type="range" min={1} max={MAX_CUSTOMERS} step={1} value={count} aria-valuetext={customers} onChange={(e) => setCount(Number(e.target.value))} style={{ ['--fill' as string]: `${((count - 1) / (MAX_CUSTOMERS - 1)) * 100}%` }} />
        </div>
      </div>
      <div className="pz-estimate-result" aria-live="polite" aria-atomic="true">
        <strong className="pz-estimate-total">{usd(commission)}</strong>
        <span>
          {copy.total} {fill(copy.rate, 'percent', fmt.format(percent))}
        </span>
        <span className="pz-estimate-balance">{fill(copy.balance, 'amount', usd(commission * balanceTimes))}</span>
      </div>
      <p className="pz-fine pz-estimate-note">{copy.note}</p>
    </div>
  );
}
