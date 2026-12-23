'use client';

// The console's building blocks, with the prop shapes its pages already use
// (title/description/action sections, option-list selects, open/onClose
// overlays), built from the shadcn/ui parts in this folder. Pages import from
// './ui'; where a page needs something these don't cover it composes the
// shadcn parts directly.
import React, {
  ButtonHTMLAttributes,
  FC,
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
  useId,
  useState,
} from 'react';
import Link from 'next/link';
import { Icon, IconName, RollingNumber } from '@gitroom/frontend/components/tidlly/ui';
import { cn } from './cn';
import { Button as UiButton, buttonVariants } from './button';
import { Input as UiInput, Label, Textarea as UiTextarea } from './input';
import { Badge } from './badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './card';
import { Alert, AlertDescription, AlertTitle, Skeleton as UiSkeleton } from './misc';
import {
  Dialog as UiDialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from './dialog';
import {
  Select as UiSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tooltip as UiTooltip,
  TooltipContent,
  TooltipTrigger,
} from './menus';
import {
  RadioGroup as UiRadioGroup,
  RadioGroupItem,
  Switch as UiSwitch,
  Tabs as UiTabs,
  TabsList,
  TabsTrigger,
} from './controls';
import { Table as UiTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table';

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'smart';
type Size = 'sm' | 'md' | 'lg';

const VARIANT = {
  primary: 'default',
  secondary: 'outline',
  ghost: 'ghost',
  destructive: 'destructive',
  smart: 'secondary',
} as const;
const SIZE = { sm: 'sm', md: 'default', lg: 'lg' } as const;
const ICON = { sm: 12, md: 14, lg: 16 } as const;

export const Button: FC<
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: Variant;
    size?: Size;
    icon?: IconName;
    iconEnd?: IconName;
    loading?: boolean;
    loadingLabel?: string;
  }
> = ({ variant = 'secondary', size = 'md', icon, iconEnd, loading, loadingLabel, disabled, children, ...rest }) => (
  <UiButton
    {...rest}
    variant={VARIANT[variant]}
    size={SIZE[size]}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
  >
    {loading ? (
      <Icon name="loader-circle" size={ICON[size]} className="animate-spin" />
    ) : icon ? (
      <Icon name={icon} size={ICON[size]} />
    ) : null}
    {loading && loadingLabel ? loadingLabel : children}
    {iconEnd && !loading ? <Icon name={iconEnd} size={ICON[size]} className="rtl:-scale-x-100" /> : null}
  </UiButton>
);

// Navigation styled as a button (never a <button> inside an <a>).
export const LinkButton: FC<{
  href: string;
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  iconEnd?: IconName;
  className?: string;
  children: ReactNode;
}> = ({ href, variant = 'secondary', size = 'md', icon, iconEnd, className, children }) => (
  <Link
    href={href}
    className={cn(buttonVariants({ variant: VARIANT[variant], size: SIZE[size] }), 'no-underline', className)}
  >
    {icon ? <Icon name={icon} size={ICON[size]} /> : null}
    {children}
    {iconEnd ? <Icon name={iconEnd} size={ICON[size]} className="rtl:-scale-x-100" /> : null}
  </Link>
);

export const IconButton: FC<
  ButtonHTMLAttributes<HTMLButtonElement> & {
    icon: IconName;
    label: string;
    variant?: Variant;
    size?: 'sm' | 'md';
  }
> = ({ icon, label, variant = 'ghost', size = 'md', ...rest }) => (
  <UiTooltip>
    <TooltipTrigger asChild>
      <UiButton {...rest} aria-label={label} variant={VARIANT[variant]} size={size === 'sm' ? 'icon-sm' : 'icon'}>
        <Icon name={icon} size={size === 'sm' ? 14 : 16} />
      </UiButton>
    </TooltipTrigger>
    <TooltipContent>{label}</TooltipContent>
  </UiTooltip>
);

const TONE = { neutral: 'secondary', ok: 'success', warn: 'warning', bad: 'destructive', brand: 'outline' } as const;

export const Pill: FC<{
  tone?: keyof typeof TONE;
  icon?: IconName;
  children: ReactNode;
}> = ({ tone = 'neutral', icon, children }) => (
  <Badge variant={TONE[tone]}>
    {icon ? <Icon name={icon} size={12} /> : null}
    {children}
  </Badge>
);

// A titled card. Without children it is a header-only card.
export const Section: FC<{
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}> = ({ title, description, action, children, className }) => (
  <Card className={className}>
    <CardHeader className={children ? undefined : 'pb-[14px]'}>
      <div className="min-w-0">
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </div>
      {action ? <div className="flex shrink-0 gap-[8px]">{action}</div> : null}
    </CardHeader>
    {children ? <CardContent className="grid gap-[4px]">{children}</CardContent> : null}
  </Card>
);

// One setting: its name and what it does on the start side, the control on the end.
export const Row: FC<{
  label: ReactNode;
  description?: ReactNode;
  control: ReactNode;
}> = ({ label, description, control }) => (
  <div className="flex items-center justify-between gap-[20px] border-t border-adm-border py-[10px] first:border-t-0 first:pt-0 last:pb-0">
    <div className="grid min-w-0 gap-[2px]">
      <span className="text-[13px] font-medium">{label}</span>
      {description ? <span className="text-[12px] leading-[18px] text-adm-muted-foreground">{description}</span> : null}
    </div>
    {control ? <div className="shrink-0">{control}</div> : null}
  </div>
);

const BANNER = {
  info: { variant: 'default', icon: 'info' },
  warning: { variant: 'warning', icon: 'triangle-alert' },
  error: { variant: 'destructive', icon: 'circle-x' },
  success: { variant: 'success', icon: 'circle-check' },
  smart: { variant: 'default', icon: 'sparkles' },
} as const;

export const Banner: FC<{
  tone?: keyof typeof BANNER;
  icon?: IconName;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}> = ({ tone = 'info', icon, title, children, action }) => (
  <Alert variant={BANNER[tone].variant} role={tone === 'error' ? 'alert' : 'status'}>
    <Icon name={icon || BANNER[tone].icon} size={16} />
    <div className="min-w-0 flex-1">
      <AlertTitle>{title}</AlertTitle>
      {children ? <AlertDescription> {children}</AlertDescription> : null}
    </div>
    {action}
  </Alert>
);

export const Field: FC<{
  id: string;
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
  className?: string;
}> = ({ id, label, hint, error, children, className }) => {
  const note = error || hint;
  return (
    <div className={cn('grid min-w-0 content-start gap-[6px]', className)}>
      {label ? <Label htmlFor={id}>{label}</Label> : null}
      {children}
      {note ? (
        <p
          id={id + '-note'}
          className={cn(
            'm-0 flex items-center gap-[4px] text-[12px] leading-[16px]',
            error ? 'text-adm-destructive' : 'text-adm-muted-foreground'
          )}
        >
          {error ? <Icon name="triangle-alert" size={12} /> : null}
          {note}
        </p>
      ) : null}
    </div>
  );
};

export const Input: FC<
  Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
    label?: ReactNode;
    hint?: ReactNode;
    error?: ReactNode;
    icon?: IconName;
  }
> = ({ label, hint, error, className, icon, ...rest }) => {
  const gen = useId();
  const id = rest.id || gen;
  return (
    <Field id={id} label={label} hint={hint} error={error} className={className}>
      <span className="relative block">
        {icon ? (
          <Icon
            name={icon}
            size={14}
            className="pointer-events-none absolute start-[10px] top-1/2 -translate-y-1/2 text-adm-muted-foreground"
          />
        ) : null}
        <UiInput
          {...rest}
          id={id}
          className={icon ? 'ps-[30px]' : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={note(error, hint, id)}
        />
      </span>
    </Field>
  );
};

const note = (error: ReactNode, hint: ReactNode, id: string) => (error || hint ? id + '-note' : undefined);

export const Textarea: FC<
  TextareaHTMLAttributes<HTMLTextAreaElement> & {
    label?: ReactNode;
    hint?: ReactNode;
    error?: ReactNode;
  }
> = ({ label, hint, error, className, rows = 4, ...rest }) => {
  const gen = useId();
  const id = rest.id || gen;
  return (
    <Field id={id} label={label} hint={hint} error={error} className={className}>
      <UiTextarea
        {...rest}
        rows={rows}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={note(error, hint, id)}
      />
    </Field>
  );
};

export interface SelectOption<T extends string | number = string> {
  value: T;
  label: ReactNode;
  description?: ReactNode;
  icon?: IconName;
  disabled?: boolean;
}

// Radix Select has no empty value; an option whose value is '' goes through this.
const EMPTY = '__empty';

export function Select<T extends string | number = string>({
  label,
  hint,
  options,
  value,
  defaultValue,
  onChange,
  placeholder = 'Choose…',
  size = 'md',
  className,
  'aria-label': ariaLabel,
  width,
  disabled,
}: {
  label?: ReactNode;
  hint?: ReactNode;
  options: SelectOption<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (v: T) => void;
  placeholder?: string;
  size?: 'sm' | 'md';
  icon?: IconName;
  className?: string;
  'aria-label'?: string;
  width?: number | string;
  disabled?: boolean;
}) {
  const id = useId();
  const key = (v: T | undefined) => (v === undefined ? undefined : String(v) === '' ? EMPTY : String(v));
  return (
    <div className={cn('grid min-w-0 content-start gap-[6px]', className)} style={{ width }}>
      {label ? <Label htmlFor={id}>{label}</Label> : null}
      <UiSelect
        value={key(value)}
        defaultValue={key(defaultValue)}
        disabled={disabled}
        onValueChange={(v) => {
          const picked = options.find((o) => key(o.value) === v);
          if (picked) onChange?.(picked.value);
        }}
      >
        <SelectTrigger id={id} aria-label={ariaLabel} className={size === 'sm' ? 'h-[28px] text-[12px]' : undefined}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={String(o.value)} value={key(o.value)!} disabled={o.disabled}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </UiSelect>
      {hint ? <p className="m-0 text-[12px] leading-[16px] text-adm-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export const Switch: FC<{
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (v: boolean) => void;
  label?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  'aria-label'?: string;
}> = ({ checked, defaultChecked, onChange, label, description, disabled, 'aria-label': ariaLabel }) => {
  const id = useId();
  const control = (
    <UiSwitch
      id={id}
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={onChange}
      disabled={disabled}
      aria-label={label ? undefined : ariaLabel}
    />
  );
  if (!label) return control;
  return (
    <div className={cn('flex items-start gap-[10px]', disabled && 'opacity-60')}>
      {control}
      <label htmlFor={id} className="grid gap-[2px]">
        <span className="text-[13px] font-medium">{label}</span>
        {description ? <span className="text-[12px] leading-[18px] text-adm-muted-foreground">{description}</span> : null}
      </label>
    </div>
  );
};

export const Skeleton: FC<{
  width?: number | string;
  height?: number | string;
  radius?: number;
  className?: string;
}> = ({ width = '100%', height = 14, radius, className }) => (
  <UiSkeleton className={cn('inline-block', className)} style={{ width, height, borderRadius: radius }} />
);

export const Spinner: FC<{ size?: number; label?: string }> = ({ size = 20, label = 'Loading' }) => (
  <span role="status" aria-label={label} className="inline-flex text-adm-muted-foreground">
    <Icon name="loader-circle" size={size} className="animate-spin" />
  </span>
);

export const Avatar: FC<{
  name?: string;
  src?: string;
  size?: number;
  className?: string;
}> = ({ name = '', src, size = 32, className }) => {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center overflow-hidden rounded-full bg-adm-muted font-medium text-adm-muted-foreground',
        className
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
    >
      {src ? <img src={src} alt="" className="size-full object-cover" /> : <span aria-hidden="true">{initials}</span>}
    </span>
  );
};

export const EmptyState: FC<{
  icon?: IconName;
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  secondary?: ReactNode;
  size?: Size;
}> = ({ icon = 'calendar-days', title, body, action, secondary }) => (
  <div className="grid justify-items-center gap-[12px] px-[16px] py-[40px] text-center">
    <span className="grid size-[40px] place-items-center rounded-[10px] border border-adm-border bg-adm-muted text-adm-muted-foreground">
      <Icon name={icon} size={18} />
    </span>
    <div className="grid max-w-[420px] gap-[4px]">
      <h3 className="m-0 text-[14px] font-semibold">{title}</h3>
      {body ? <p className="m-0 text-[13px] leading-[20px] text-adm-muted-foreground">{body}</p> : null}
    </div>
    {action || secondary ? (
      <div className="flex flex-wrap justify-center gap-[8px]">
        {secondary}
        {action}
      </div>
    ) : null}
  </div>
);

export const Tooltip: FC<{
  label: string;
  side?: 'top' | 'bottom';
  children: ReactNode;
}> = ({ label, side = 'top', children }) => (
  <UiTooltip>
    <TooltipTrigger asChild>
      <span className="inline-flex">{children}</span>
    </TooltipTrigger>
    <TooltipContent side={side}>{label}</TooltipContent>
  </UiTooltip>
);

const DIALOG = { sm: 'max-w-[420px]', md: 'max-w-[520px]', lg: 'max-w-[720px]' };

export const Dialog: FC<{
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: Size;
  sheet?: boolean;
  className?: string;
}> = ({ open, onClose, title, description, children, footer, size = 'md', className }) => (
  <UiDialog open={open} onOpenChange={(next) => !next && onClose()}>
    <DialogContent
      className={cn(DIALOG[size], className)}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {description ? <DialogDescription>{description}</DialogDescription> : null}
      </DialogHeader>
      {children ? <div className="grid gap-[12px]">{children}</div> : null}
      {footer ? <DialogFooter>{footer}</DialogFooter> : null}
    </DialogContent>
  </UiDialog>
);

// Only for destructive, irreversible actions.
export const ConfirmDialog: FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: ReactNode;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'destructive' | 'primary';
}> = ({ open, onClose, onConfirm, title, description, confirmLabel, cancelLabel = 'Cancel', tone = 'destructive' }) => {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone}
            loading={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
              } finally {
                setBusy(false);
              }
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
};

// A row's details: a sheet from the end edge (the left in Arabic).
export const Drawer: FC<{
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'md' | 'lg';
}> = ({ open, onClose, title, description, children, footer, size = 'md' }) => {
  const rtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()} direction={rtl ? 'left' : 'right'}>
      <SheetContent className={size === 'lg' ? 'max-w-[760px]' : 'max-w-[520px]'}>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          {description ? <SheetDescription>{description}</SheetDescription> : null}
        </SheetHeader>
        <SheetBody>{children}</SheetBody>
        {footer ? <SheetFooter>{footer}</SheetFooter> : null}
      </SheetContent>
    </Sheet>
  );
};

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { value: T; label: ReactNode; count?: number; icon?: IconName }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <UiTabs value={value} onValueChange={(v) => onChange(v as T)}>
      <TabsList>
        {tabs.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value}>
            {tab.icon ? <Icon name={tab.icon} size={14} /> : null}
            {tab.label}
            {tab.count !== undefined ? (
              <span className="rounded-[4px] bg-adm-muted px-[5px] text-[11px] leading-[16px] tabular-nums text-adm-muted-foreground">
                {tab.count}
              </span>
            ) : null}
          </TabsTrigger>
        ))}
      </TabsList>
    </UiTabs>
  );
}

// A small set of exclusive choices: the same tab strip, sized to its content.
export function SegmentedControl<T extends string>({
  options,
  value,
  defaultValue,
  onChange,
  label,
}: {
  options: { value: T; label: ReactNode; icon?: IconName }[];
  value?: T;
  defaultValue?: T;
  onChange?: (v: T) => void;
  label: string;
  size?: 'sm' | 'md';
}) {
  return (
    <UiTabs value={value} defaultValue={defaultValue} onValueChange={(v) => onChange?.(v as T)}>
      <TabsList aria-label={label}>
        {options.map((o) => (
          <TabsTrigger key={o.value} value={o.value}>
            {o.icon ? <Icon name={o.icon} size={14} /> : null}
            {o.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </UiTabs>
  );
}

// Card-style choices.
export function RadioGroup<T extends string>({
  options,
  value,
  onChange,
  label,
  columns = 1,
}: {
  options: { value: T; label: ReactNode; description?: ReactNode; icon?: IconName }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  columns?: number;
}) {
  const name = useId();
  return (
    <UiRadioGroup
      aria-label={label}
      value={value}
      onValueChange={(v) => onChange(v as T)}
      className="mobile:!grid-cols-1"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {options.map((o) => (
        <label
          key={o.value}
          htmlFor={name + o.value}
          className={cn(
            'flex cursor-pointer items-start gap-[10px] rounded-[8px] border border-adm-border bg-adm-card p-[12px] transition-colors duration-150 hover:bg-adm-accent',
            o.value === value && 'border-adm-primary bg-adm-accent'
          )}
        >
          <RadioGroupItem id={name + o.value} value={o.value} className="mt-[1px]" />
          <span className="grid gap-[2px]">
            <span className="flex items-center gap-[6px] text-[13px] font-medium">
              {o.icon ? <Icon name={o.icon} size={14} /> : null}
              {o.label}
            </span>
            {o.description ? (
              <span className="text-[12px] leading-[18px] text-adm-muted-foreground">{o.description}</span>
            ) : null}
          </span>
        </label>
      ))}
    </UiRadioGroup>
  );
}

export interface TableColumn<R> {
  key: string;
  label: ReactNode;
  width?: number | string;
  align?: 'left' | 'right' | 'center' | 'start' | 'end';
  render?: (row: R) => ReactNode;
}

const align = (a?: TableColumn<unknown>['align']) =>
  a === 'right' || a === 'end' ? 'text-end' : a === 'center' ? 'text-center' : 'text-start';

// A short, static table (a breakdown, a member list). Lists use DataTable.
export function Table<R>({
  columns,
  rows,
  rowKey,
  loading,
  empty = 'Nothing here yet',
  dense,
}: {
  columns: TableColumn<R>[];
  rows: R[];
  rowKey: (row: R) => string;
  loading?: boolean;
  empty?: ReactNode;
  dense?: boolean;
}) {
  const pad = dense ? 'py-[6px]' : undefined;
  return (
    <div className="overflow-hidden rounded-[8px] border border-adm-border">
      <UiTable>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((c) => (
              <TableHead key={c.key} style={{ width: c.width }} className={cn('h-[32px]', align(c.align))}>
                {c.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <TableRow key={i} className="hover:bg-transparent">
                {columns.map((c) => (
                  <TableCell key={c.key}>
                    <UiSkeleton className="h-[12px] w-[70%]" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : rows.length ? (
            rows.map((r) => (
              <TableRow key={rowKey(r)}>
                {columns.map((c) => (
                  <TableCell key={c.key} className={cn(pad, align(c.align))}>
                    {c.render ? c.render(r) : ((r as Record<string, unknown>)[c.key] as ReactNode)}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="py-[24px] text-center text-adm-muted-foreground">
                {empty}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </UiTable>
    </div>
  );
}

// Stat card, kept plain: the label with a small quiet icon, the number (it
// rolls in, the kit's RollingNumber), a change against the period before when
// there is one, a thin meter when the number is a share of something, and one
// line under it. No colour except the change (green or red) and a problem.
export const StatTile: FC<{
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  icon?: IconName;
  // change against the period before, in percent
  trend?: number | null;
  // a rise is bad news (errors): the change turns red on a rise
  trendDownIsGood?: boolean;
  // the filled share of the meter, 0 to 1
  meter?: number | null;
  loading?: boolean;
  tone?: 'neutral' | 'warn' | 'bad';
  href?: string;
}> = ({ label, value, hint, icon, trend, trendDownIsGood, meter, loading, tone = 'neutral', href }) => {
  const number = typeof value === 'string' && /^[\d,]+$/.test(value) ? Number(value.replace(/,/g, '')) : null;
  const good = typeof trend === 'number' ? (trendDownIsGood ? trend <= 0 : trend >= 0) : true;
  const body = (
    <>
      <span className="flex items-center justify-between gap-[8px]">
        <span className="min-w-0 truncate text-[13px] text-adm-muted-foreground">{label}</span>
        {icon ? <Icon name={icon} size={16} className="shrink-0 text-adm-muted-foreground/70" /> : null}
      </span>
      {loading ? (
        <UiSkeleton className="mt-[10px] h-[32px] w-[80px]" />
      ) : (
        <span className="mt-[8px] flex flex-wrap items-baseline gap-[8px]">
          <span
            className={cn(
              'text-[28px] font-semibold leading-[34px] tabular-nums tracking-[-0.02em]',
              tone === 'warn' && 'text-adm-warning',
              tone === 'bad' && 'text-adm-destructive'
            )}
          >
            {number !== null ? <RollingNumber value={number} group="," rollIn /> : value}
          </span>
          {typeof trend === 'number' ? (
            <span
              className={cn(
                'inline-flex items-center gap-[2px] text-[12px] font-medium tabular-nums',
                good ? 'text-adm-success' : 'text-adm-destructive'
              )}
            >
              <Icon name={trend >= 0 ? 'arrow-up' : 'arrow-down'} size={12} />
              {Math.abs(trend).toLocaleString('en-US', { maximumFractionDigits: 0 })}%
            </span>
          ) : null}
        </span>
      )}
      {typeof meter === 'number' && !loading ? (
        <span className="mt-[10px] block h-[3px] overflow-hidden rounded-full bg-adm-muted" aria-hidden="true">
          <span
            className="block h-full origin-left rounded-full bg-adm-foreground/70 transition-transform duration-700 ease-[var(--tdw-ease-settle,ease-out)] rtl:origin-right"
            style={{ transform: `scaleX(${Math.max(0, Math.min(1, meter))})` }}
          />
        </span>
      ) : null}
      {hint && !loading ? (
        <span className="mt-[8px] text-[12px] leading-[18px] text-adm-muted-foreground">{hint}</span>
      ) : null}
    </>
  );
  const box = 'grid content-start rounded-[12px] border border-adm-border bg-adm-card p-[16px] text-adm-foreground';
  return href ? (
    <Link href={href} className={cn(box, 'no-underline transition-colors duration-150 hover:bg-adm-muted/50')}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
};
