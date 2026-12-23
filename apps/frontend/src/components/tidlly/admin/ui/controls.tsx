'use client';

import React, { ComponentProps } from 'react';
import { Switch as SwitchPrimitive } from '@animate-ui/react/primitives/radix-ui/switch';
import { Checkbox as CheckboxPrimitive } from '@animate-ui/react/primitives/radix-ui/checkbox';
import { Tabs as TabsPrimitive } from '@animate-ui/react/primitives/radix-ui/tabs';
import { RadioGroup as RadioPrimitive } from '@animate-ui/react/primitives/radix-ui/radio-group';
import { cn } from './cn';

// shadcn/ui Switch, Checkbox, Tabs and RadioGroup on Animate UI's Radix
// primitives: the thumb, the check and the tab highlight move on its springs.
export const Switch = ({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) => (
  <SwitchPrimitive.Root
    className={cn(
      'inline-flex h-[20px] w-[34px] shrink-0 cursor-pointer items-center rounded-full bg-adm-input/50 p-[2px] outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-adm-ring/40 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:justify-end data-[state=checked]:bg-adm-primary',
      className
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb className="block size-[16px] rounded-full bg-white shadow-sm" />
  </SwitchPrimitive.Root>
);

export const Checkbox = ({ className, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) => (
  <CheckboxPrimitive.Root
    className={cn(
      'grid size-[16px] shrink-0 place-items-center rounded-[4px] border border-adm-input bg-adm-card text-adm-primary-foreground outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-adm-ring/40 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-adm-primary data-[state=indeterminate]:border-adm-primary data-[state=checked]:bg-adm-primary data-[state=indeterminate]:bg-adm-primary',
      className
    )}
    {...props}
  >
    <CheckboxPrimitive.Indicator className="size-[12px]" />
  </CheckboxPrimitive.Root>
);

export const Tabs = TabsPrimitive.Root;

export const TabsList = ({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) => (
  <TabsPrimitive.List
    className={cn('inline-flex h-[32px] w-fit items-center gap-[2px] rounded-[8px] bg-adm-muted p-[2px] text-adm-muted-foreground', className)}
    {...props}
  />
);

export const TabsTrigger = ({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) => (
  <TabsPrimitive.Trigger
    className={cn(
      'inline-flex h-[28px] items-center justify-center gap-[6px] whitespace-nowrap rounded-[6px] px-[10px] text-[13px] font-medium outline-none transition-colors duration-150 hover:text-adm-foreground focus-visible:ring-2 focus-visible:ring-adm-ring/40 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-adm-card data-[state=active]:text-adm-foreground data-[state=active]:shadow-sm',
      className
    )}
    {...props}
  />
);

export const TabsContent = ({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) => (
  <TabsPrimitive.Content className={cn('outline-none', className)} {...props} />
);

export const RadioGroup = ({ className, ...props }: ComponentProps<typeof RadioPrimitive.Root>) => (
  <RadioPrimitive.Root className={cn('grid gap-[8px]', className)} {...props} />
);

export const RadioGroupItem = ({ className, ...props }: ComponentProps<typeof RadioPrimitive.Item>) => (
  <RadioPrimitive.Item
    className={cn(
      'grid size-[16px] shrink-0 place-items-center rounded-full border border-adm-input bg-adm-card outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-adm-ring/40 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-adm-primary',
      className
    )}
    {...props}
  >
    <RadioPrimitive.Indicator className="size-[8px] rounded-full bg-adm-primary" />
  </RadioPrimitive.Item>
);
