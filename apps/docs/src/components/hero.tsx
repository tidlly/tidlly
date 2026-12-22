'use client';

import Link from 'next/link';
import { useRef, useState, type KeyboardEvent } from 'react';
import { Bot, CalendarDays, Check, Code, KeyRound, Plug } from 'lucide-react';
import { Logo } from '@/components/logo';

const TABS = [
  { id: 'agent', label: 'Ask your agent', icon: Bot },
  { id: 'api', label: 'Call the API', icon: Code },
] as const;

const BODY = `{
  "type": "draft",
  "date": "2027-01-15T09:00:00Z",
  "shortLink": false,
  "tags": [],
  "posts": [
    {
      "integration": { "id": "linkedin_id" },
      "value": [{ "content": "<p>…</p>", "image": [] }]
    },
    {
      "integration": { "id": "threads_id" },
      "value": [{ "content": "<p>…</p>", "image": [] }]
    }
  ]
}`;

// Keys in gold, values in cream, punctuation muted
const highlight = (json: string) =>
  json.split(/("[^"]*")/).map((part, i, all) =>
    part.startsWith('"') ? (
      <span key={i} className={all[i + 1]?.startsWith(':') ? 'text-[#e3c48d]' : 'text-[#faf4e8]'}>
        {part}
      </span>
    ) : (
      part
    )
  );

function Agent() {
  return (
    <div className="flex h-full flex-col justify-center gap-4">
      <p className="ms-auto max-w-[88%] rounded-2xl rounded-ee-md bg-[#f2e3c6] px-4 py-3 text-sm leading-relaxed text-[#082527]">
        Write a post about our spring menu for LinkedIn and Threads. Save it as a draft for Friday at 9.
      </p>
      <ul className="flex flex-col gap-2 text-xs text-[#a7bbbc]">
        {['Found your LinkedIn and Threads channels', 'Checked the rules and text limit of each one', 'Saved 2 drafts in your calendar'].map((step) => (
          <li key={step} className="flex items-center gap-2">
            <Check aria-hidden className="size-3.5 shrink-0 text-[#e3c48d]" /> {step}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Api() {
  return (
    <div dir="ltr" className="flex h-full flex-col gap-3 font-mono text-xs">
      <p className="flex items-center gap-2 text-[#a7bbbc]">
        <span className="rounded-md bg-[#f2e3c6] px-1.5 py-0.5 font-semibold text-[#082527]">POST</span> /api/public/v1/posts
      </p>
      <pre tabIndex={0} className="min-h-0 flex-1 overflow-auto leading-[1.55] text-[#7f9a9b]">
        <code>{highlight(BODY)}</code>
      </pre>
    </div>
  );
}

function Draft({ logo, name, text }: { logo: string; name: string; text: string }) {
  return (
    <div className="rounded-xl bg-white p-3.5 text-[#082527]">
      <p className="flex items-center gap-2 text-xs font-semibold">
        <Logo src={`networks/${logo}.png`} size={18} /> {name}
        <span className="ms-auto rounded-full bg-[#f2eadb] px-2 py-0.5 text-[11px] font-medium text-[#4d6567]">Draft</span>
      </p>
      <p className="mt-2.5 text-[13px] leading-snug">{text}</p>
      <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#4d6567]">
        <CalendarDays aria-hidden className="size-3" /> Fri 15 Jan, 9:00
      </p>
    </div>
  );
}

export function Hero() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('agent');
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const next = tab === 'agent' ? 1 : 0;
    setTab(TABS[next].id);
    buttons.current[next]?.focus();
  };

  return (
    <div className="not-prose relative overflow-hidden rounded-3xl bg-[#0e3b3f] px-5 py-10 text-[#faf4e8] sm:px-10 sm:py-14 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] xl:items-center xl:gap-12">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_100%_0%,rgb(227_196_141/0.22),transparent_70%)]" />
      <div className="relative">
        <h1 className="max-w-lg font-display text-[2.6rem] leading-[1.05] font-medium tracking-tight text-balance text-[#f2e3c6] sm:text-6xl">Give your AI agent a social calendar</h1>
        <p className="mt-5 max-w-md text-base leading-relaxed text-[#c9d6d5]">Connect Claude, ChatGPT or your own code to Tidlly, and let it draft and schedule posts for every channel you run.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/mcp/clients" className="inline-flex items-center gap-2 rounded-full bg-[#f2e3c6] px-5 py-3 text-sm font-semibold text-[#082527] transition-colors hover:bg-white">
            <Plug aria-hidden className="size-4" /> Connect your agent
          </Link>
          <Link href="/quickstart" className="inline-flex items-center gap-2 rounded-full border border-[#f2e3c6]/35 px-5 py-3 text-sm font-semibold text-[#f2e3c6] transition-colors hover:bg-[#f2e3c6]/10">
            <KeyRound aria-hidden className="size-4" /> Start with the API
          </Link>
        </div>
      </div>

      <div className="relative mt-10 xl:mt-0">
        <div className="rounded-2xl border border-white/10 bg-[#061a1c] p-2 shadow-2xl">
          <div role="tablist" aria-label="Two ways to save the same drafts" onKeyDown={onKeyDown} className="grid grid-cols-2 gap-1 rounded-xl bg-white/5 p-1">
            {TABS.map(({ id, label, icon: TabIcon }, i) => (
              <button
                key={id}
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`hero-tab-${id}`}
                aria-selected={tab === id}
                aria-controls="hero-panel"
                tabIndex={tab === id ? 0 : -1}
                onClick={() => setTab(id)}
                className={`flex items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs font-medium transition-colors ${tab === id ? 'bg-[#17393c] text-[#f2e3c6]' : 'text-[#a7bbbc] hover:text-[#faf4e8]'}`}
              >
                <TabIcon aria-hidden className="size-3.5" /> {label}
              </button>
            ))}
          </div>
          <div id="hero-panel" role="tabpanel" aria-labelledby={`hero-tab-${tab}`} className="h-60 p-4">
            {tab === 'agent' ? <Agent /> : <Api />}
          </div>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Draft logo="linkedin" name="LinkedIn" text="Our spring menu is here: asparagus tart, wild garlic soup and the first strawberries." />
          <Draft logo="threads" name="Threads" text="Spring menu day. Which one first: the tart, the soup or the strawberries?" />
        </div>
      </div>
    </div>
  );
}
