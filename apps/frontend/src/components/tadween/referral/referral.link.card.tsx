'use client';

// The referral link and its sharing, used by Invite & earn (invite.earn.tsx)
// and the top bar's gift dialog (invite.earn.dialog.tsx): the link itself,
// a copy button that says "Copied" for a moment, the share messages per
// network and the networks' share pages and marks.
// The link points at the website when Branding has one (it keeps the code in
// a cookie for 60 days), else at the app's sign-up page. While payments are
// off (`prelaunch`) nothing is promised that needs a payment: the friend
// skips the waitlist instead of getting credits. Rules: docs/tadween/partners.md.
import React, { FC, useEffect, useMemo, useRef, useState } from 'react';
import copy from 'copy-to-clipboard';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useBrandLinks } from '@gitroom/frontend/components/tadween/instance/instance.settings';
import { Button, cx } from '@gitroom/frontend/components/tadween/ui';

export const useInviteLink = (code: string) => {
  const { websiteUrl } = useBrandLinks();
  const [origin, setOrigin] = useState('');
  const [arabic, setArabic] = useState(false);
  useEffect(() => {
    setOrigin(window.location.origin);
    setArabic(document.documentElement.lang === 'ar' || document.documentElement.dir === 'rtl');
  }, []);
  return useMemo(() => {
    const ref = encodeURIComponent(code);
    if (websiteUrl) {
      return `${websiteUrl.replace(/\/+$/, '')}${arabic ? '/ar' : '/'}?ref=${ref}`;
    }
    return origin ? `${origin}/auth?ref=${ref}` : '';
  }, [websiteUrl, origin, arabic, code]);
};

// Copies the value and turns into "Copied" with a check for a moment (no toast)
export const CopyButton: FC<{
  value: string;
  label?: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({ value, label, variant = 'primary', size = 'md', className }) => {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Button
      variant={variant}
      size={size}
      icon={copied ? 'check' : 'copy'}
      disabled={!value}
      className={cx('tdw-ref-copy', className)}
      aria-live="polite"
      onClick={() => {
        copy(value);
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1600);
      }}
    >
      {copied ? t('tdw_ref_copied', 'Copied') : label || t('tdw_ref_copy', 'Copy')}
    </Button>
  );
};

export type ShareNetwork = 'email' | 'linkedin' | 'whatsapp' | 'x';
export const SHARE_NETWORKS: ShareNetwork[] = ['email', 'linkedin', 'whatsapp', 'x'];

// What each network's message says, in the words of someone recommending a
// tool they use. Email and WhatsApp carry the link in the text; LinkedIn and
// X get it as the share page's url.
export const useShareMessages = ({
  link,
  friendCredits,
  trialDays,
  prelaunch,
}: {
  link: string;
  friendCredits: number;
  trialDays?: number | null;
  prelaunch?: boolean;
}): { subject: string; messages: Record<ShareNetwork, string> } => {
  const t = useT();
  const n = friendCredits.toLocaleString('en-US');
  const subject = t('tdw_gift_email_subject', 'Try tidlly with my link');
  if (prelaunch) {
    const text = t(
      'tdw_ref_share_text_prelaunch',
      'I plan and schedule my social posts with tidlly. Join with my link to skip the waitlist:'
    );
    return {
      subject,
      messages: {
        email: t(
          'tdw_gift_email_body_prelaunch',
          "Hi,\n\nI plan and schedule my social posts with tidlly, and I think you'd like it. Join with my link to skip the waitlist.\n\n{{link}}",
          { link, interpolation: { escapeValue: false } }
        ),
        linkedin: text,
        whatsapp: `${text} ${link}`,
        x: text,
      },
    };
  }
  const offer = trialDays
    ? t('tdw_gift_offer_trial', 'a {{days}}-day free trial and {{n}} AI credits on your first payment', {
        days: trialDays,
        n,
      })
    : t('tdw_gift_offer', '{{n}} AI credits on your first payment', { n });
  return {
    subject,
    messages: {
      email: t(
        'tdw_gift_email_body',
        "Hi,\n\nI've been using tidlly to plan and schedule my social posts, and I think you'd like it. If you sign up with my link, you get {{offer}}.\n\n{{link}}",
        { offer, link, interpolation: { escapeValue: false } }
      ),
      linkedin: t(
        'tdw_gift_linkedin_body',
        "I plan and schedule my social posts with tidlly. If you post a lot, it's worth trying. Sign up with my link and you get {{offer}}.",
        { offer, interpolation: { escapeValue: false } }
      ),
      whatsapp: t(
        'tdw_gift_whatsapp_body',
        'Hey! I use tidlly to schedule my social posts. Sign up with my link and you get {{offer}}: {{link}}',
        { offer, link, interpolation: { escapeValue: false } }
      ),
      x: t(
        'tdw_gift_x_body',
        'I schedule my social posts with tidlly. Sign up with my link and get {{offer}}:',
        { offer, interpolation: { escapeValue: false } }
      ),
    },
  };
};

// The network's share page, prefilled with the message (and the link)
export const shareHref = (
  network: ShareNetwork,
  { message, link, subject }: { message: string; link: string; subject: string }
) =>
  network === 'email'
    ? `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`
    : network === 'linkedin'
    ? `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`
    : network === 'whatsapp'
    ? `https://wa.me/?text=${encodeURIComponent(message)}`
    : `https://x.com/intent/post?text=${encodeURIComponent(message)}&url=${encodeURIComponent(link)}`;

export const SHARE_LABELS: Record<Exclude<ShareNetwork, 'email'>, string> = {
  linkedin: 'LinkedIn',
  whatsapp: 'WhatsApp',
  x: 'X',
};

// The networks' marks (Simple Icons, CC0) in currentColor
const shareMarks: Record<string, string> = {
  whatsapp:
    'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z',
  linkedin:
    'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  x: 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z',
};

export const ShareMark: FC<{ network: string; size?: number }> = ({ network, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d={shareMarks[network]} />
  </svg>
);
