'use client';

import React, { FC, useState } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useToaster } from '@gitroom/react/toaster/toaster';
import {
  Avatar,
  Banner,
  Button,
  ConfirmDialog,
  DataColumn,
  DataTable,
  Drawer,
  Pill,
  Row,
  Section,
  Skeleton,
  StatTile,
  Table,
  tableQueryString,
  useOpenRow,
  useTableQuery,
} from './ui';
import { AdminPage } from './admin.shell';
import {
  AdminUser,
  onboardingAnswer,
  TIER_LABEL,
  useAdminMutation,
  date,
  useAdminUser,
  useAdminUserAnalytics,
  useAdminUsers,
  useExportAll,
} from './admin.api';
import { ChangePlanDialog, PlanTarget } from './admin.change.plan';

// A workspace membership as the team page names it: upstream's SUPERADMIN role
// is the workspace owner, not the instance's super admin
const workspaceRole = (t: TFn, role: string) =>
  role === 'SUPERADMIN'
    ? t('tdw_admin_ws_owner', 'owner')
    : role === 'USER'
    ? t('tdw_admin_ws_member', 'member')
    : t('tdw_admin_ws_admin', 'admin');

type TFn = ReturnType<typeof useT>;

// how an account signs in (LOCAL is a password)
const signInMethod = (t: TFn, provider: string) =>
  provider === 'LOCAL'
    ? t('tdw_admin_method_password', 'password')
    : provider.toLowerCase();

const num = (v?: number) => (v ?? 0).toLocaleString('en-US');

const METHOD_LABEL: Record<string, string> = {
  WEB: 'Web app',
  MCP: 'MCP',
  API: 'Public API',
  AUTOPOST: 'Auto post',
  CLI: 'CLI',
  UNKNOWN: 'Unknown',
};

const CREDIT_ACTION: Record<string, string> = {
  write: 'Writing',
  agent_message: 'Agent messages',
  image: 'Images',
  image_hd: 'HD images',
};

// What the user's workspaces did: posts, channels (with their platform's
// logo), where posts were created from, AI credits and the apps the user
// connected over MCP. The numbers are per workspace: posts and credits aren't
// stored per person, so every member of a shared workspace shows the same.
const UserAnalytics: FC<{ id: string }> = ({ id }) => {
  const t = useT();
  const { data, error, isLoading } = useAdminUserAnalytics(id);
  if (error) {
    return (
      <Banner tone="error" title={t('tdw_admin_analytics_error', 'Couldn’t load this user’s activity.')}>
        {error.message}
      </Banner>
    );
  }
  const paid = data?.workspaces.filter((w) => w.plan) || [];
  const apps = data?.connections.filter((c) => !c.revoked) || [];
  return (
    <>
      <div className="grid grid-cols-4 gap-[8px] mobile:grid-cols-2">
        <StatTile
          loading={isLoading}
          icon="send"
          label={t('tdw_admin_posts', 'Posts')}
          value={num(data?.totals.posts)}
          hint={t('tdw_admin_posts_hint', '{{published}} published · {{scheduled}} scheduled', {
            published: num(data?.totals.published),
            scheduled: num(data?.totals.scheduled),
          })}
        />
        <StatTile
          loading={isLoading}
          icon="plug"
          label={t('tdw_admin_col_channels', 'Channels')}
          value={num(data?.totals.channels)}
          hint={t('tdw_admin_apps_connected', '{{count}} apps connected', { count: apps.length })}
        />
        <StatTile
          loading={isLoading}
          icon="sparkles"
          label={t('tdw_admin_ai_credits_used', 'AI credits used')}
          value={num(data?.totals.aiCreditsUsed)}
          hint={t('tdw_admin_ai_credits_bought', '{{count}} bought as top-ups', { count: data?.totals.aiCreditsPurchased || 0 })}
        />
        <StatTile
          loading={isLoading}
          icon="credit-card"
          label={t('plan', 'Plan')}
          value={paid.length ? t('tdw_admin_paid', 'Paid') : t('tdw_admin_free', 'Free')}
          hint={
            paid.length
              ? paid.map((w) => TIER_LABEL[w.plan!.tier]).join(', ')
              : t('tdw_admin_no_paid_plan', 'No paid workspace')
          }
        />
      </div>

      {isLoading ? <Skeleton height={120} radius={10} /> : null}

      {data?.workspaces.map((w) => (
        <Section
          key={w.id}
          title={w.name}
          description={
            w.lastPostAt
              ? t('tdw_admin_last_published', 'Last published {{date}}', { date: date(w.lastPostAt) })
              : t('tdw_admin_never_published', 'Nothing published yet')
          }
          action={
            w.plan ? (
              <Pill tone="ok" icon="credit-card">
                {TIER_LABEL[w.plan.tier]} · {w.plan.isLifetime ? t('tdw_admin_lifetime', 'Lifetime') : w.plan.period === 'YEARLY' ? t('tdw_admin_yearly', 'Yearly') : t('tdw_admin_monthly', 'Monthly')}
              </Pill>
            ) : (
              <Pill>{t('tdw_admin_free', 'Free')}</Pill>
            )
          }
        >
          <Row
            label={t('tdw_admin_posts', 'Posts')}
            description={t('tdw_admin_posts_breakdown', '{{published}} published · {{scheduled}} scheduled · {{drafts}} drafts · {{failed}} failed', {
              published: num(w.posts.published),
              scheduled: num(w.posts.scheduled),
              drafts: num(w.posts.drafts),
              failed: num(w.posts.failed),
            })}
            control={<span className="text-[15px] font-semibold tabular-nums">{num(w.posts.total)}</span>}
          />
          {w.posts.byMethod.length ? (
            <Row
              label={t('tdw_admin_created_from', 'Created from')}
              control={
                <span className="flex flex-wrap justify-end gap-[6px]">
                  {[...w.posts.byMethod]
                    .sort((a, b) => b.count - a.count)
                    .map((m) => (
                      <Pill key={m.method} tone={m.method === 'MCP' || m.method === 'API' ? 'brand' : 'neutral'}>
                        {METHOD_LABEL[m.method] || m.method} · {num(m.count)}
                      </Pill>
                    ))}
                </span>
              }
            />
          ) : null}
          <Row
            label={t('tdw_admin_ai_credits', 'AI credits')}
            description={
              w.aiCredits.byAction.length
                ? w.aiCredits.byAction
                    .map((a) => `${CREDIT_ACTION[a.action || ''] || a.action || t('tdw_admin_other', 'Other')} ${num(a.credits)}`)
                    .join(' · ')
                : t('tdw_admin_no_ai_use', 'No AI use yet')
            }
            control={
              <span className="grid justify-items-end">
                <span className="text-[15px] font-semibold tabular-nums">{num(w.aiCredits.used)}</span>
                {w.aiCredits.purchased ? (
                  <span className="text-[12px] text-adm-muted-foreground">
                    {t('tdw_admin_ai_credits_bought', '{{count}} bought as top-ups', { count: w.aiCredits.purchased })}
                  </span>
                ) : null}
              </span>
            }
          />
          <Row
            label={t('tdw_admin_channels_count', 'Channels · {{count}}', { count: w.channels.length })}
            description={
              w.channels.length ? (
                <span className="mt-[6px] grid grid-cols-2 gap-[8px] mobile:grid-cols-1">
                  {w.channels.map((c) => (
                    <span key={c.id} className="flex min-w-0 items-center gap-[8px] rounded-[8px] border border-adm-border px-[8px] py-[6px] text-adm-foreground">
                      <span className="relative shrink-0">
                        <Avatar name={c.name} src={c.picture || undefined} size={28} />
                        <img
                          src={`/icons/platforms/${c.providerIdentifier}.png`}
                          alt=""
                          className="absolute -bottom-[2px] -end-[4px] size-[14px] rounded-[4px] border border-adm-card bg-adm-card"
                        />
                      </span>
                      <span className="grid min-w-0">
                        <bdi className="truncate text-[13px] font-medium">{c.name}</bdi>
                        <span className="truncate text-[12px] text-adm-muted-foreground">
                          {c.providerIdentifier}
                          {c.disabled
                            ? ` · ${t('tdw_admin_disabled', 'disabled')}`
                            : c.refreshNeeded
                            ? ` · ${t('tdw_admin_needs_reconnect', 'needs reconnecting')}`
                            : ''}
                        </span>
                      </span>
                    </span>
                  ))}
                </span>
              ) : (
                t('tdw_admin_no_channels', 'No channels connected')
              )
            }
            control={null}
          />
        </Section>
      ))}

      {data ? (
        <Section
          title={t('tdw_admin_connected_apps', 'Connected apps · {{count}}', { count: apps.length })}
          description={t('tdw_admin_connected_apps_desc', 'Apps this user let post for them over MCP, such as Claude or ChatGPT.')}
        >
          {data.connections.length
            ? data.connections.map((c) => (
                <Row
                  key={c.id}
                  label={
                    <span className="flex items-center gap-[8px]">
                      <Avatar name={c.app.client || c.app.name} src={c.app.pictureUrl || undefined} size={24} />
                      {c.app.client || c.app.name}
                    </span>
                  }
                  description={t('tdw_admin_connected_on', 'Connected {{date}}', { date: date(c.createdAt) })}
                  control={
                    c.revoked ? (
                      <Pill tone="warn" icon="circle-x">{t('tdw_admin_revoked', 'Revoked')}</Pill>
                    ) : (
                      <Pill tone="ok" icon="check">{t('tdw_admin_status_active', 'Active')}</Pill>
                    )
                  }
                />
              ))
            : null}
        </Section>
      ) : null}
    </>
  );
};

type Workspace = AdminUser['organizations'][number];

const fullName = (u: AdminUser) => [u.name, u.lastName].filter(Boolean).join(' ') || u.email;

const liveSub = (w: Workspace) =>
  w.organization.subscription && !w.organization.subscription.deletedAt
    ? w.organization.subscription
    : null;

const tierOf = (w: Workspace) => liveSub(w)?.subscriptionTier || 'FREE';

// No subscription row: Free when billing is on, everything when Stripe is off.
const planLabel = (t: TFn, w: Workspace) =>
  liveSub(w) ? TIER_LABEL[tierOf(w)] : t('tdw_admin_no_subscription', 'No subscription');

// One "About you" answer; the free text shows in full on hover and in the drawer
const OnboardingCell: FC<{ user: AdminUser; question: 'source' | 'role' | 'goal' }> = ({ user, question }) => {
  const answers = user.onboarding;
  if (!answers) {
    return <span className="caption pz-muted">—</span>;
  }
  const other = answers[`${question}Other` as const];
  const text = onboardingAnswer(question, answers[question], other);
  return (
    <span className="caption truncate" title={text}>
      {text}
    </span>
  );
};

// ── User detail ─────────────────────────────────────────────────────────────
const UserDrawer: FC<{
  user: AdminUser | null;
  onClose: () => void;
  onChanged: () => void;
}> = ({ user, onClose, onChanged }) => {
  const t = useT();
  const save = useAdminMutation();
  const toast = useToaster();
  const [confirm, setConfirm] = useState(false);
  const [deletionLink, setDeletionLink] = useState(false);
  const [planFor, setPlanFor] = useState<PlanTarget | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  // Reuses upstream's impersonation: POST /user/impersonate with the
  // user-organization id, then reload into the app as that user.
  const impersonate = async (w: Workspace) => {
    setBusy(w.id);
    try {
      await save('/user/impersonate', 'POST', { id: w.id });
      window.location.href = '/launches';
    } catch (e) {
      toast.show((e as Error).message, 'warning');
      setBusy(null);
    }
  };

  const setActivated = async (activated: boolean) => {
    try {
      await save(`/admin/console/users/${user!.id}/activation`, 'PUT', { activated });
      toast.show(
        activated
          ? t('tdw_admin_can_sign_in', '{{name}} can sign in again', { name: fullName(user!), interpolation: { escapeValue: false } })
          : t('tdw_admin_is_deactivated', '{{name}} is deactivated', { name: fullName(user!), interpolation: { escapeValue: false } })
      );
      onChanged();
    } catch (e) {
      toast.show((e as Error).message, 'warning');
    }
  };

  // Upstream's deletion link: the user gets an email and deletes their own
  // account from it (signed in, with a confirmation); nothing happens here
  const sendDeletionLink = async () => {
    try {
      await save(`/admin/console/users/${user!.id}/deletion-link`, 'POST');
      toast.show(
        t('tdw_admin_deletion_link_sent', 'Deletion link sent to {{email}}', {
          email: user!.email,
          interpolation: { escapeValue: false },
        })
      );
    } catch (e) {
      toast.show((e as Error).message, 'warning');
    }
  };

  return (
    <>
      <Drawer
        open={!!user && !planFor && !confirm && !deletionLink}
        onClose={onClose}
        size="lg"
        title={user ? fullName(user) : ''}
        description={
          user
            ? t('tdw_admin_user_desc', '{{email}} · joined {{date}} · signs in with {{method}}', {
                // the address keeps its own direction in Arabic (FSI … PDI)
                email: `\u2068${user.email}\u2069`,
                date: date(user.createdAt),
                method: signInMethod(t, user.providerName),
                interpolation: { escapeValue: false },
              })
            : ''
        }
        footer={
          user && !user.isSuperAdmin ? (
            <>
              <Button variant="ghost" className="is-danger" icon="mail" onClick={() => setDeletionLink(true)}>
                {t('tdw_admin_send_deletion_link', 'Send account deletion link')}
              </Button>
              {user.activated ? (
                <Button variant="ghost" className="is-danger" icon="lock" onClick={() => setConfirm(true)}>
                  {t('tdw_admin_deactivate_user', 'Deactivate user')}
                </Button>
              ) : (
                <Button variant="primary" icon="check" onClick={() => setActivated(true)}>
                  {t('tdw_admin_activate_user', 'Activate user')}
                </Button>
              )}
            </>
          ) : undefined
        }
      >
        {user ? (
          <div className="grid gap-[16px]">
            <div className="flex gap-[8px] flex-wrap">
              {user.activated ? (
                <Pill tone="ok" icon="check">{t('tdw_admin_status_active', 'Active')}</Pill>
              ) : (
                <Pill tone="warn" icon="lock">{t('tdw_admin_not_activated', 'Not activated')}</Pill>
              )}
              {user.isSuperAdmin ? <Pill tone="brand" icon="shield-check">{t('tdw_admin_super_admin', 'Super admin')}</Pill> : null}
              <Pill icon="clock">{t('tdw_admin_last_seen_on', 'Last seen {{date}}', { date: date(user.lastOnline) })}</Pill>
            </div>
            <UserAnalytics id={user.id} />
            <Section
              title={t('tdw_admin_about_you', 'About you')}
              description={
                user.onboarding
                  ? t('tdw_admin_answered_on', 'Answered at onboarding on {{date}}', { date: date(user.onboarding.createdAt) })
                  : t('tdw_admin_not_answered', 'Skipped or not asked yet')
              }
            >
              {user.onboarding ? (
                <>
                  <Row label={t('tdw_admin_heard_via', 'Heard via')} description={onboardingAnswer('source', user.onboarding.source, user.onboarding.sourceOther)} control={null} />
                  <Row label={t('tdw_admin_user_type', 'User type')} description={onboardingAnswer('role', user.onboarding.role, user.onboarding.roleOther)} control={null} />
                  <Row label={t('tdw_admin_goal', 'Goal')} description={onboardingAnswer('goal', user.onboarding.goal, user.onboarding.goalOther)} control={null} />
                  {user.onboarding.company || user.onboarding.website ? (
                    <Row
                      label={t('tdw_admin_company', 'Company')}
                      description={[user.onboarding.company, user.onboarding.website].filter(Boolean).join(' · ')}
                      control={null}
                    />
                  ) : null}
                </>
              ) : null}
            </Section>
            <Section title={t('tdw_admin_workspaces_count', 'Workspaces · {{count}}', { count: user.organizations.length })}>
              <Table
                dense
                rowKey={(w) => w.id}
                rows={user.organizations}
                empty={t('tdw_admin_no_workspace', 'Not a member of any workspace')}
                columns={[
                  {
                    key: 'org',
                    label: t('tdw_admin_workspace', 'Workspace'),
                    render: (w) => (
                      <a href={`/admin/organizations?open=${w.organization.id}`} className="grid no-underline text-inherit">
                        <span className="pz-set-label">{w.organization.name}</span>
                        <span className="caption pz-muted">
                          {t('tdw_admin_ws_caption', '{{role}} · {{count}} channels', {
                            role: workspaceRole(t, w.role),
                            count: w.organization._count.Integration,
                          })}
                          {w.disabled ? ` · ${t('tdw_admin_disabled_member', 'disabled member')}` : ''}
                        </span>
                      </a>
                    ),
                  },
                  {
                    key: 'plan',
                    label: t('plan', 'Plan'),
                    render: (w) => (
                      <span className="inline-flex gap-[6px] items-center flex-wrap">
                        <Pill tone={liveSub(w) ? 'brand' : 'neutral'}>{planLabel(t, w)}</Pill>
                        {liveSub(w)?.isLifetime ? <Pill>{t('tdw_admin_lifetime', 'Lifetime')}</Pill> : null}
                      </span>
                    ),
                  },
                  {
                    key: 'actions',
                    label: '',
                    align: 'right',
                    render: (w) => (
                      <span className="inline-flex gap-[6px]">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setPlanFor({ id: w.organization.id, name: w.organization.name, tier: tierOf(w) })}
                        >
                          {t('tdw_admin_change_plan', 'Change plan')}
                        </Button>
                        <Button size="sm" icon="user" loading={busy === w.id} loadingLabel={t('tdw_admin_opening', 'Opening…')} onClick={() => impersonate(w)}>
                          {t('tdw_admin_impersonate', 'Impersonate')}
                        </Button>
                      </span>
                    ),
                  },
                ]}
              />
            </Section>
          </div>
        ) : null}
      </Drawer>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={t('tdw_admin_deactivate_title', 'Deactivate {{name}}?', {
          name: `\u2068${user ? fullName(user) : ''}\u2069`,
          interpolation: { escapeValue: false },
        })}
        description={t(
          'tdw_admin_deactivate_desc',
          'They’re signed out on their next request and can’t sign in until you activate them again. Their workspaces and scheduled posts are kept.'
        )}
        confirmLabel={t('tdw_admin_deactivate', 'Deactivate')}
        cancelLabel={t('cancel', 'Cancel')}
        onConfirm={() => setActivated(false)}
      />
      <ConfirmDialog
        open={deletionLink}
        onClose={() => setDeletionLink(false)}
        title={t('tdw_admin_deletion_link_title', 'Send {{name}} an account deletion link?', {
          // the name and address keep their own direction in Arabic (FSI … PDI)
          name: `\u2068${user ? fullName(user) : ''}\u2069`,
          interpolation: { escapeValue: false },
        })}
        description={t(
          'tdw_admin_deletion_link_desc',
          'We email {{email}} a link that works for 30 minutes. Nothing is deleted unless they sign in and confirm.',
          { email: `\u2068${user?.email || ''}\u2069`, interpolation: { escapeValue: false } }
        )}
        confirmLabel={t('tdw_admin_deletion_link_confirm', 'Send link')}
        cancelLabel={t('cancel', 'Cancel')}
        onConfirm={sendDeletionLink}
      />
      <ChangePlanDialog workspace={planFor} onClose={() => setPlanFor(null)} onDone={onChanged} />
    </>
  );
};

// ── Page ────────────────────────────────────────────────────────────────────

export const AdminUsersPage = () => {
  const t = useT();
  const toast = useToaster();
  const save = useAdminMutation();
  const { query, setQuery } = useTableQuery({ filters: ['status', 'role'] });
  const qs = tableQueryString(query);
  const { data, error, isLoading, isFetching, refetch } = useAdminUsers(qs);
  const [openId, setOpenId] = useOpenRow();
  const exportAll = useExportAll();
  const [bulk, setBulk] = useState<{ users: AdminUser[]; activated: boolean } | null>(null);

  const onPage = data?.items.find((u) => u.id === openId) || null;
  const { data: single, refetch: refetchSingle } = useAdminUser(
    openId && data && !onPage ? openId : null
  );
  const open = onPage || (single?.id === openId ? single : null);

  // One request per user through the same endpoint as the drawer; super
  // admins and your own account are refused by the server and counted.
  const applyBulk = async () => {
    const results = await Promise.allSettled(
      bulk!.users.map((u) =>
        save(`/admin/console/users/${u.id}/activation`, 'PUT', { activated: bulk!.activated })
      )
    );
    const failed = results.filter((r) => r.status === 'rejected').length;
    toast.show(
      failed
        ? t('tdw_admin_bulk_partial', '{{done}} updated, {{skipped}} skipped (super admins and your own account can’t be changed)', {
            done: results.length - failed,
            skipped: failed,
          })
        : bulk!.activated
        ? t('tdw_admin_bulk_activated', '{{count}} users activated', { count: results.length })
        : t('tdw_admin_bulk_deactivated', '{{count}} users deactivated', { count: results.length }),
      failed ? 'warning' : 'success'
    );
    refetch();
  };

  const columns: DataColumn<AdminUser>[] = [
    {
      key: 'name',
      label: t('tdw_admin_user', 'User'),
      title: 'User',
      sortable: true,
      hideable: false,
      csv: (u) => fullName(u),
      render: (u) => (
        <span className="pz-cell-person">
          <Avatar name={fullName(u)} size={28} />
          <span className="min-w-0">
            <span className="pz-set-label truncate">{fullName(u)}</span>
            <span className="caption pz-muted truncate">{u.email}</span>
          </span>
        </span>
      ),
    },
    { key: 'email', label: t('tdw_admin_email', 'Email'), title: 'Email', sortable: true, defaultHidden: true, csv: (u) => u.email, render: (u) => u.email },
    {
      key: 'workspaces',
      label: t('tdw_admin_workspaces', 'Workspaces'),
      title: 'Workspaces',
      csv: (u) => u.organizations.map((w) => `${w.organization.name} (${planLabel(t, w)})`).join('; '),
      render: (u) => (
        <span className="caption grid">
          {u.organizations.slice(0, 2).map((w) => (
            <span key={w.id}>
              {w.organization.name} <span className="pz-muted">· {planLabel(t, w)}</span>
            </span>
          ))}
          {u.organizations.length > 2 ? (
            <span className="pz-muted">{t('tdw_admin_more', '+{{count}} more', { count: u.organizations.length - 2 })}</span>
          ) : null}
        </span>
      ),
    },
    {
      key: 'status',
      label: t('tdw_admin_col_status', 'Status'),
      title: 'Status',
      csv: (u) => (u.activated ? 'active' : 'inactive') + (u.isSuperAdmin ? ' super admin' : ''),
      render: (u) => (
        <span className="inline-flex gap-[6px] flex-wrap">
          {u.activated ? (
            <Pill tone="ok" icon="check">{t('tdw_admin_status_active', 'Active')}</Pill>
          ) : (
            <Pill tone="warn" icon="lock">{t('tdw_admin_status_inactive', 'Inactive')}</Pill>
          )}
          {u.isSuperAdmin ? <Pill tone="brand" icon="shield-check">{t('admin', 'Admin')}</Pill> : null}
        </span>
      ),
    },
    // "About you" onboarding answers
    {
      key: 'source',
      defaultHidden: true,
      label: t('tdw_admin_heard_via', 'Heard via'),
      title: 'Heard via',
      exportAlways: true,
      csv: (u) => (u.onboarding ? onboardingAnswer('source', u.onboarding.source, u.onboarding.sourceOther) : ''),
      render: (u) => <OnboardingCell user={u} question="source" />,
    },
    {
      key: 'userType',
      defaultHidden: true,
      label: t('tdw_admin_user_type', 'User type'),
      title: 'User type',
      exportAlways: true,
      csv: (u) => (u.onboarding ? onboardingAnswer('role', u.onboarding.role, u.onboarding.roleOther) : ''),
      render: (u) => <OnboardingCell user={u} question="role" />,
    },
    {
      key: 'goal',
      label: t('tdw_admin_goal', 'Goal'),
      title: 'Goal',
      exportAlways: true,
      defaultHidden: true,
      csv: (u) => (u.onboarding ? onboardingAnswer('goal', u.onboarding.goal, u.onboarding.goalOther) : ''),
      render: (u) => <OnboardingCell user={u} question="goal" />,
    },
    {
      key: 'company',
      label: t('tdw_admin_company', 'Company'),
      title: 'Company',
      exportAlways: true,
      defaultHidden: true,
      csv: (u) => [u.onboarding?.company, u.onboarding?.website].filter(Boolean).join(' · '),
      render: (u) => <span className="caption">{[u.onboarding?.company, u.onboarding?.website].filter(Boolean).join(' · ') || '—'}</span>,
    },
    { key: 'provider', label: t('tdw_admin_sign_in', 'Sign-in'), title: 'Sign-in', defaultHidden: true, csv: (u) => u.providerName, render: (u) => <span className="caption">{signInMethod(t, u.providerName)}</span> },
    { key: 'lastOnline', defaultHidden: true, exportAlways: true, label: t('tdw_admin_last_seen', 'Last seen'), title: 'Last seen', sortable: true, csv: (u) => u.lastOnline, render: (u) => <span className="time">{date(u.lastOnline)}</span> },
    { key: 'createdAt', label: t('tdw_admin_joined', 'Joined'), title: 'Joined', sortable: true, csv: (u) => u.createdAt, render: (u) => <span className="time">{date(u.createdAt)}</span> },
  ];

  return (
    <AdminPage
      title={t('tdw_admin_users', 'Users')}
      description={t(
        'tdw_admin_users_desc',
        'Everyone with an account on this instance. Open a user to impersonate them, change a workspace’s plan or deactivate them.'
      )}
    >
      {error ? (
        <Banner tone="error" title={t('tdw_admin_users_load_failed', 'Couldn’t load users.')}>
          {error.message}
        </Banner>
      ) : null}
      <DataTable
        id="admin-users"
        columns={columns}
        rows={data?.items || []}
        total={data?.total || 0}
        rowKey={(u) => u.id}
        query={query}
        onQueryChange={setQuery}
        loading={isLoading || isFetching}
        error={error ? error.message : null}
        onRetry={() => refetch()}
        searchPlaceholder={t('tdw_admin_users_search', 'Name, email, workspace or ID')}
        filters={[
          {
            key: 'status',
            label: t('tdw_admin_col_status', 'Status'),
            options: [
              { value: 'active', label: t('tdw_admin_status_active', 'Active') },
              { value: 'inactive', label: t('tdw_admin_status_inactive', 'Inactive') },
            ],
          },
          {
            key: 'role',
            label: t('tdw_admin_role', 'Role'),
            options: [
              { value: 'superadmin', label: t('tdw_admin_super_admin', 'Super admin') },
              { value: 'member', label: t('tdw_admin_everyone_else', 'Everyone else') },
            ],
          },
        ]}
        onRowClick={(u) => setOpenId(u.id)}
        activeKey={openId}
        selectable
        bulkActions={(rows, clear) => (
          <>
            <button type="button" className="pz-link-btn" onClick={() => { setBulk({ users: rows, activated: true }); clear(); }}>
              {t('tdw_admin_activate', 'Activate')}
            </button>
            <button type="button" className="pz-link-btn" onClick={() => { setBulk({ users: rows, activated: false }); clear(); }}>
              {t('tdw_admin_deactivate', 'Deactivate')}
            </button>
          </>
        )}
        exportAll={() => exportAll<AdminUser>('/admin/console/users', qs)}
        empty={t('tdw_admin_users_empty', 'No users yet')}
      />
      <UserDrawer
        user={open}
        onClose={() => setOpenId(null)}
        onChanged={() => {
          refetch();
          refetchSingle();
        }}
      />
      <ConfirmDialog
        open={!!bulk}
        onClose={() => setBulk(null)}
        tone={bulk?.activated ? 'primary' : 'destructive'}
        title={
          bulk?.activated
            ? t('tdw_admin_bulk_activate_title', 'Activate {{count}} users?', { count: bulk?.users.length || 0 })
            : t('tdw_admin_bulk_deactivate_title', 'Deactivate {{count}} users?', { count: bulk?.users.length || 0 })
        }
        description={
          bulk?.activated
            ? t('tdw_admin_bulk_activate_desc', 'They can sign in again.')
            : t(
                'tdw_admin_bulk_deactivate_desc',
                'They’re signed out on their next request and can’t sign in until you activate them again. Super admins and your own account are skipped.'
              )
        }
        confirmLabel={bulk?.activated ? t('tdw_admin_activate', 'Activate') : t('tdw_admin_deactivate', 'Deactivate')}
        cancelLabel={t('cancel', 'Cancel')}
        onConfirm={applyBulk}
      />
    </AdminPage>
  );
};
