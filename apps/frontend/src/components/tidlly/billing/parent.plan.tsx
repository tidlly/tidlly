'use client';

// Billing in a workspace created from another one (Organization.parentId):
// it runs on that workspace's plan, so there is nothing to buy here. Says
// whose plan it uses and leads there.
import React, { FC, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  Button,
  Icon,
  TidllyScope,
} from '@gitroom/frontend/components/tidlly/ui';

export const ParentPlanBilling: FC<{
  // the workspace that pays, when this person is a member of it
  parent?: { id: string; name: string };
  // the plan no longer covers this workspace (cancelled, or fewer workspaces)
  paused?: boolean;
}> = ({ parent, paused }) => {
  const t = useT();
  const fetch = useFetch();
  const [going, setGoing] = useState(false);

  // to that workspace's Billing, as switching from the workspace list does
  const goToParent = async () => {
    if (!parent) {
      return;
    }
    setGoing(true);
    await fetch('/user/change-org', {
      method: 'POST',
      body: JSON.stringify({ id: parent.id }),
    });
    window.location.assign('/billing');
  };

  return (
    <TidllyScope className="tdw-billing-page">
      <section className="pz-bill-card pz-bill-center">
        <span className="pz-retention-mark" aria-hidden="true">
          <Icon name="building-2" size={20} />
        </span>
        <h2 className="title-2 m-0">
          {paused
            ? t('tdw_parent_plan_paused_title', 'This workspace is paused')
            : parent
            ? t('tdw_parent_plan_title', 'This workspace uses {{name}}’s plan', {
                name: parent.name,
              })
            : t(
                'tdw_parent_plan_title_other',
                'This workspace uses another workspace’s plan'
              )}
        </h2>
        <p>
          {paused
            ? t(
                'tdw_parent_plan_paused_desc',
                'The plan of the workspace that pays doesn’t include it right now, so it can’t post. Upgrade or renew that plan and it picks up where it left off.'
              )
            : t(
                'tdw_parent_plan_desc',
                'Its channels and AI credits count toward that plan’s limits. The plan, payment method and invoices are managed from the workspace that pays.'
              )}
        </p>
        {parent ? (
          <Button variant="primary" loading={going} onClick={goToParent}>
            {t('tdw_parent_plan_go', 'Go to {{name}}', { name: parent.name })}
          </Button>
        ) : null}
      </section>
    </TidllyScope>
  );
};
