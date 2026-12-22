'use client';

import { useEffect, useRef } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** Behaviour for the server-rendered bar in LandingNav. The panels open in CSS (hover and
    focus); this adds what CSS can't: each trigger's aria-expanded, Escape to close a panel and
    keep focus on its trigger, and on a touch screen a first tap that opens the panel instead of
    following the link. The phone menu opens from the menu button, locks the page scroll, keeps
    Tab inside the bar and the menu, and closes on Escape or when the layout widens. The bar gets
    a hairline once the page scrolls. Renders nothing; it finds the bar as its parent
    <header data-nav>. */
export function NavController() {
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const nav = anchor.current?.closest<HTMLElement>('[data-nav]');
    if (!nav) return;
    const sheet = nav.querySelector<HTMLElement>('[data-sheet]');
    const burger = nav.querySelector<HTMLButtonElement>('[data-sheet-trigger]');
    const items = [...nav.querySelectorAll<HTMLElement>('.pz-nav-dd')];
    const trigger = (item: HTMLElement) => item.querySelector<HTMLElement>(':scope > .pz-nav-link');

    const setSheet = (on: boolean) => {
      if (!sheet || !burger) return;
      sheet.hidden = !on;
      burger.setAttribute('aria-expanded', String(on));
      burger.setAttribute('aria-label', (on ? burger.dataset.labelClose : burger.dataset.labelOpen) ?? '');
      document.documentElement.style.overflow = on ? 'hidden' : '';
      nav.classList.toggle('is-open', on);
    };

    const offs: (() => void)[] = [];
    const on = (el: EventTarget, type: string, fn: (e: never) => void, opts?: AddEventListenerOptions) => {
      el.addEventListener(type, fn as EventListener, opts);
      offs.push(() => el.removeEventListener(type, fn as EventListener, opts));
    };

    // Desktop panels: the trigger says whether its panel is showing; Escape closes it (data-shut
    // hides it until the pointer or focus leaves the item); a touch tap opens it first.
    let touch = false;
    items.forEach((item) => {
      const link = trigger(item);
      if (!link) return;
      link.setAttribute('aria-expanded', 'false');
      const show = (open: boolean) => link.setAttribute('aria-expanded', String(open && !item.hasAttribute('data-shut')));
      const leave = () => {
        item.removeAttribute('data-shut');
        show(false);
      };
      on(item, 'pointerenter', () => show(true));
      // After Escape, focus stays on the trigger, so the panel stays shut until focus leaves too
      on(item, 'pointerleave', () => {
        if (!item.contains(document.activeElement)) leave();
      });
      on(item, 'focusin', () => show(true));
      on(item, 'focusout', (e: FocusEvent) => {
        if (!item.contains(e.relatedTarget as Node | null)) leave();
      });
      // A touch tap on a trigger opens its panel first; any other click (the second tap, a
      // mouse, Enter) follows the link.
      on(link, 'pointerdown', (e: PointerEvent) => {
        touch = e.pointerType === 'touch';
      });
      on(link, 'click', (e: MouseEvent) => {
        const first = touch && !item.classList.contains('is-open');
        touch = false;
        if (!first) return;
        e.preventDefault();
        items.forEach((other) => other.classList.toggle('is-open', other === item));
        show(true);
      });
    });
    on(document, 'pointerdown', (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest?.('.pz-nav-dd')) return;
      items.forEach((item) => {
        if (!item.classList.contains('is-open')) return;
        item.classList.remove('is-open');
        trigger(item)?.setAttribute('aria-expanded', 'false');
      });
    });

    if (burger) on(burger, 'click', () => setSheet(burger.getAttribute('aria-expanded') !== 'true'));
    on(window, 'keydown', (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (sheet && !sheet.hidden) {
          setSheet(false);
          burger?.focus();
          return;
        }
        const open = items.find((item) => item.contains(document.activeElement) || item.matches(':hover') || item.classList.contains('is-open'));
        if (!open) return;
        open.setAttribute('data-shut', '');
        open.classList.remove('is-open');
        const link = trigger(open);
        link?.setAttribute('aria-expanded', 'false');
        link?.focus();
        return;
      }
      // While the phone menu is open, Tab cycles through the bar and the menu only.
      if (e.key !== 'Tab' || !sheet || sheet.hidden) return;
      const visible = (el: HTMLElement) => el.offsetParent !== null || el === document.activeElement;
      const inMenu = [...sheet.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(visible);
      const first = nav.querySelector<HTMLElement>('.pz-nav-bar .pz-logo');
      const last = inMenu[inMenu.length - 1];
      if (!first || !last) return;
      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    });
    const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 10);
    onScroll();
    on(window, 'scroll', onScroll, { passive: true });
    // Leaving the phone layout closes the menu.
    const wide = window.matchMedia('(min-width: 961px)');
    on(wide, 'change', () => wide.matches && setSheet(false));

    return () => {
      offs.forEach((f) => f());
      document.documentElement.style.overflow = '';
    };
  }, []);

  return <span ref={anchor} hidden />;
}
