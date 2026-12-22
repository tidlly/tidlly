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
    their monthly payments at the rate for that many customers (the rate tiers), and what that
    commission is worth as Tidlly balance. Under the slider, one zone per tier, sized to the
    slider's scale so each starts where the slider reaches it; pressing one jumps to its first
    customer. Beside the result, `limit` as a fact; then the sum written out. Amounts and rates
    stay left to right in Arabic. */
export function EarningsEstimate({ copy, hint, zonesLabel, sumLabel, limit, plans, rungs, numberLocale, balanceTimes }: { copy: ReferralCopy['page']['estimate']; hint: string; zonesLabel: string; sumLabel: string; limit: { title: string; body: string }; plans: EstimatePlan[]; rungs: ReferralCopy['rungs']; numberLocale: string; balanceTimes: number }) {
  const [plan, setPlan] = useState((plans.find((p) => p.popular) ?? plans[Math.min(1, plans.length - 1)]).key);
  const [count, setCount] = useState(10);
  const countId = useId();
  const hintId = useId();
  const fmt = new Intl.NumberFormat(numberLocale, { maximumFractionDigits: 0 });
  const cents = new Intl.NumberFormat(numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const plural = new Intl.PluralRules(numberLocale);
  const monthly = plans.find((p) => p.key === plan)?.monthly ?? 0;
  // The highest rung reached; below the first one (never, it starts at 1) the first rate.
  const percent = rungs.filter((r) => count >= r.n).at(-1)?.percent ?? rungs[0].percent;
  const commission = (count * monthly * 12 * percent) / 100;
  const customers = (copy.customers[plural.select(count)] ?? copy.customers.other).replace('{n}', fmt.format(count));
  // The zone in use, and each zone's width in customers, so the zones line up with the slider
  const current = Math.max(0, rungs.filter((r) => count >= r.n).length - 1);
  const spans = rungs.map((r, i) => (rungs[i + 1]?.n ?? MAX_CUSTOMERS) - r.n);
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
        <div className="pz-estimate-field is-count">
          <label className="pz-estimate-label" htmlFor={countId}>
            {copy.countLabel}
          </label>
          <span className="pz-estimate-count" aria-hidden="true">
            {customers}
          </span>
          <input id={countId} className="pz-range" type="range" min={1} max={MAX_CUSTOMERS} step={1} value={count} aria-valuetext={customers} aria-describedby={hintId} onChange={(e) => setCount(Number(e.target.value))} style={{ ['--fill' as string]: `${((count - 1) / (MAX_CUSTOMERS - 1)) * 100}%` }} />
          <div className="pz-zones" role="group" aria-label={zonesLabel} style={{ gridTemplateColumns: spans.map((s) => `${s}fr`).join(' ') }}>
            {rungs.map((rung, i) => (
              <button key={rung.n} type="button" className={['pz-zone', i < current && 'is-reached', i === current && 'is-on'].filter(Boolean).join(' ')} aria-pressed={i === current} aria-label={`${fmt.format(rung.percent)}%, ${rung.from}`} onClick={() => setCount(rung.n)}>
                <strong>
                  <bdi dir="ltr">{fmt.format(rung.percent)}%</bdi>
                </strong>
                <span>{rung.fromShort}</span>
              </button>
            ))}
          </div>
          <p id={hintId} className="pz-estimate-hint">
            {hint}
          </p>
        </div>
      </div>
      <div className="pz-estimate-side">
        <div className="pz-estimate-result" aria-live="polite" aria-atomic="true">
          <span className="pz-estimate-earn">{copy.earn}</span>
          <strong className="pz-estimate-total">{usd(commission)}</strong>
          <span>
            {copy.total} {fill(copy.rate, 'percent', fmt.format(percent))}
          </span>
          <span className="pz-estimate-balance">{fill(copy.balance, 'amount', usd(commission * balanceTimes))}</span>
        </div>
        <p className="pz-fact">
          <strong>{limit.title}</strong> {limit.body}
        </p>
      </div>
      <div className="pz-estimate-sum">
        <ul className="pz-sum" aria-label={sumLabel}>
          <li>
            <span>{customers}</span>
          </li>
          <li>
            <span>
              {fill(
                copy.priceTerm,
                'price',
                <bdi dir="ltr" className="pz-usd">
                  ${cents.format(monthly)}
                </bdi>
              )}
            </span>
          </li>
          <li>
            <span>{copy.monthsTerm}</span>
          </li>
          <li>
            <span>{fill(copy.rateTerm, 'percent', <bdi dir="ltr">{fmt.format(percent)}%</bdi>)}</span>
          </li>
        </ul>
        <p className="pz-fine pz-estimate-note">{copy.note}</p>
      </div>
    </div>
  );
}
