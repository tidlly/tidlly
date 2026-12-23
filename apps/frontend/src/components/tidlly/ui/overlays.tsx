'use client';

// Tidlly UI kit: overlays (design system overlays.tsx). Toasts reuse upstream's
// own toaster (`useToaster`) so the app keeps a single toast stack.
import React, {
  FC,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { create } from 'zustand';
import { Button, cx, Icon } from './primitives';

/* useOverlayOpen — counts the open modal layers (the modal manager, dialogs,
   drawers, sheets, lightboxes), so floating page chrome such as the support
   chat (layout/crisp.component.tsx) can step aside while any is open. Only
   the modal manager's own layers: useHasOpenModal (layout/new-modal.tsx) */
const useOverlayStore = create<{ open: number }>(() => ({ open: 0 }));
export function useOverlayOpen(open: boolean) {
  useEffect(() => {
    if (!open) return;
    useOverlayStore.setState((s) => ({ open: s.open + 1 }));
    return () => useOverlayStore.setState((s) => ({ open: s.open - 1 }));
  }, [open]);
}
export const useHasOpenOverlay = () => useOverlayStore((s) => s.open > 0);
// the same, read outside React (event callbacks)
export const hasOpenOverlay = () => useOverlayStore.getState().open > 0;

/* usePresence — keeps a node mounted through its exit so it leaves the way it came */
export function usePresence(open: boolean, ms = 260) {
  const [mounted, setMounted] = useState(open);
  const [state, setState] = useState<'open' | 'closed'>(
    open ? 'open' : 'closed'
  );
  useEffect(() => {
    if (open) {
      setMounted(true);
      let inner = 0;
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setState('open'));
      });
      return () => {
        cancelAnimationFrame(outer);
        cancelAnimationFrame(inner);
      };
    }
    setState('closed');
    const t = setTimeout(() => setMounted(false), ms);
    return () => clearTimeout(t);
  }, [open]);
  return { mounted, state };
}

/* useGlide — the highlight that glides under a menu's rows. `move(row)` sends
   it under a row: hidden, it appears there in place, then glides from row to
   row; `move(null)` fades it out. The highlight is an absolutely placed span
   (`span` is its ref) that shares the rows' offset parent. With a row
   selector, `menu`
   holds the handlers for the menu: the highlight follows the pointer and the
   keyboard focus, and leaves with the pointer unless a row keeps the focus.
   Styles: .pz-glide (tidlly-ui.scss), .tdw-acct-glide (shell.scss). */
export function useGlide(rows?: string) {
  const el = useRef<HTMLSpanElement | null>(null);
  const span = useCallback((node: HTMLSpanElement | null) => {
    el.current = node;
  }, []);
  const move = useCallback((row?: HTMLElement | null) => {
    const hl = el.current;
    if (!hl) return;
    if (!row) {
      delete hl.dataset.on;
      return;
    }
    hl.style.transform = `translate(${row.offsetLeft}px, ${row.offsetTop}px)`;
    hl.style.width = `${row.offsetWidth}px`;
    hl.style.height = `${row.offsetHeight}px`;
    if (hl.dataset.on === undefined) {
      // lands under the row before it shows, so it fades in there
      hl.getBoundingClientRect();
      hl.dataset.on = '';
    }
  }, []);
  const rowAt = (target: EventTarget | null) =>
    rows && target instanceof Element
      ? target.closest<HTMLElement>(rows)
      : null;
  const menu = {
    onPointerMove: (e: React.PointerEvent) => {
      const row = rowAt(e.target);
      if (row) move(row);
    },
    // the keyboard's focus only: a menu that focuses its first row as it
    // opens under the pointer shows no highlight until the pointer moves
    onFocus: (e: React.FocusEvent) => {
      if (e.target.matches(':focus-visible')) move(rowAt(e.target));
    },
    onPointerLeave: (e: React.PointerEvent) => {
      const focused = document.activeElement;
      move(
        focused &&
          e.currentTarget.contains(focused) &&
          focused.matches(':focus-visible')
          ? rowAt(focused)
          : null
      );
    },
  };
  return { span, move, menu };
}

export function useEscape(open: boolean, onClose?: () => void) {
  useEffect(() => {
    if (!open || !onClose) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [open, onClose]);
}

/* usePopupEscape — a popup (date picker, repeat, tags…) closes on Escape and
   keeps the key to itself: only the newest open popup closes, and the modal
   or drawer around it (layout/new-modal.tsx) never sees that Escape, so it
   can't ask to close the composer. Listens on window in the capture phase,
   before the modal's document listener and wherever the focus is. A text
   field inside the popup keeps its own Escape (the picker's time field
   reverts what was typed); the modal ignores keys from fields anyway. With
   `ref`, a dialog opened above the popup (a confirm, "Add new tag") keeps
   its Escape: the popup only answers when it sits in the topmost dialog. */
type PopupEntry = {
  close: { current: () => void };
  node?: React.RefObject<HTMLElement | null>;
};
const popups: PopupEntry[] = [];
const onPopupEscape = (e: KeyboardEvent) => {
  const top = popups[popups.length - 1];
  if (e.key !== 'Escape' || e.isComposing || !top) return;
  const target = e.target as HTMLElement | null;
  if (target?.closest?.('input, textarea, select, [contenteditable="true"]')) {
    return;
  }
  const dialogs = document.querySelectorAll('[aria-modal="true"]');
  const topDialog = dialogs[dialogs.length - 1];
  const node = top.node?.current;
  if (topDialog && node && !topDialog.contains(node)) {
    return;
  }
  e.stopPropagation();
  e.preventDefault();
  top.close.current();
};
export function usePopupEscape(
  open: boolean,
  onClose: () => void,
  node?: React.RefObject<HTMLElement | null>
) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    if (!popups.length) {
      window.addEventListener('keydown', onPopupEscape, true);
    }
    const entry: PopupEntry = { close, node };
    popups.push(entry);
    return () => {
      const i = popups.lastIndexOf(entry);
      if (i > -1) popups.splice(i, 1);
      if (!popups.length) {
        window.removeEventListener('keydown', onPopupEscape, true);
      }
    };
  }, [open]);
}

/* Dialog — modal: scrim dims, the surface materializes (blur + scale).
   `sheet`: on phones it rises from the bottom edge as a sheet instead, like
   the app's plain modals (.tdw-modal-frame.is-sheet in consistency.scss) */
export const Dialog: FC<{
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  sheet?: boolean;
  className?: string;
}> = ({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  sheet,
  className,
}) => {
  const { mounted, state } = usePresence(open, 280);
  useEscape(open, onClose);
  useOverlayOpen(open);
  if (!mounted || typeof document === 'undefined') return null;
  // Portalled to <body>, so it carries its own .tdw-ui scope.
  return createPortal(
    <div className="tdw-ui">
      <div className="pz-overlay" data-state={state}>
        <div className="pz-scrim" onClick={onClose} />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={typeof title === 'string' ? title : undefined}
          className={cx(
            'pz-dialog',
            `pz-dialog-${size}`,
            sheet && 'is-sheet',
            className
          )}
          data-state={state}
        >
          <header className="pz-dialog-head">
            <div>
              <h2 className="title-2 pz-dialog-title">{title}</h2>
              {description ? (
                <p className="pz-dialog-desc">{description}</p>
              ) : null}
            </div>
            <button
              type="button"
              className="pz-iconbtn pz-btn-ghost pz-iconbtn-md"
              aria-label="Close"
              onClick={onClose}
            >
              <Icon name="x" />
            </button>
          </header>
          {children ? <div className="pz-dialog-body">{children}</div> : null}
          {footer ? <footer className="pz-dialog-foot">{footer}</footer> : null}
        </div>
      </div>
    </div>,
    document.body
  );
};

/* ConfirmDialog — only for destructive, irreversible actions */
export const ConfirmDialog: FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: ReactNode;
  description: ReactNode;
  confirmLabel: string;
  // translated by the caller; the kit itself has no strings
  cancelLabel?: string;
  tone?: 'destructive' | 'primary';
}> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'destructive',
}) => {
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
