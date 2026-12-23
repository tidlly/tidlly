'use client';

import React, { CSSProperties, FC, ReactElement, ReactNode } from 'react';
import { ResponsiveContainer } from 'recharts';
import { cn } from './cn';

// shadcn/ui Chart: a sized container for a Recharts chart. `config` names each
// series and gives it a colour, exposed to the chart as `var(--color-<key>)`.
export type ChartConfig = Record<string, { label: ReactNode; color?: string }>;

export const ChartContainer: FC<{
  config: ChartConfig;
  className?: string;
  children: ReactElement;
}> = ({ config, className, children }) => (
  <div
    className={cn(
      'h-[240px] w-full text-[12px] [&_.recharts-cartesian-axis-tick_text]:fill-adm-muted-foreground [&_.recharts-cartesian-grid_line]:stroke-adm-border [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-adm-muted [&_.recharts-sector]:outline-none [&_.recharts-surface]:outline-none',
      className
    )}
    style={Object.entries(config).reduce(
      (all, [key, item]) => (item.color ? { ...all, [`--color-${key}`]: item.color } : all),
      {} as CSSProperties
    )}
  >
    <ResponsiveContainer width="100%" height="100%">
      {children}
    </ResponsiveContainer>
  </div>
);

// Passed to Recharts' <Tooltip content={…} />: Recharts supplies the rest.
export const ChartTooltipContent: FC<{
  config: ChartConfig;
  active?: boolean;
  label?: ReactNode;
  hideLabel?: boolean;
  payload?: readonly {
    name?: string | number;
    dataKey?: string | number;
    value?: number | string;
    color?: string;
    payload?: { fill?: string; name?: string };
  }[];
}> = ({ config, active, label, hideLabel, payload }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="grid min-w-[128px] gap-[6px] rounded-[8px] border border-adm-border bg-adm-popover px-[10px] py-[8px] text-[12px] text-adm-foreground shadow-md">
      {hideLabel || !label ? null : <span className="font-medium">{label}</span>}
      {payload.map((item) => {
        const key = String(item.dataKey ?? item.name);
        return (
          <span key={key + String(item.name)} className="flex items-center gap-[8px]">
            <span
              className="size-[8px] shrink-0 rounded-[2px]"
              style={{ background: item.payload?.fill || item.color }}
              aria-hidden="true"
            />
            <span className="text-adm-muted-foreground">{config[key]?.label || item.payload?.name || item.name}</span>
            <span className="ms-auto ps-[12px] font-medium tabular-nums">
              {typeof item.value === 'number' ? item.value.toLocaleString('en-US') : item.value}
            </span>
          </span>
        );
      })}
    </div>
  );
};
