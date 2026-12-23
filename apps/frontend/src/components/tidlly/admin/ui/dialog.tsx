'use client';

import React, { ComponentProps, HTMLAttributes } from 'react';
import { Dialog as DialogPrimitive } from '@animate-ui/react/primitives/radix-ui/dialog';
import { Drawer as DrawerPrimitive } from '@animate-ui/react/primitives/radix-ui/drawer';
import { Icon } from '@gitroom/frontend/components/tidlly/ui';
import { cn } from './cn';

// shadcn/ui Dialog and Sheet on Animate UI's Radix primitives: Motion plays
// the enter and exit, so there are no CSS animation classes here.
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

const closeButton =
  'absolute end-[12px] top-[12px] grid size-[28px] place-items-center rounded-[6px] text-adm-muted-foreground outline-none transition-colors hover:bg-adm-accent hover:text-adm-foreground focus-visible:ring-2 focus-visible:ring-adm-ring/40';

export const DialogContent = ({
  className,
  children,
  closeLabel = 'Close',
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & { closeLabel?: string }) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="fixed inset-0 z-[500] bg-black/40" />
    <DialogPrimitive.Content
      className={cn(
        // centred with margins: Motion owns `transform` on this element
        'adm-portal fixed inset-0 z-[501] m-auto flex h-fit max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[480px] flex-col gap-[16px] overflow-auto rounded-[12px] border border-adm-border bg-adm-popover p-[20px] text-[13px] text-adm-foreground shadow-lg outline-none',
        className
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Close className={closeButton} aria-label={closeLabel}>
        <Icon name="x" size={16} />
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
);

export const DialogHeader = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('grid gap-[4px] pe-[28px]', className)} {...props} />
);

export const DialogFooter = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-wrap justify-end gap-[8px]', className)} {...props} />
);

export const DialogTitle = ({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) => (
  <DialogPrimitive.Title className={cn('m-0 text-[15px] font-semibold leading-[22px]', className)} {...props} />
);

export const DialogDescription = ({ className, ...props }: ComponentProps<typeof DialogPrimitive.Description>) => (
  <DialogPrimitive.Description className={cn('m-0 text-[13px] leading-[18px] text-adm-muted-foreground', className)} {...props} />
);

// Sheet: a panel from the end edge (the left in Arabic), for a row's details.
// It is read and copied from, so it doesn't drag (`handleOnly`, and it has no
// handle) and its text stays selectable.
export const Sheet = (props: ComponentProps<typeof DrawerPrimitive.Root>) => (
  <DrawerPrimitive.Root handleOnly {...props} />
);
export const SheetClose = DrawerPrimitive.Close;

export const SheetContent = ({
  className,
  children,
  closeLabel = 'Close',
  ...props
}: ComponentProps<typeof DrawerPrimitive.Content> & { closeLabel?: string }) => (
  <DrawerPrimitive.Portal>
    <DrawerPrimitive.Overlay className="fixed inset-0 z-[500] bg-black/40" />
    <DrawerPrimitive.Content
      className={cn(
        'adm-portal fixed inset-y-0 z-[501] flex w-full max-w-[560px] !select-text flex-col border-adm-border bg-adm-popover text-[13px] text-adm-foreground shadow-lg outline-none data-[vaul-drawer-direction=left]:left-0 data-[vaul-drawer-direction=right]:right-0 data-[vaul-drawer-direction=left]:border-r data-[vaul-drawer-direction=right]:border-l',
        className
      )}
      {...props}
    >
      {children}
      <DrawerPrimitive.Close className={closeButton} aria-label={closeLabel}>
        <Icon name="x" size={16} />
      </DrawerPrimitive.Close>
    </DrawerPrimitive.Content>
  </DrawerPrimitive.Portal>
);

export const SheetHeader = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('grid gap-[2px] border-b border-adm-border px-[20px] py-[14px] pe-[48px]', className)} {...props} />
);

export const SheetBody = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex-1 overflow-auto px-[20px] py-[16px]', className)} {...props} />
);

export const SheetFooter = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-wrap justify-end gap-[8px] border-t border-adm-border px-[20px] py-[12px]', className)} {...props} />
);

export const SheetTitle = ({ className, ...props }: ComponentProps<typeof DrawerPrimitive.Title>) => (
  <DrawerPrimitive.Title className={cn('m-0 text-[15px] font-semibold leading-[22px]', className)} {...props} />
);

export const SheetDescription = ({ className, ...props }: ComponentProps<typeof DrawerPrimitive.Description>) => (
  <DrawerPrimitive.Description className={cn('m-0 text-[13px] leading-[18px] text-adm-muted-foreground', className)} {...props} />
);
