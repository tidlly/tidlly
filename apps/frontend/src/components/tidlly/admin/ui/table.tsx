import React, { forwardRef, HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from './cn';

// shadcn/ui Table. The wrapper scrolls, so wide tables never push the page.
export const Table = forwardRef<HTMLTableElement, HTMLAttributes<HTMLTableElement> & { wrapClassName?: string }>(
  ({ className, wrapClassName, ...props }, ref) => (
    <div className={cn('relative w-full overflow-auto', wrapClassName)}>
      <table ref={ref} className={cn('w-full caption-bottom border-collapse text-[13px]', className)} {...props} />
    </div>
  )
);
Table.displayName = 'Table';

export const TableHeader = ({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) => (
  <thead className={cn('[&_tr]:border-b [&_tr]:border-adm-border', className)} {...props} />
);

export const TableBody = ({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) => (
  <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />
);

export const TableRow = forwardRef<HTMLTableRowElement, HTMLAttributes<HTMLTableRowElement>>(
  ({ className, ...props }, ref) => (
    <tr
      ref={ref}
      className={cn(
        'border-b border-adm-border transition-colors duration-100 hover:bg-adm-muted/50 data-[state=selected]:bg-adm-muted',
        className
      )}
      {...props}
    />
  )
);
TableRow.displayName = 'TableRow';

export const TableHead = ({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) => (
  <th
    className={cn(
      'sticky top-0 z-[1] h-[36px] whitespace-nowrap bg-adm-card px-[12px] text-start align-middle text-[12px] font-medium text-adm-muted-foreground',
      className
    )}
    {...props}
  />
);

export const TableCell = ({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) => (
  <td className={cn('px-[12px] py-[8px] align-middle', className)} {...props} />
);
