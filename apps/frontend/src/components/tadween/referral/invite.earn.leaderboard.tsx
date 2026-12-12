'use client';

// Invite & earn → Leaderboard: partners ranked by what they earned, from
// GET /partners/leaderboard. Nobody's account shows: each row's `alias` (a
// stable number) becomes a made-up name (adjective, colour, animal) and an
// avatar colour, the same on every visit. The word lists are paired, so a
// partner reads as "Calm Teal Falcon" in English and "صقر فيروزي هادئ" in
// Arabic (noun first; masculine nouns so the colour and adjective agree).
// Crowns mark the top 3, "You" the caller's row. Until enough partners have
// earnings (`visible` false) an empty state says so. Styles:
// app/tadween/referral.scss.
import React, { FC } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  Icon,
  Pill,
  Skeleton,
  Table,
} from '@gitroom/frontend/components/tadween/ui';
import { TadweenEmptyState } from '@gitroom/frontend/components/tadween/empty.state';
import { formatUsd } from '@gitroom/frontend/components/tadween/billing/pricing';
import {
  PartnerLeaderboardRow,
  usePartnerLeaderboard,
} from '@gitroom/frontend/components/tadween/referral/partners.api';

// [English, Arabic]
const ADJECTIVES: [string, string][] = [
  ['Calm', 'هادئ'], ['Swift', 'سريع'], ['Gentle', 'لطيف'], ['Clever', 'ذكي'],
  ['Brave', 'شجاع'], ['Cheerful', 'مرح'], ['Lively', 'نشيط'], ['Elegant', 'أنيق'],
  ['Patient', 'صبور'], ['Generous', 'كريم'], ['Loyal', 'وفي'], ['Wise', 'حكيم'],
  ['Curious', 'فضولي'], ['Creative', 'مبدع'], ['Bright', 'لامع'], ['Happy', 'سعيد'],
  ['Nimble', 'رشيق'], ['Hopeful', 'متفائل'], ['Bold', 'جريء'], ['Friendly', 'ودود'],
  ['Sharp', 'نبيه'], ['Skilled', 'بارع'], ['Alert', 'يقظ'], ['Dreamy', 'حالم'],
  ['Diligent', 'مجتهد'], ['Eager', 'طموح'], ['Honest', 'أمين'], ['Radiant', 'متألق'],
  ['Noble', 'نبيل'], ['Steady', 'رصين'], ['Tidy', 'منظم'], ['Persistent', 'مثابر'],
  ['Polite', 'لبق'], ['Sunny', 'بشوش'], ['Precise', 'دقيق'], ['Witty', 'فطن'],
  ['Spirited', 'حيوي'], ['Sincere', 'مخلص'], ['Graceful', 'رقيق'], ['Kind', 'طيب'],
];

const COLOURS: [string, string][] = [
  ['Blue', 'أزرق'], ['Green', 'أخضر'], ['Coral', 'مرجاني'], ['Amber', 'كهرماني'],
  ['Violet', 'بنفسجي'], ['Orange', 'برتقالي'], ['Pink', 'وردي'], ['Golden', 'ذهبي'],
  ['Silver', 'فضي'], ['Grey', 'رمادي'], ['Turquoise', 'فيروزي'], ['Emerald', 'زمردي'],
  ['Navy', 'كحلي'], ['Sky', 'سماوي'], ['Maroon', 'عنابي'], ['Olive', 'زيتوني'],
  ['Pearl', 'لؤلؤي'], ['Ruby', 'ياقوتي'], ['Indigo', 'نيلي'], ['Lemon', 'ليموني'],
  ['Pistachio', 'فستقي'], ['Purple', 'أرجواني'], ['Crimson', 'قرمزي'], ['Azure', 'لازوردي'],
  ['Ivory', 'عاجي'], ['Copper', 'نحاسي'], ['Bronze', 'برونزي'], ['Sandy', 'رملي'],
  ['Cream', 'كريمي'], ['Cobalt', 'كوبالتي'], ['Apricot', 'مشمشي'], ['Hazel', 'بندقي'],
  ['Snowy', 'ثلجي'], ['Saffron', 'زعفراني'], ['Lavender', 'خزامي'], ['Lilac', 'ليلكي'],
  ['Mint', 'نعناعي'], ['Jade', 'يشمي'], ['Rose', 'زهري'], ['Plum', 'برقوقي'],
];

const ANIMALS: [string, string][] = [
  ['Falcon', 'صقر'], ['Tiger', 'نمر'], ['Lion', 'أسد'], ['Cheetah', 'فهد'],
  ['Gazelle', 'غزال'], ['Horse', 'حصان'], ['Camel', 'جمل'], ['Eagle', 'نسر'],
  ['Peacock', 'طاووس'], ['Penguin', 'بطريق'], ['Dolphin', 'دلفين'], ['Hedgehog', 'قنفذ'],
  ['Squirrel', 'سنجاب'], ['Fox', 'ثعلب'], ['Lynx', 'وشق'], ['Hoopoe', 'هدهد'],
  ['Curlew', 'كروان'], ['Whale', 'حوت'], ['Rabbit', 'أرنب'], ['Crane', 'كركي'],
  ['Seagull', 'نورس'], ['Nightingale', 'عندليب'], ['Bulbul', 'بلبل'], ['Canary', 'كناري'],
  ['Elephant', 'فيل'], ['Ibex', 'وعل'], ['Deer', 'ظبي'], ['Panda', 'باندا'],
  ['Kangaroo', 'كنغر'], ['Beaver', 'قندس'], ['Goldfinch', 'حسون'], ['Mongoose', 'نمس'],
  ['Heron', 'بلشون'], ['Swallow', 'سنونو'], ['Flamingo', 'فلامنغو'], ['Koala', 'كوالا'],
  ['Bear', 'دب'], ['Wolf', 'ذئب'], ['Hawk', 'باز'], ['Badger', 'غرير'],
];

// avatar tints (referral.scss: .tdw-lb-avatar.is-0 … is-5)
const TONES = 6;

// spreads neighbouring aliases (1, 2, 3…) over the lists
const mix = (n: number) => {
  let h = n | 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return (h ^ (h >>> 16)) >>> 0;
};

const aliasName = (alias: number, arabic: boolean) => {
  const h = mix(alias);
  const adjective = ADJECTIVES[h % ADJECTIVES.length];
  const colour = COLOURS[Math.floor(h / ADJECTIVES.length) % COLOURS.length];
  const animal = ANIMALS[Math.floor(h / (ADJECTIVES.length * COLOURS.length)) % ANIMALS.length];
  return {
    name: arabic
      ? `${animal[1]} ${colour[1]} ${adjective[1]}`
      : `${adjective[0]} ${colour[0]} ${animal[0]}`,
    tone: h % TONES,
  };
};

const PartnerCell: FC<{ row: PartnerLeaderboardRow; arabic: boolean }> = ({ row, arabic }) => {
  const t = useT();
  const { name, tone } = aliasName(row.alias, arabic);
  return (
    <span className="tdw-lb-partner">
      <span className={`tdw-lb-avatar is-${tone}`} aria-hidden="true">
        <Icon name="user" size={14} />
      </span>
      <span className="tdw-lb-name">{name}</span>
      {row.you ? (
        <span className="tdw-lb-you">
          <Pill tone="brand">{t('tdw_ref_you', 'You')}</Pill>
        </span>
      ) : null}
    </span>
  );
};

export const InviteLeaderboard: FC = () => {
  const t = useT();
  const { data, error, isLoading } = usePartnerLeaderboard();
  const arabic =
    typeof document !== 'undefined' && document.documentElement.dir === 'rtl';

  if (isLoading) {
    return <Skeleton height={320} radius={14} />;
  }
  if (error || !data?.visible || !data.rows.length) {
    return (
      <div className="tdw-ref-panel">
        <TadweenEmptyState
          icon="trophy"
          title={t(
            'tdw_ref_lb_empty',
            'The leaderboard opens when more partners have earnings'
          )}
          body={t(
            'tdw_ref_lb_empty_body',
            'Names on it are made up, so nobody sees whose account is whose.'
          )}
        />
      </div>
    );
  }
  return (
    <div className="tdw-ref-lb">
      <Table
        rowKey={(r) => `${r.rank}-${r.alias}`}
        rows={data.rows}
        columns={[
          {
            key: 'rank',
            label: t('tdw_ref_col_rank', 'Rank'),
            width: 96,
            render: (r) => (
              <span className="tdw-lb-rank">
                <span className="tdw-ref-num">{r.rank}</span>
                {r.rank <= 3 ? (
                  <span className={`tdw-lb-crown is-${r.rank}`}>
                    <Icon name="crown" size={15} />
                  </span>
                ) : null}
              </span>
            ),
          },
          {
            key: 'partner',
            label: t('tdw_ref_col_partner', 'Partner'),
            render: (r) => <PartnerCell row={r} arabic={arabic} />,
          },
          {
            key: 'earned',
            label: t('tdw_ref_col_earnings', 'Earnings'),
            align: 'end',
            render: (r) => (
              <bdi className="tdw-ref-num">{formatUsd(r.earnedCents / 100)}</bdi>
            ),
          },
        ]}
      />
      <p className="tdw-ref-note">
        {t(
          'tdw_ref_lb_note',
          'Names are made up, so nobody sees whose account is whose.'
        )}
      </p>
    </div>
  );
};
