'use client';

// PayoutMethodCard: Invite & earn → Settings, how the commission is paid.
// Two rows like a payment-method list: Tadween balance (recommended, worth
// more, applied automatically) and cash once a month, each with what it means,
// the current one marked, and a button: switching to balance saves at once;
// cash opens the payout settings form in a side drawer (PayoutSettingsDrawer)
// for the method, country, details, Mawthooq number and W-8BEN. One
// PUT /partners/payout per save. Only owners and admins can change it
// (`payout.canEdit` false: the rows and the drawer are read-only, with a
// note). Styles: app/tadween/referral.scss (rows) and
// app/tadween/partners.scss (the drawer form).
import React, { FC, useEffect, useState } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useToaster } from '@gitroom/react/toaster/toaster';
import {
  Button,
  Checkbox,
  cx,
  Drawer,
  Icon,
  Input,
  Pill,
  RadioGroup,
  Select,
} from '@gitroom/frontend/components/tadween/ui';
import { formatUsd } from '@gitroom/frontend/components/tadween/billing/pricing';
import {
  PartnerAffiliate,
  PartnerPayoutMethod,
  PartnerPayoutPreference,
  useSavePartnerPayout,
} from '@gitroom/frontend/components/tadween/referral/partners.api';

const usd = (cents: number) => formatUsd(cents / 100);
const W8BEN_URL = 'https://www.irs.gov/forms-pubs/about-form-w-8-ben';

// an older API sends no `canEdit`: everyone can still change it
const canEditPayout = (affiliate: PartnerAffiliate) => affiliate.payout.canEdit !== false;

const ReadOnlyNote: FC = () => {
  const t = useT();
  return (
    <p className="tdw-ref-lock-note">
      <Icon name="lock" size={14} />
      {t('tdw_ref_payout_locked', 'Only workspace owners and admins can change how commission is paid.')}
    </p>
  );
};
const METHODS: PartnerPayoutMethod[] = ['wise', 'payoneer', 'bank'];

export const useMethodLabel = () => {
  const t = useT();
  return (method: string | null) =>
    method === 'wise'
      ? 'Wise'
      : method === 'payoneer'
      ? 'Payoneer'
      : method === 'bank'
      ? t('tdw_partners_method_bank', 'Bank transfer')
      : method === 'balance'
      ? t('tdw_partners_method_balance', 'tidlly balance')
      : method || '';
};

// ── The settings drawer: owns the form, like the other kit drawers ─────────
const PayoutSettingsDrawer: FC<{
  affiliate: PartnerAffiliate;
  open: boolean;
  // the choice the form opens on (the saved one by default)
  prefer?: PartnerPayoutPreference;
  onClose: () => void;
  onSaved: () => void;
}> = ({ affiliate, open, prefer, onClose, onSaved }) => {
  const t = useT();
  const toast = useToaster();
  const savePayout = useSavePartnerPayout();
  const methodLabel = useMethodLabel();
  const saved = affiliate.payout;
  const [preference, setPreference] = useState<PartnerPayoutPreference>(prefer || saved.preference);
  const [method, setMethod] = useState<PartnerPayoutMethod>(saved.method || 'wise');
  const [details, setDetails] = useState('');
  const [country, setCountry] = useState(saved.country || '');
  const [mawthooq, setMawthooq] = useState(saved.mawthooqNumber || '');
  const [taxForm, setTaxForm] = useState(!!saved.taxFormAcceptedAt);
  const [saving, setSaving] = useState(false);

  // the saved values, each time the drawer opens and after each save
  useEffect(() => {
    setPreference(prefer || saved.preference);
    setMethod(saved.method || 'wise');
    setDetails('');
    setCountry(saved.country || '');
    setMawthooq(saved.mawthooqNumber || '');
    setTaxForm(!!saved.taxFormAcceptedAt);
  }, [open, prefer, saved.preference, saved.method, saved.details, saved.country, saved.mawthooqNumber, saved.taxFormAcceptedAt]);

  const canEdit = canEditPayout(affiliate);
  const saudi = country.toUpperCase() === 'SA';
  const countryValid = !country || /^[A-Za-z]{2}$/.test(country);
  const multiplier = affiliate.balanceMultiplier.toLocaleString('en-US');

  const placeholder =
    method === 'wise'
      ? t('tdw_partners_details_wise', 'Your Wise email or account number')
      : method === 'payoneer'
      ? t('tdw_partners_details_payoneer', 'Your Payoneer email')
      : t('tdw_partners_details_bank', "IBAN, SWIFT/BIC and the account holder's name");

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!countryValid || saving || !canEdit) {
      return;
    }
    setSaving(true);
    try {
      await savePayout({
        preference,
        method,
        ...(details.trim() ? { details: details.trim() } : {}),
        ...(country ? { country: country.toUpperCase() } : {}),
        ...(saudi ? { mawthooqNumber: mawthooq.trim() } : {}),
        taxFormAccepted: taxForm,
      });
      toast.show(t('tdw_partners_payout_saved', 'Payout settings saved'));
      onSaved();
      onClose();
    } catch (err) {
      toast.show((err as Error).message, 'warning');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={t('tdw_partners_payout_title', 'How you get paid')}
      description={t(
        'tdw_partners_payout_desc',
        'Commission becomes available {{days}} days after each payment. Take it as tidlly balance, applied automatically and worth {{x}}×, or as cash once a month from {{min}}.',
        { days: affiliate.holdDays, x: multiplier, min: usd(affiliate.payoutMinimumCents) }
      )}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('tdw_partners_cancel', 'Cancel')}
          </Button>
          {canEdit ? (
            <Button variant="primary" loading={saving} disabled={!countryValid} onClick={() => submit()}>
              {t('tdw_partners_save', 'Save payout settings')}
            </Button>
          ) : null}
        </>
      }
    >
      <form className="tdw-partners-form" onSubmit={submit}>
      {canEdit ? null : <ReadOnlyNote />}
      <fieldset className="tdw-partners-fieldset" disabled={!canEdit}>
      <RadioGroup<PartnerPayoutPreference>
        label={t('tdw_partners_payout_preference', 'Payout preference')}
        value={preference}
        onChange={setPreference}
        options={[
          {
            value: 'BALANCE',
            icon: 'sparkles',
            label: t('tdw_partners_pref_balance', 'tidlly balance ({{x}}×)', { x: multiplier }),
            description: t(
              'tdw_partners_pref_balance_desc',
              'Every $1 of commission becomes ${{x}} off your own tidlly invoices, added automatically.',
              { x: multiplier }
            ),
          },
          {
            value: 'CASH',
            icon: 'credit-card',
            label: t('tdw_partners_pref_cash', 'Cash, monthly'),
            description: t(
              'tdw_partners_pref_cash_desc',
              'Wise, Payoneer or bank transfer around the 15th of each month, from {{min}} available.',
              { min: usd(affiliate.payoutMinimumCents) }
            ),
          },
        ]}
      />

      {preference === 'CASH' ? (
        <div className="tdw-partners-cash">
          <div className="tdw-partners-cash-grid">
            <Select<PartnerPayoutMethod>
              label={t('tdw_partners_method', 'Payout method')}
              value={method}
              onChange={setMethod}
              options={METHODS.map((m) => ({ value: m, label: methodLabel(m) }))}
            />
            <Input
              dir="ltr"
              maxLength={2}
              autoComplete="country"
              label={t('tdw_partners_country', 'Country')}
              hint={t('tdw_partners_country_hint', 'Two letters, e.g. EG, SA, AE')}
              error={countryValid ? undefined : t('tdw_partners_country_invalid', 'Use the two-letter country code')}
              value={country}
              onChange={(e) => setCountry(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
            />
          </div>
          <Input
            dir="ltr"
            maxLength={300}
            autoComplete="off"
            label={t('tdw_partners_details', 'Payout details')}
            placeholder={placeholder}
            hint={
              saved.details
                ? t('tdw_partners_details_saved', 'Saved: {{masked}}. Leave blank to keep it.', { masked: saved.details })
                : t('tdw_partners_details_hint', 'Stored encrypted. Only the tidlly team sees it, when paying you.')
            }
            value={details}
            onChange={(e) => setDetails(e.target.value)}
          />
          {saudi ? (
            <Input
              dir="ltr"
              maxLength={64}
              label={t('tdw_partners_mawthooq', 'Mawthooq licence number')}
              hint={t(
                'tdw_partners_mawthooq_hint',
                'Paid promotion by creators in Saudi Arabia needs a Mawthooq licence. Cash payouts there need its number.'
              )}
              value={mawthooq}
              onChange={(e) => setMawthooq(e.target.value)}
            />
          ) : null}
          <Checkbox
            checked={taxForm}
            onChange={setTaxForm}
            label={
              <>
                {t('tdw_partners_w8ben', "I'm not a US person and I confirm the details of the")}{' '}
                <a href={W8BEN_URL} target="_blank" rel="noopener noreferrer" className="tdw-partners-link">
                  {t('tdw_partners_w8ben_link', 'W-8BEN (IRS)')}
                </a>
              </>
            }
            description={t('tdw_partners_w8ben_desc', 'Needed before any cash payout. We may ask for the signed form.')}
          />
        </div>
      ) : null}
      </fieldset>
      </form>
    </Drawer>
  );
};

// ── The card ────────────────────────────────────────────────────────────────
export const PayoutMethodCard: FC<{
  affiliate: PartnerAffiliate;
  onSaved: () => void;
  className?: string;
}> = ({ affiliate, onSaved, className }) => {
  const t = useT();
  const toast = useToaster();
  const savePayout = useSavePartnerPayout();
  const methodLabel = useMethodLabel();
  const [drawer, setDrawer] = useState<PartnerPayoutPreference | null>(null);
  const [switching, setSwitching] = useState(false);
  const saved = affiliate.payout;
  const canEdit = canEditPayout(affiliate);
  const min = usd(affiliate.payoutMinimumCents);

  // balance needs no details: one save, nothing else to fill in
  const switchToBalance = async () => {
    setSwitching(true);
    try {
      await savePayout({ preference: 'BALANCE' });
      toast.show(t('tdw_partners_payout_saved', 'Payout settings saved'));
      onSaved();
    } catch (err) {
      toast.show((err as Error).message, 'warning');
    } finally {
      setSwitching(false);
    }
  };

  const current = (
    <Pill tone="ok" icon="check">
      {t('tdw_partners_pref_current', 'Current')}
    </Pill>
  );
  const cash = saved.preference === 'CASH';

  return (
    <section className={cx('tdw-ref-panel tdw-ref-payout', className)} aria-labelledby="tdw-ref-payout-title">
      <header className="tdw-ref-panel-head">
        <h3 id="tdw-ref-payout-title" className="tdw-ref-panel-title">
          {t('tdw_ref_payout_title', 'Payout method')}
        </h3>
        <p className="tdw-ref-panel-desc">
          {canEdit ? `${t('tdw_ref_payout_desc', 'Choose how you want to receive your commission.')} ` : null}
          {t('tdw_partners_pref_hold', 'Commission becomes available {{days}} days after each payment.', {
            days: affiliate.holdDays,
          })}
        </p>
        {canEdit ? null : <ReadOnlyNote />}
      </header>
      <ul className="tdw-ref-methods">
        <li className={cx('tdw-ref-method', !cash && 'is-current')}>
          <span className="tdw-ref-method-icon" aria-hidden="true">
            <Icon name="wallet" size={18} />
          </span>
          <span className="tdw-ref-method-text">
            <span className="tdw-ref-method-title">
              {t('tdw_partners_method_balance', 'tidlly balance')}
              <span className="tdw-ref-badge">{t('tdw_ref_recommended', 'Recommended')}</span>
            </span>
            <span className="tdw-ref-method-desc">
              {t(
                'tdw_ref_payout_balance_desc',
                'Every $1 you earn becomes {{amount}} off your tidlly invoices, applied automatically.',
                { amount: formatUsd(affiliate.balanceMultiplier) }
              )}
            </span>
          </span>
          <span className="tdw-ref-method-action">
            {!cash ? (
              current
            ) : canEdit ? (
              <Button size="sm" variant="primary" loading={switching} onClick={switchToBalance}>
                {t('tdw_ref_payout_use', 'Use this')}
              </Button>
            ) : null}
          </span>
        </li>
        <li className={cx('tdw-ref-method', cash && 'is-current')}>
          <span className="tdw-ref-method-icon" aria-hidden="true">
            <Icon name="banknote" size={18} />
          </span>
          <span className="tdw-ref-method-text">
            <span className="tdw-ref-method-title">
              {t('tdw_ref_payout_cash', 'Cash')}
              {cash ? (
                saved.cashReady ? (
                  <Pill tone="ok" icon="check">
                    {t('tdw_partners_cash_ready', 'Ready for cash payouts')}
                  </Pill>
                ) : (
                  <Pill tone="warn" icon="triangle-alert">
                    {t('tdw_partners_cash_missing', 'Details missing')}
                  </Pill>
                )
              ) : null}
            </span>
            <span className="tdw-ref-method-desc">
              {cash && saved.method
                ? t('tdw_ref_payout_cash_saved', '{{method}}, once a month from {{min}} available. {{details}}', {
                    method: methodLabel(saved.method),
                    min,
                    details: saved.details || '',
                  }).trim()
                : t('tdw_ref_payout_cash_desc', 'Once a month by Wise, Payoneer or bank transfer, from {{min}} available.', {
                    min,
                  })}
            </span>
          </span>
          <span className="tdw-ref-method-action">
            {cash ? current : null}
            {canEdit ? (
              <Button size="sm" variant={cash ? 'secondary' : 'primary'} onClick={() => setDrawer('CASH')}>
                {cash ? t('tdw_ref_payout_edit', 'Edit') : t('tdw_ref_payout_setup', 'Set up')}
              </Button>
            ) : null}
          </span>
        </li>
      </ul>

      <PayoutSettingsDrawer
        affiliate={affiliate}
        open={!!drawer && canEdit}
        prefer={drawer || undefined}
        onClose={() => setDrawer(null)}
        onSaved={onSaved}
      />
    </section>
  );
};
