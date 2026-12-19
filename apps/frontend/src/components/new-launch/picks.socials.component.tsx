'use client';

import { FC } from 'react';
import clsx from 'clsx';
import SafeImage from '@gitroom/react/helpers/safe.image';
import { useLaunchStore } from '@gitroom/frontend/components/new-launch/store';
import { useShallow } from 'zustand/react/shallow';
import { useExistingData } from '@gitroom/frontend/components/launches/helpers/use.existing.data';
import { Check } from '@gitroom/frontend/components/launches/tags.component';
import { Integrations } from '@gitroom/frontend/components/launches/calendar.context';
import { TidllyAvatarImage } from '@gitroom/frontend/components/tidlly/editor/channel.avatar';

const PlatformBadge: FC<{ integration: Integrations }> = ({ integration }) => {
  return integration.identifier === 'youtube' ? (
    <img
      src="/icons/platforms/youtube.svg"
      className="tdw-pick-net absolute z-10 bottom-0 -end-[5px] min-w-[16px]"
      width={16}
    />
  ) : (
    <SafeImage
      src={`/icons/platforms/${integration.identifier}.png`}
      className="tdw-pick-net rounded-[4px] absolute z-10 bottom-0 -end-[5px] min-w-[16px] min-h-[16px]"
      alt={integration.identifier}
      width={16}
      height={16}
    />
  );
};

// a channel row with a checkbox, for the phone sheets
export const IntegrationListRow: FC<{
  integration: Integrations;
  selected: boolean;
  onClick: () => void;
}> = ({ integration, selected, onClick }) => {
  return (
    <div
      onClick={onClick}
      className="flex items-center gap-[12px] py-[8px] cursor-pointer select-none"
    >
      <div className="relative">
        <TidllyAvatarImage
          src={integration.picture}
          name={integration.name}
          className="rounded-[8px] w-[40px] h-[40px] min-w-[40px] min-h-[40px]"
        />
        <PlatformBadge integration={integration} />
      </div>
      <div className="flex-1 min-w-0 truncate text-[14px] font-[600]">
        {integration.name}
      </div>
      <Check onChange={() => {}} value={selected} />
    </div>
  );
};

export const PicksSocialsComponent: FC<{
  toolTip?: boolean;
  list?: boolean;
}> = ({ toolTip, list }) => {
  const exising = useExistingData();

  const {
    locked,
    addOrRemoveSelectedIntegration,
    integrations,
    selectedIntegrations,
  } = useLaunchStore(
    useShallow((state) => ({
      integrations: state.integrations,
      selectedIntegrations: state.selectedIntegrations,
      addOrRemoveSelectedIntegration: state.addOrRemoveSelectedIntegration,
      locked: state.locked,
    }))
  );

  const availableIntegrations = integrations.filter((f) => {
    if (exising.integration) {
      return f.id === exising.integration;
    }
    return !f.inBetweenSteps && !f.disabled && !f.refreshNeeded;
  });

  const toggleIntegration = (integration: Integrations) => () => {
    if (exising.integration) {
      return;
    }
    addOrRemoveSelectedIntegration(integration, {});
  };

  if (list) {
    return (
      <div
        className={clsx(
          'flex flex-col gap-[4px]',
          locked && 'opacity-50 pointer-events-none'
        )}
      >
        {availableIntegrations.map((integration) => (
          <IntegrationListRow
            key={integration.id}
            integration={integration}
            selected={selectedIntegrations.some(
              (p) => p.integration.id === integration.id
            )}
            onClick={toggleIntegration(integration)}
          />
        ))}
      </div>
    );
  }

  return (
    <div className={clsx('flex', locked && 'opacity-50 pointer-events-none')}>
      <div className="flex flex-1">
        <div className="innerComponent flex-1 flex">
          <div className="flex flex-wrap gap-[12px] flex-1">
            {availableIntegrations.map((integration) => (
              <div
                key={integration.id}
                className="flex gap-[8px] items-center"
                {...(toolTip && {
                  'data-tooltip-id': 'tooltip',
                  'data-tooltip-content': integration.name,
                })}
              >
                <button
                  type="button"
                  onClick={toggleIntegration(integration)}
                  aria-pressed={
                    selectedIntegrations.findIndex(
                      (p) => p.integration.id === integration.id
                    ) !== -1
                  }
                  aria-label={integration.name}
                  className={clsx(
                    'cursor-pointer border-[2px] relative rounded-full flex justify-center items-center bg-fifth filter transition-all duration-500',
                    selectedIntegrations.findIndex(
                      (p) => p.integration.id === integration.id
                    ) === -1
                      ? 'grayscale border-transparent'
                      : 'border-[#622FF6]'
                  )}
                >
                  <TidllyAvatarImage
                    src={integration.picture}
                    name={integration.name}
                    className={clsx(
                      'rounded-full transition-all w-[42px] h-[42px] min-w-[42px] border-[1.5px] min-h-[42px]',
                      selectedIntegrations.findIndex(
                        (p) => p.integration.id === integration.id
                      ) === -1
                        ? 'border-transparent'
                        : 'border-[#000]'
                    )}
                  />
                  <PlatformBadge integration={integration} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
