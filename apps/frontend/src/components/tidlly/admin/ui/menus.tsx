'use client';

import React, { ComponentProps } from 'react';
import { DropdownMenu as MenuPrimitive } from '@animate-ui/react/primitives/radix-ui/dropdown-menu';
import { Popover as PopoverPrimitive } from '@animate-ui/react/primitives/radix-ui/popover';
import { Tooltip as TooltipPrimitive } from '@animate-ui/react/primitives/radix-ui/tooltip';
import { Select as SelectPrimitive } from '@animate-ui/react/primitives/radix-ui/select';
import { Icon } from '@gitroom/frontend/components/tidlly/ui';
import { cn } from './cn';

// shadcn/ui DropdownMenu, Popover, Tooltip and Select on Animate UI's Radix
// primitives (Motion opens them from their trigger). They portal to <body>,
// so each popup carries `adm-portal`, which gives it the console's variables.
const popup =
  'adm-portal z-[510] min-w-[160px] rounded-[8px] border border-adm-border bg-adm-popover p-[4px] text-[13px] text-adm-foreground shadow-md outline-none';
const item =
  'relative flex cursor-default select-none items-center gap-[8px] rounded-[5px] px-[8px] py-[6px] outline-none data-[disabled]:pointer-events-none data-[highlighted]:bg-adm-accent data-[disabled]:opacity-50 [&_svg]:shrink-0 [&_svg]:text-adm-muted-foreground';

export const DropdownMenu = MenuPrimitive.Root;
export const DropdownMenuTrigger = MenuPrimitive.Trigger;
export const DropdownMenuGroup = MenuPrimitive.Group;

export const DropdownMenuContent = ({
  className,
  sideOffset = 4,
  ...props
}: ComponentProps<typeof MenuPrimitive.Content>) => (
  <MenuPrimitive.Portal>
    <MenuPrimitive.Content sideOffset={sideOffset} className={cn(popup, className)} {...props} />
  </MenuPrimitive.Portal>
);

export const DropdownMenuItem = ({
  className,
  destructive,
  ...props
}: ComponentProps<typeof MenuPrimitive.Item> & { destructive?: boolean }) => (
  <MenuPrimitive.Item
    className={cn(item, destructive && 'text-adm-destructive [&_svg]:text-adm-destructive', className)}
    {...props}
  />
);

export const DropdownMenuCheckboxItem = ({
  className,
  children,
  ...props
}: ComponentProps<typeof MenuPrimitive.CheckboxItem>) => (
  <MenuPrimitive.CheckboxItem className={cn(item, 'ps-[28px]', className)} {...props}>
    <span className="absolute start-[8px] grid size-[14px] place-items-center">
      <MenuPrimitive.ItemIndicator>
        <Icon name="check" size={14} />
      </MenuPrimitive.ItemIndicator>
    </span>
    {children}
  </MenuPrimitive.CheckboxItem>
);

export const DropdownMenuLabel = ({ className, ...props }: ComponentProps<typeof MenuPrimitive.Label>) => (
  <MenuPrimitive.Label className={cn('px-[8px] py-[6px] text-[12px] font-medium text-adm-muted-foreground', className)} {...props} />
);

export const DropdownMenuSeparator = ({ className, ...props }: ComponentProps<typeof MenuPrimitive.Separator>) => (
  <MenuPrimitive.Separator className={cn('-mx-[4px] my-[4px] h-px bg-adm-border', className)} {...props} />
);

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverAnchor = PopoverPrimitive.Anchor;

export const PopoverContent = ({
  className,
  align = 'center',
  sideOffset = 4,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Content>) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Content
      align={align}
      sideOffset={sideOffset}
      className={cn(popup, 'w-[280px] p-[12px]', className)}
      {...props}
    />
  </PopoverPrimitive.Portal>
);

export const TooltipProvider = TooltipPrimitive.Provider;
export const Tooltip = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;

export const TooltipContent = ({
  className,
  sideOffset = 6,
  ...props
}: ComponentProps<typeof TooltipPrimitive.Content>) => (
  <TooltipPrimitive.Portal>
    <TooltipPrimitive.Content
      sideOffset={sideOffset}
      className={cn(
        'adm-portal z-[520] max-w-[280px] rounded-[6px] bg-adm-foreground px-[8px] py-[5px] text-[12px] leading-[16px] text-adm-background shadow-md',
        className
      )}
      {...props}
    />
  </TooltipPrimitive.Portal>
);

export const Select = SelectPrimitive.Root;
export const SelectValue = SelectPrimitive.Value;
export const SelectGroup = SelectPrimitive.Group;

export const SelectTrigger = ({
  className,
  children,
  ...props
}: ComponentProps<typeof SelectPrimitive.Trigger>) => (
  <SelectPrimitive.Trigger
    className={cn(
      'flex h-[32px] w-full min-w-0 items-center justify-between gap-[8px] whitespace-nowrap rounded-[6px] border border-adm-input bg-adm-card px-[10px] text-[13px] text-adm-foreground shadow-sm outline-none transition-[border-color,box-shadow] duration-150 focus-visible:border-adm-ring focus-visible:ring-2 focus-visible:ring-adm-ring/20 disabled:cursor-not-allowed disabled:opacity-50 data-[placeholder]:text-adm-muted-foreground [&>span]:truncate',
      className
    )}
    {...props}
  >
    {children}
    <SelectPrimitive.Icon asChild>
      <Icon name="chevron-down" size={14} className="shrink-0 text-adm-muted-foreground" />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
);

export const SelectContent = ({
  className,
  children,
  position = 'popper',
  ...props
}: ComponentProps<typeof SelectPrimitive.Content>) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      position={position}
      sideOffset={4}
      className={cn(popup, 'max-h-[320px] min-w-[var(--radix-select-trigger-width)] overflow-hidden', className)}
      {...props}
    >
      <SelectPrimitive.Viewport>{children}</SelectPrimitive.Viewport>
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
);

export const SelectItem = ({
  className,
  children,
  ...props
}: ComponentProps<typeof SelectPrimitive.Item>) => (
  <SelectPrimitive.Item className={cn(item, 'pe-[28px]', className)} {...props}>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    <span className="absolute end-[8px] grid size-[14px] place-items-center">
      <SelectPrimitive.ItemIndicator>
        <Icon name="check" size={14} />
      </SelectPrimitive.ItemIndicator>
    </span>
  </SelectPrimitive.Item>
);
