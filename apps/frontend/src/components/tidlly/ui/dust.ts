// Dust: a deleted element disintegrates. Once the server has removed it, the
// element is redrawn on a canvas from its own boxes, images, icons and words,
// cut into small cells, and each cell drifts off as a speck, in a wave from
// the leading edge (the inline start, so right to left in Arabic). Then the
// space it held closes: the box marked `data-dust-slot` (the element itself,
// or the row around it) leaves the layout and its siblings glide into the gap
// on the soft spring (260/24). Hosts that already animate their removals (the
// board) leave the slot unmarked and close the gap themselves on reload.
//
// dustAway() never throws and never holds the delete up: it resolves once the
// space has closed (CLOSE_AT), so the caller reloads its list then. Under
// reduced motion the element fades out and the gap closes at once. One canvas
// per call and one requestAnimationFrame loop for every call on the page; the
// canvas goes away with its last speck.

type Targets = Element | Iterable<Element> | ArrayLike<Element> | null | undefined;

interface Speck {
  x: number;
  y: number;
  wait: number;
  life: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
}

interface Piece {
  ox: number;
  oy: number;
  w: number;
  h: number;
  cell: number;
  intact: CanvasRenderingContext2D;
  source: HTMLCanvasElement;
  specks: Speck[];
  cut: number;
}

interface Run {
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  dpr: number;
  w: number;
  h: number;
  pieces: Piece[];
  t0: number;
  end: number;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}

// how many specks one call may draw, and the smallest one
const BUDGET = 4800;
const BUDGET_TOUCH = 2400;
const PER_PIECE = 3000;
const MIN_CELL = 2.5;
// elements past this many crumble as a plain fade
const MAX_PIECES = 16;
// the wave across the element, and each speck's life (seconds)
const WAVE = 0.55;
const JITTER = 0.2;
// where the space closes, and when an element the list never removed comes back
const CLOSE_AT = 800;
const RESTORE_AFTER = 10000;
// specks fade this close to the canvas edge, so it never shows as a line
const EDGE = 28;
// room around the element for the drift (toward the trailing side, and up)
const DRIFT_ALONG = 170;
const DRIFT_BACK = 24;
const DRIFT_UP = 120;
const DRIFT_DOWN = 16;
// the soft spring (stiffness 260, damping 24) as a CSS linear() curve, sampled
// with Animate UI's toCssTiming (.claude/skills/animate-ui/scripts/css-timing.mjs)
const SOFT_MS = 550;
const SOFT =
  'linear(0, 0.0124, 0.0457, 0.0946, 0.1545, 0.2216, 0.2927, 0.3653, 0.4373, 0.5071, 0.5735, 0.6358, 0.6932, 0.7455, 0.7925, 0.8343, 0.871, 0.9028, 0.93, 0.953, 0.9721, 0.9878, 1.0003, 1.0101, 1.0176, 1.023, 1.0267, 1.0289, 1.03, 1.0301, 1.0295, 1.0283, 1.0267, 1.0248, 1.0227, 1.0206, 1.0184, 1.0162, 1.0141, 1.0122, 1.0104, 1.0087, 1.0072, 1.0058, 1.0046, 1.0035, 1.0026, 1.0018, 1.0012, 1.0007, 1.0002, 0.9999, 0.9996, 1, 1)';
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';

const runs = new Set<Run>();
const busy = new WeakSet<Element>();
let frame = 0;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── The picture ─────────────────────────────────────────────────────────────

const alphaOf = (color: string) => {
  if (!color || color === 'transparent') return 0;
  const slash = color.match(/\/\s*([\d.]+)(%?)\s*\)$/);
  if (slash) return parseFloat(slash[1]) / (slash[2] ? 100 : 1);
  const rgba = color.match(/^rgba\(([^)]+)\)$/);
  if (rgba) return parseFloat(rgba[1].split(',')[3] ?? '1');
  return 1;
};

const roundRect = (g: CanvasRenderingContext2D, b: Box) => {
  g.beginPath();
  if (g.roundRect) g.roundRect(b.x, b.y, b.w, b.h, Math.min(b.r, b.w / 2, b.h / 2));
  else g.rect(b.x, b.y, b.w, b.h);
};

const intersect = (a: Box | null, b: Box): Box | null => {
  if (!a) return b;
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const w = Math.min(a.x + a.w, b.x + b.w) - x;
  const h = Math.min(a.y + a.h, b.y + b.h) - y;
  return { x, y, w: Math.max(0, w), h: Math.max(0, h), r: w === b.w && h === b.h ? b.r : 0 };
};

// Redraws `root` into g (in root-relative CSS pixels): rings, backgrounds,
// borders, absolutely placed ::before / ::after strips, images, video frames,
// inline SVG icons (decoded ahead in `icons`) and every word where the browser
// laid it out. A close likeness, not a screenshot.
const paint = (
  g: CanvasRenderingContext2D,
  root: HTMLElement,
  icons: Map<Element, HTMLImageElement>
) => {
  const origin = root.getBoundingClientRect();
  const range = document.createRange();
  const local = (b: DOMRect, r = 0): Box => ({
    x: b.left - origin.left,
    y: b.top - origin.top,
    w: b.width,
    h: b.height,
    r,
  });
  const within = (clip: Box | null, alpha: number, draw: () => void) => {
    g.save();
    g.globalAlpha = alpha;
    if (clip) {
      roundRect(g, clip);
      g.clip();
    }
    try {
      draw();
    } catch {
      // a broken image or an unknown colour only leaves a gap in the picture
    }
    g.restore();
  };
  const surface = (cs: CSSStyleDeclaration, b: Box, clip: Box | null, alpha: number) => {
    // a ring drawn with box-shadow (0 0 0 1px): the card edge most surfaces use
    const ring = cs.boxShadow.match(/^(.+?\))\s+0px\s+0px\s+0px\s+([\d.]+)px(\s+inset)?/);
    if (ring && alphaOf(ring[1]) > 0) {
      const spread = parseFloat(ring[2]);
      const out = ring[3] ? -spread / 2 : spread / 2;
      within(clip, alpha, () => {
        roundRect(g, { x: b.x - out, y: b.y - out, w: b.w + out * 2, h: b.h + out * 2, r: b.r + out });
        g.strokeStyle = ring[1];
        g.lineWidth = spread;
        g.stroke();
      });
    }
    if (alphaOf(cs.backgroundColor) > 0) {
      within(clip, alpha, () => {
        roundRect(g, b);
        g.fillStyle = cs.backgroundColor;
        g.fill();
      });
    }
    const width = parseFloat(cs.borderTopWidth) || 0;
    if (width && cs.borderTopStyle !== 'none' && alphaOf(cs.borderTopColor) > 0) {
      within(clip, alpha, () => {
        roundRect(g, { x: b.x + width / 2, y: b.y + width / 2, w: b.w - width, h: b.h - width, r: Math.max(0, b.r - width / 2) });
        g.strokeStyle = cs.borderTopColor;
        g.lineWidth = width;
        g.stroke();
      });
    }
  };
  const pseudo = (el: Element, b: DOMRect, which: '::before' | '::after', clip: Box | null, alpha: number) => {
    const cs = getComputedStyle(el, which);
    if (cs.content === 'none' || cs.position !== 'absolute' || cs.display === 'none') return;
    const x = parseFloat(cs.left);
    const y = parseFloat(cs.top);
    const w = parseFloat(cs.width);
    const h = parseFloat(cs.height);
    if (![x, y, w, h].every(isFinite) || !w || !h) return;
    const box = { x: b.left - origin.left + x, y: b.top - origin.top + y, w, h, r: parseFloat(cs.borderTopLeftRadius) || 0 };
    surface(cs, box, clip, alpha * (parseFloat(cs.opacity) || 0));
  };
  const media = (el: Element, b: Box, clip: Box | null, alpha: number, fit: string) => {
    let image: CanvasImageSource | null = null;
    let iw = 0;
    let ih = 0;
    const poster = icons.get(el);
    if (el instanceof HTMLImageElement && el.complete && el.naturalWidth) {
      image = el;
      iw = el.naturalWidth;
      ih = el.naturalHeight;
    } else if (el instanceof HTMLVideoElement && el.readyState >= 2 && el.videoWidth) {
      image = el;
      iw = el.videoWidth;
      ih = el.videoHeight;
    } else if (el instanceof HTMLVideoElement && poster?.complete && poster.naturalWidth) {
      image = poster;
      iw = poster.naturalWidth;
      ih = poster.naturalHeight;
    } else if (el instanceof HTMLCanvasElement && el.width) {
      image = el;
      iw = el.width;
      ih = el.height;
    }
    if (!image) return;
    const source = image;
    within(intersect(clip, b), alpha, () => {
      if (fit === 'cover' || fit === 'contain') {
        const scale = (fit === 'cover' ? Math.max : Math.min)(b.w / iw, b.h / ih);
        const w = iw * scale;
        const h = ih * scale;
        g.drawImage(source, b.x + (b.w - w) / 2, b.y + (b.h - h) / 2, w, h);
      } else {
        g.drawImage(source, b.x, b.y, b.w, b.h);
      }
    });
  };
  const words = (node: Text, cs: CSSStyleDeclaration, clip: Box | null, alpha: number) => {
    const upper = cs.textTransform === 'uppercase';
    within(clip, alpha, () => {
      g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      g.fillStyle = cs.color;
      g.textBaseline = 'middle';
      for (const m of node.data.matchAll(/\S+/g)) {
        range.setStart(node, m.index || 0);
        range.setEnd(node, (m.index || 0) + m[0].length);
        const b = range.getBoundingClientRect();
        if (!b.width) continue;
        g.fillText(upper ? m[0].toUpperCase() : m[0], b.left - origin.left, b.top - origin.top + b.height / 2 + 1);
      }
    });
  };
  const walk = (el: Element, clip: Box | null, parentAlpha: number) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none') return;
    const alpha = parentAlpha * (parseFloat(cs.opacity) || 0);
    if (alpha < 0.02) return;
    const shown = cs.visibility === 'visible';
    const rect = el.getBoundingClientRect();
    const b = local(rect, parseFloat(cs.borderTopLeftRadius) || 0);
    if (shown && b.w && b.h) {
      surface(cs, b, clip, alpha);
      pseudo(el, rect, '::before', clip, alpha);
      if (el instanceof HTMLImageElement || el instanceof HTMLVideoElement || el instanceof HTMLCanvasElement) {
        media(el, b, clip, alpha, cs.objectFit);
        return;
      }
      if (el instanceof SVGSVGElement) {
        const icon = icons.get(el);
        if (icon?.complete && icon.naturalWidth) within(clip, alpha, () => g.drawImage(icon, b.x, b.y, b.w, b.h));
        return;
      }
    }
    const inner =
      cs.overflowX !== 'visible' || cs.overflowY !== 'visible' ? intersect(clip, b) : clip;
    el.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        if (shown) words(child as Text, cs, inner, alpha);
      } else if (child instanceof Element) {
        walk(child, inner, alpha);
      }
    });
    if (shown && b.w && b.h) pseudo(el, rect, '::after', clip, alpha);
  };
  walk(root, null, 1);
};

// inline SVG icons go through an <img> so they can be drawn, and a video with
// no frame loaded yet shows its poster: start decoding them right away, keyed
// by their node
const loadIcons = (els: HTMLElement[]) => {
  const icons = new Map<Element, HTMLImageElement>();
  const loading: Promise<unknown>[] = [];
  const load = (node: Element, src: string) => {
    const img = new Image();
    img.src = src;
    icons.set(node, img);
    loading.push(img.decode().catch(() => undefined));
  };
  els.forEach((el) =>
    el.querySelectorAll('video').forEach((video) => {
      if (video.readyState < 2 && video.poster) load(video, video.poster);
    })
  );
  els.forEach((el) =>
    el.querySelectorAll('svg').forEach((svg) => {
      const b = svg.getBoundingClientRect();
      if (!b.width || !b.height) return;
      const clone = svg.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', String(b.width));
      clone.setAttribute('height', String(b.height));
      clone.style.color = getComputedStyle(svg).color;
      load(
        svg,
        `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
          new XMLSerializer().serializeToString(clone)
        )}`
      );
    })
  );
  // a slow icon never holds the dust up: it's just left out
  return Promise.race([Promise.all(loading), wait(120)]).then(() => icons);
};

// ── Where the dust may go ───────────────────────────────────────────────────

// the list's scroll viewport (the nearest auto / scroll ancestor), so the dust
// stays inside it, never over the toolbar above
const viewport = (el: HTMLElement): Box => {
  let box: Box = { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight, r: 0 };
  for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
    const cs = getComputedStyle(node);
    if (/(auto|scroll)/.test(cs.overflowX + cs.overflowY)) {
      const b = node.getBoundingClientRect();
      box = intersect(box, { x: b.left, y: b.top, w: b.width, h: b.height, r: 0 })!;
      break;
    }
  }
  return box;
};

// above whatever layer the element sits in (a page, a modal), under the rest
const layerOf = (el: HTMLElement) => {
  let z = 0;
  for (let node: HTMLElement | null = el; node && node !== document.body; node = node.parentElement) {
    const value = parseInt(getComputedStyle(node).zIndex, 10);
    if (!isNaN(value)) z = value;
  }
  return z + 1;
};

// ── Hiding, closing the gap, coming back ────────────────────────────────────

interface Hidden {
  el: HTMLElement;
  visibility: string;
  inert: boolean;
  slot: HTMLElement | null;
  display: string;
}

const hide = (el: HTMLElement): Hidden => {
  const hidden = {
    el,
    visibility: el.style.visibility,
    inert: el.inert,
    slot: el.closest<HTMLElement>('[data-dust-slot]'),
    display: '',
  };
  hidden.display = hidden.slot?.style.display || '';
  el.style.visibility = 'hidden';
  el.inert = true;
  return hidden;
};

const restore = (list: Hidden[]) =>
  list.forEach((h) => {
    busy.delete(h.el);
    if (!h.el.isConnected) return;
    h.el.style.visibility = h.visibility;
    h.el.inert = h.inert;
    if (h.slot) h.slot.style.display = h.display;
  });

// The slots leave the layout together; every sibling that moved glides from
// where it was (FLIP), on the soft spring unless motion is reduced
const close = (list: Hidden[], glide: boolean) => {
  const slots = Array.from(new Set(list.map((h) => h.slot))).filter(
    (slot): slot is HTMLElement => !!slot && slot.isConnected
  );
  const parents = new Set(slots.map((slot) => slot.parentElement));
  const moves: [HTMLElement, DOMRect][] = [];
  parents.forEach((parent) =>
    Array.from(parent?.children || []).forEach((child) => {
      if (child instanceof HTMLElement && !slots.includes(child)) {
        moves.push([child, child.getBoundingClientRect()]);
      }
    })
  );
  slots.forEach((slot) => (slot.style.display = 'none'));
  if (!glide) return;
  const prop = 'translate' in document.body.style ? 'translate' : 'transform';
  moves.forEach(([el, before]) => {
    const after = el.getBoundingClientRect();
    const dx = before.left - after.left;
    const dy = before.top - after.top;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
    const from = prop === 'translate' ? `${dx}px ${dy}px` : `translate(${dx}px, ${dy}px)`;
    const frames = [{ [prop]: from }, { [prop]: prop === 'translate' ? '0px 0px' : 'none' }];
    try {
      el.animate(frames, { duration: SOFT_MS, easing: SOFT });
    } catch {
      // a browser without linear() easing glides on an ease-out instead
      el.animate(frames, { duration: SOFT_MS, easing: EASE_OUT });
    }
  });
};

// ── The specks ──────────────────────────────────────────────────────────────

const draw = (run: Run, now: number) => {
  const t = (now - run.t0) / 1000;
  const { g, dpr } = run;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, run.w, run.h);
  run.pieces.forEach((p) => {
    // a cell is cut out of the picture the moment its speck leaves
    while (p.cut < p.specks.length && p.specks[p.cut].wait <= t) {
      const s = p.specks[p.cut++];
      p.intact.clearRect(s.x - 0.5, s.y - 0.5, p.cell + 1, p.cell + 1);
    }
    g.globalAlpha = 1;
    g.drawImage(p.intact.canvas, p.ox, p.oy, p.w, p.h);
    const sc = p.cell * dpr;
    for (let i = 0; i < p.cut; i++) {
      const s = p.specks[i];
      const age = t - s.wait;
      if (age > s.life) continue;
      const k = age / s.life;
      const size = p.cell * (1 - 0.55 * k);
      const x = p.ox + s.x + s.vx * age + 0.5 * s.ax * age * age;
      const y = p.oy + s.y + s.vy * age + 0.5 * s.ay * age * age;
      const edge = clamp(Math.min(x, run.w - x, y, run.h - y) / EDGE, 0, 1);
      g.globalAlpha = (1 - k * Math.sqrt(k)) * edge;
      g.drawImage(p.source, s.x * dpr, s.y * dpr, sc, sc, x, y, size, size);
    }
  });
};

const tick = (now: number) => {
  runs.forEach((run) => {
    try {
      if ((now - run.t0) / 1000 > run.end) throw new Error('done');
      draw(run, now);
    } catch {
      // its last speck is gone (or it can't be drawn): the canvas goes
      run.canvas.remove();
      runs.delete(run);
    }
  });
  frame = runs.size ? requestAnimationFrame(tick) : 0;
};

// One element's picture, cut into specks. `budget` is its share of the call's
const crumble = (
  el: HTMLElement,
  area: Box,
  dpr: number,
  budget: number,
  icons: Map<Element, HTMLImageElement>
): Piece | null => {
  const r = el.getBoundingClientRect();
  const picture = document.createElement('canvas');
  picture.width = Math.ceil(r.width * dpr);
  picture.height = Math.ceil(r.height * dpr);
  const intact = picture.getContext('2d');
  if (!intact) return null;
  intact.scale(dpr, dpr);
  paint(intact, el, icons);
  // the specks lean a quarter toward the muted text colour, so pale ones still
  // read on a pale page
  const source = document.createElement('canvas');
  source.width = picture.width;
  source.height = picture.height;
  const sg = source.getContext('2d');
  if (!sg) return null;
  sg.drawImage(picture, 0, 0);
  sg.globalCompositeOperation = 'source-atop';
  sg.globalAlpha = 0.25;
  const cs = getComputedStyle(el);
  sg.fillStyle = cs.getPropertyValue('--tdw-muted-foreground').trim() || cs.color;
  sg.fillRect(0, 0, source.width, source.height);

  const rtl = cs.direction === 'rtl';
  const dir = rtl ? -1 : 1;
  const cell = Math.max(MIN_CELL, Math.sqrt((r.width * r.height) / budget));
  const specks: Speck[] = [];
  for (let y = 0; y < r.height; y += cell) {
    for (let x = 0; x < r.width; x += cell) {
      const along = rtl ? 1 - x / r.width : x / r.width;
      specks.push({
        x,
        y,
        wait: along * WAVE + Math.random() * JITTER,
        life: 0.8 + Math.random() * 0.7,
        vx: dir * (30 + Math.random() * 90),
        vy: -(20 + Math.random() * 70),
        ax: dir * 40,
        ay: -24,
      });
    }
  }
  specks.sort((a, b) => a.wait - b.wait);
  return {
    ox: r.left - area.x,
    oy: r.top - area.y,
    w: r.width,
    h: r.height,
    cell,
    intact,
    source,
    specks,
    cut: 0,
  };
};

// ── dustAway ────────────────────────────────────────────────────────────────

const collect = (targets: Targets): HTMLElement[] => {
  if (!targets) return [];
  const list = targets instanceof Element ? [targets] : Array.from(targets as ArrayLike<Element>);
  return list.filter(
    (el): el is HTMLElement => el instanceof HTMLElement && el.isConnected && !busy.has(el)
  );
};

const settle = (hidden: Hidden[], glide: boolean) =>
  new Promise<void>((resolve) =>
    setTimeout(() => {
      try {
        close(hidden, glide);
      } catch {
        // the gap closes when the list reloads instead
      }
      // an element the reload didn't remove (the delete didn't go through
      // after all) shows again rather than staying invisible
      setTimeout(() => restore(hidden), RESTORE_AFTER);
      resolve();
    }, glide ? CLOSE_AT : 0)
  );

// Reduced motion: the element fades out, and the gap closes without moving
const fadeAway = (els: HTMLElement[]) => {
  const fades = els.map((el) =>
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: EASE_OUT, fill: 'forwards' })
  );
  return new Promise<void>((resolve) =>
    setTimeout(() => {
      const hidden = els.map(hide);
      fades.forEach((fade) => fade.cancel());
      settle(hidden, false).then(resolve);
    }, 200)
  );
};

export const dustAway = (targets: Targets): Promise<void> => {
  try {
    const els = collect(targets);
    if (!els.length) return Promise.resolve();
    els.forEach((el) => busy.add(el));
    if (reduced()) return fadeAway(els).catch(() => undefined);
    const inView = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      const v = viewport(el);
      return r.width > 0 && r.height > 0 && r.bottom > v.y && r.top < v.y + v.h && r.right > v.x && r.left < v.x + v.w;
    };
    const shown = els.filter(inView).slice(0, MAX_PIECES);
    return loadIcons(shown)
      .then((icons) => start(els, shown, icons))
      .catch(() => {
        // whatever went wrong, the delete itself stands: let the list reload
        els.forEach((el) => busy.delete(el));
      });
  } catch {
    return Promise.resolve();
  }
};

const start = (els: HTMLElement[], shown: HTMLElement[], icons: Map<Element, HTMLImageElement>) => {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const total = window.matchMedia('(pointer: coarse)').matches ? BUDGET_TOUCH : BUDGET;
  const budget = Math.min(PER_PIECE, total / Math.max(1, shown.length));
  // the canvas covers every element and the room its dust drifts into,
  // inside the list's own viewport
  const box = shown.reduce<Box | null>((union, el) => {
    const r = el.getBoundingClientRect();
    const rtl = getComputedStyle(el).direction === 'rtl';
    const room = intersect(viewport(el), {
      x: r.left - (rtl ? DRIFT_ALONG : DRIFT_BACK),
      y: r.top - DRIFT_UP,
      w: r.width + DRIFT_ALONG + DRIFT_BACK,
      h: r.height + DRIFT_UP + DRIFT_DOWN,
      r: 0,
    }) as Box;
    if (!union) return room;
    const x = Math.min(union.x, room.x);
    const y = Math.min(union.y, room.y);
    return {
      x,
      y,
      w: Math.max(union.x + union.w, room.x + room.w) - x,
      h: Math.max(union.y + union.h, room.y + room.h) - y,
      r: 0,
    };
  }, null);
  const pieces = box
    ? shown
        .map((el) => crumble(el, box, dpr, budget, icons))
        .filter((piece): piece is Piece => !!piece)
    : [];
  // the picture takes the element's place in the same frame
  const hidden = shown.map(hide);
  // the rest (past the cap, or out of view) fade out before the gap closes
  els
    .filter((el) => !shown.includes(el))
    .forEach((el) => {
      const fade = el.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 200,
        easing: EASE_OUT,
        fill: 'forwards',
      });
      setTimeout(() => {
        hidden.push(hide(el));
        fade.cancel();
      }, 200);
    });
  if (box && pieces.length) {
    // if the canvas can't be drawn, the elements just go without dust
    try {
      play(box, pieces, dpr, Math.max(...shown.map(layerOf)));
    } catch {
      // the gap still closes below
    }
  }
  return settle(hidden, true);
};

const play = (box: Box, pieces: Piece[], dpr: number, z: number) => {
  const canvas = document.createElement('canvas');
  canvas.className = 'tdw-dust';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = Math.ceil(box.w * dpr);
  canvas.height = Math.ceil(box.h * dpr);
  Object.assign(canvas.style, {
    left: `${box.x}px`,
    top: `${box.y}px`,
    width: `${box.w}px`,
    height: `${box.h}px`,
    zIndex: String(z),
  });
  const g = canvas.getContext('2d');
  if (!g) return;
  document.body.appendChild(canvas);
  const run: Run = {
    canvas,
    g,
    dpr,
    w: box.w,
    h: box.h,
    pieces,
    t0: performance.now(),
    end: Math.max(...pieces.flatMap((p) => p.specks.map((s) => s.wait + s.life))),
  };
  runs.add(run);
  if (!frame) frame = requestAnimationFrame(tick);
  // the picture takes the element's place in this same frame (a run that
  // can't be drawn is dropped by the next tick)
  draw(run, run.t0);
};
