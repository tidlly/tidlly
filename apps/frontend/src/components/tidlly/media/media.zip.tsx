'use client';

import React, {
  CSSProperties,
  FC,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import clsx from 'clsx';
import { Zip, ZipPassThrough } from 'fflate';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { Icon, IconButton } from '@gitroom/frontend/components/tidlly/ui';
import {
  downloadEach,
  formatBytes,
  LibraryMedia,
  MediaKind,
  mediaKind,
  mediaName,
} from '@gitroom/frontend/components/tidlly/media/media.hooks';

// Several files downloaded from the selection bar arrive as one media.zip,
// built in the browser with fflate. Each file's bytes are fetched from where
// the library shows it (same origin for local storage; R2 needs CORS for the
// app's origin) and stored as they are, not deflated: media is already
// compressed. Files the browser can't fetch, or past the 300 MB cap, download
// one by one like before, with a toast saying so.
//
// While it zips, a small panel at the top of the files plays the squash zip:
// up to three files stand for the selection, each squashes and hops into the
// zip as its share of the bytes arrives, the zip bulges as they land, and the
// zipper closes once the zip is really built. Then it's saved and the panel
// says "media.zip · size" and Downloaded. Cancel, or leaving the library,
// stops the fetches: nothing is saved and no toast follows.

const ZIP_NAME = 'media.zip';
const ZIP_CAP = 300 * 1024 * 1024;
const MAX_ICONS = 3;
// the animation's beats (ms): the first file takes off once the panel is in,
// the next ones one beat apart; a file lands LAND after it takes off (its
// squash, then its flight on the soft spring); the zipper closes ZIPPER_WAIT
// after the last landing and takes ZIPPER_MS; the panel stays up DISMISS
// after Downloaded
const FIRST = 180;
const STAGGER = 280;
const LAND = 420;
const ZIPPER_WAIT = 300;
const ZIPPER_MS = 450;
const DISMISS = 2600;

export interface ZipIcon {
  kind: MediaKind;
  ext: string;
}

export interface ZipRun {
  id: number;
  count: number;
  icons: ZipIcon[];
  // files in the zip so far: the flights follow it
  zipped: number;
  status: 'zipping' | 'built' | 'saved';
  size: number;
}

interface ZipJob {
  id: number;
  abort: AbortController;
  blob?: Blob;
}

let runs = 0;

const extOf = (path: string) => {
  const file = (path || '').split(/[?#]/)[0].split('/').pop() || '';
  return file.includes('.') ? file.split('.').pop()!.toLowerCase() : '';
};

// A file's name inside the zip: its own, with its extension, without slashes
// (they'd make folders), numbered when another file already took it
const zipName = (media: LibraryMedia, taken: Set<string>) => {
  const own = mediaName(media).replace(/[\\/]+/g, '_').trim() || 'file';
  const ext = extOf(media.path);
  const name = ext && !/\.[a-z0-9]{1,5}$/i.test(own) ? `${own}.${ext}` : own;
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const tail = dot > 0 ? name.slice(dot) : '';
  let unique = name;
  for (let n = 2; taken.has(unique.toLowerCase()); n++) {
    unique = `${base} (${n})${tail}`;
  }
  taken.add(unique.toLowerCase());
  return unique;
};

const save = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // a large zip may take a moment to hand over to the download
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};

export const useMediaZip = () => {
  const t = useT();
  const toaster = useToaster();
  const [run, setRun] = useState<ZipRun | null>(null);
  const job = useRef<ZipJob | null>(null);
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  const update = useCallback(
    (id: number, change: Partial<ZipRun>) =>
      setRun((prev) => (prev && prev.id === id ? { ...prev, ...change } : prev)),
    []
  );

  // cancel while zipping, or close once it's downloaded
  const close = useCallback(() => {
    job.current?.abort.abort();
    job.current = null;
    clearTimeout(dismissTimer.current);
    setRun(null);
  }, []);

  // leaving the library stops a zip on its way
  useEffect(
    () => () => {
      job.current?.abort.abort();
      job.current = null;
      clearTimeout(dismissTimer.current);
    },
    []
  );

  const start = useCallback(
    async (items: LibraryMedia[]) => {
      if (job.current) return;
      const known = items.reduce((sum, m) => sum + (m.fileSize || 0), 0);
      if (known > ZIP_CAP) {
        toaster.show(
          t(
            'tdw_media_zip_too_big',
            'These files are over {{size}}, so they download one by one',
            { size: formatBytes(ZIP_CAP) }
          ),
          'warning'
        );
        await downloadEach(items);
        return;
      }

      clearTimeout(dismissTimer.current);
      const current: ZipJob = { id: ++runs, abort: new AbortController() };
      job.current = current;
      const live = () => job.current === current && !current.abort.signal.aborted;
      setRun({
        id: current.id,
        count: items.length,
        icons: items
          .slice(0, MAX_ICONS)
          .map((m) => ({ kind: mediaKind(m.path), ext: extOf(m.path) })),
        zipped: 0,
        status: 'zipping',
        size: 0,
      });

      const parts: Uint8Array[] = [];
      const zip = new Zip((err, chunk) => {
        if (!err) parts.push(chunk);
      });
      const taken = new Set<string>();
      // files that didn't make it into the zip: they download on their own
      const rest: LibraryMedia[] = [];
      let bytes = 0;
      let zipped = 0;
      for (const item of items) {
        let data: Uint8Array | null = null;
        try {
          // no-store: the grid loaded these without CORS, and a cached copy
          // may lack the header that lets the bytes be read
          const res = await window.fetch(item.path, {
            signal: current.abort.signal,
            cache: 'no-store',
          });
          if (!res.ok) throw new Error(String(res.status));
          // a file that would take the zip past the cap is left out (before
          // its body is read, when the server says how big it is)
          const length = Number(res.headers.get('content-length')) || 0;
          if (bytes + length > ZIP_CAP) {
            res.body?.cancel().catch(() => undefined);
          } else {
            data = new Uint8Array(await res.arrayBuffer());
            if (bytes + data.length > ZIP_CAP) data = null;
          }
        } catch {
          data = null;
        }
        if (!live()) return;
        if (data) {
          const file = new ZipPassThrough(zipName(item, taken));
          const at = new Date(item.createdAt);
          // the zip format only holds dates from 1980 to 2099
          if (at.getFullYear() >= 1980 && at.getFullYear() <= 2099) {
            file.mtime = at;
          }
          zip.add(file);
          file.push(data, true);
          bytes += data.length;
          zipped++;
          update(current.id, { zipped });
        } else {
          rest.push(item);
        }
      }
      zip.end();

      if (!zipped) {
        job.current = null;
        setRun(null);
        toaster.show(
          t(
            'tdw_media_zip_failed',
            'These files can’t be zipped here, so they download one by one'
          ),
          'warning'
        );
        await downloadEach(items);
        return;
      }
      current.blob = new Blob(parts as BlobPart[], { type: 'application/zip' });
      update(current.id, { status: 'built', size: current.blob.size });
      // the ones left out start now, while the zipper closes
      if (rest.length) {
        toaster.show(
          t(
            'tdw_media_zip_partial',
            '{{count}} files couldn’t go in the zip, so they download on their own',
            { count: rest.length }
          ),
          'warning'
        );
        await downloadEach(rest);
      }
    },
    [t, toaster, update]
  );

  // the panel calls this once the zipper has closed
  const deliver = useCallback(() => {
    const current = job.current;
    if (!current?.blob || current.abort.signal.aborted) return;
    job.current = null;
    save(current.blob, ZIP_NAME);
    update(current.id, { status: 'saved' });
    dismissTimer.current = setTimeout(
      () => setRun((prev) => (prev && prev.id === current.id ? null : prev)),
      DISMISS
    );
  }, [update]);

  return { run, start, deliver, close };
};

// ── The panel ───────────────────────────────────────────────────────────────

const FileFace: FC<{ icon: ZipIcon }> = ({ icon }) =>
  icon.kind === 'video' ? (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9.5 7.5v9l7-4.5z" />
    </svg>
  ) : icon.kind === 'file' ? (
    <bdi>{icon.ext.slice(0, 4).toUpperCase()}</bdi>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="8.5" cy="9" r="1.8" />
      <path d="m3.5 18 5-5 3.5 3.5 3-3 5.5 5" />
    </svg>
  );

const ZipPanel: FC<{
  run: ZipRun;
  onDeliver: () => void;
  onClose: () => void;
}> = ({ run, onDeliver, onClose }) => {
  const t = useT();
  const track = `tdw-zip-track-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const zipRef = useRef<SVGSVGElement>(null);
  const files = useRef<(HTMLSpanElement | null)[]>([]);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const born = useRef(0);
  const last = useRef(0);
  const deliverRef = useRef(onDeliver);
  const [paths, setPaths] = useState<{ dx: number; dy: number }[]>([]);
  const [launched, setLaunched] = useState(0);
  const [landed, setLanded] = useState(0);
  const [closed, setClosed] = useState(false);
  const icons = run.icons.length;
  // icon i stands for its share of the selection: it flies once that share
  // is in the zip (all of them once it's built, some files may have failed)
  const ready =
    run.status === 'zipping'
      ? run.icons.filter(
          (_, i) => run.zipped >= Math.ceil(((i + 1) * run.count) / icons)
        ).length
      : icons;

  const later = useCallback((ms: number, fn: () => void) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  }, []);

  useEffect(() => {
    born.current = performance.now();
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    deliverRef.current = onDeliver;
  }, [onDeliver]);

  // the next file takes off one beat after the previous, once its share is in;
  // its path is measured then, so any layout and either direction works
  useEffect(() => {
    if (launched >= ready || launched >= icons) return;
    const i = launched;
    const at = Math.max(last.current + STAGGER, born.current + FIRST);
    const id = setTimeout(() => {
      const file = files.current[i]?.getBoundingClientRect();
      const zip = zipRef.current?.getBoundingClientRect();
      if (file && zip) {
        setPaths((prev) => {
          const next = [...prev];
          next[i] = {
            dx: zip.left + zip.width / 2 - (file.left + file.width / 2),
            dy: zip.top + zip.height * 0.22 - (file.top + file.height / 2),
          };
          return next;
        });
      }
      last.current = performance.now();
      setLaunched(i + 1);
      later(LAND, () => setLanded((n) => Math.max(n, i + 1)));
    }, Math.max(0, at - performance.now()));
    return () => clearTimeout(id);
  }, [launched, ready, icons, later]);

  // every file is in and the zip is really built: the zipper closes, then
  // the zip is saved
  useEffect(() => {
    if (closed || landed < icons || run.status !== 'built') return;
    later(ZIPPER_WAIT, () => {
      setClosed(true);
      later(ZIPPER_MS, () => deliverRef.current());
    });
  }, [closed, landed, icons, run.status, later]);

  const saved = run.status === 'saved';
  const caption = saved
    ? t('tdw_media_zip_caption', '{{name}} · {{size}}', {
        name: ZIP_NAME,
        size: formatBytes(run.size),
      })
    : t('tdw_media_zip_zipping', 'Zipping {{count}} files…', {
        count: run.count,
      });

  return (
    <section
      className={clsx('tdw-media-zip', closed && 'is-closed')}
      aria-label={t('tdw_media_zip_label', 'Zip download')}
    >
      <div className="tdw-media-zip-stage" aria-hidden="true">
        <span className="tdw-media-zip-files">
          {run.icons.map((icon, i) => (
            <span
              key={i}
              ref={(el) => {
                files.current[i] = el;
              }}
              className={clsx(
                'tdw-media-zip-file',
                i < launched && 'is-flying',
                i < landed && 'is-landed'
              )}
              style={
                {
                  '--dx': `${paths[i]?.dx || 0}px`,
                  '--dy': `${paths[i]?.dy || 0}px`,
                  '--tilt': `${(i - (icons - 1) / 2) * 8}deg`,
                } as CSSProperties
              }
            >
              <span className={clsx('tdw-media-zip-face', `is-${icon.kind}`)}>
                <FileFace icon={icon} />
              </span>
            </span>
          ))}
        </span>
        {/* remounted on each landing, so the bulge plays again */}
        <span
          key={landed}
          className={clsx('tdw-media-zip-icon', landed > 0 && 'is-bulging')}
        >
          <svg ref={zipRef} viewBox="0 0 72 88">
            <rect x="6" y="10" width="60" height="72" rx="10" fill="var(--zip)" />
            <rect
              x="6.75"
              y="10.75"
              width="58.5"
              height="70.5"
              rx="9.25"
              fill="none"
              stroke="var(--zip-edge)"
              strokeWidth="1.5"
            />
            <clipPath id={track}>
              <rect x="0" y="0" width="72" height="66" />
            </clipPath>
            <path
              className="tdw-media-zip-mouth"
              d="M25 12H47L36 56Z"
              fill="var(--zip-mouth)"
            />
            {/* the teeth ride up with the slider, cut off at the zip's foot */}
            <g clipPath={`url(#${track})`}>
              <g className="tdw-media-zip-zipper">
                <path
                  d="M36 16V66"
                  fill="none"
                  stroke="var(--zip-teeth)"
                  strokeWidth="5"
                  strokeDasharray="2 2.5"
                />
              </g>
            </g>
            <g className="tdw-media-zip-zipper">
              <g transform="translate(0 16)">
                <rect
                  x="31"
                  y="-5"
                  width="10"
                  height="11"
                  rx="2.5"
                  fill="var(--zip-pull)"
                  stroke="var(--zip-pull-edge)"
                />
                <rect
                  x="33.5"
                  y="5"
                  width="5"
                  height="9"
                  rx="2.5"
                  fill="none"
                  stroke="var(--zip-pull)"
                  strokeWidth="1.6"
                />
              </g>
            </g>
            <text
              x="36"
              y="77"
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              letterSpacing=".08em"
              fill="var(--zip-label)"
            >
              ZIP
            </text>
          </svg>
        </span>
      </div>
      <div className="tdw-media-zip-foot">
        <span className="pz-sr" role="status">
          {saved
            ? `${caption}. ${t('tdw_media_zip_downloaded', 'Downloaded')}`
            : caption}
        </span>
        <span key={saved ? 'saved' : 'zipping'} className="tdw-media-zip-caption" aria-hidden="true">
          <bdi>{caption}</bdi>
        </span>
        {saved && (
          <span className="tdw-media-zip-done" aria-hidden="true">
            <Icon name="check" size={13} />
            {t('tdw_media_zip_downloaded', 'Downloaded')}
          </span>
        )}
      </div>
      <IconButton
        icon="x"
        size="sm"
        className="tdw-media-zip-close"
        label={
          saved
            ? t('tdw_media_close', 'Close')
            : t('tdw_media_zip_cancel', 'Cancel download')
        }
        onClick={onClose}
      />
    </section>
  );
};

export const ZipDock: FC<{
  run: ZipRun | null;
  onDeliver: () => void;
  onClose: () => void;
}> = ({ run, onDeliver, onClose }) =>
  run ? (
    <ZipPanel key={run.id} run={run} onDeliver={onDeliver} onClose={onClose} />
  ) : null;
