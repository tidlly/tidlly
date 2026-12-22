import Link from 'next/link';
import { Logo } from '@/components/logo';

const NETWORKS = [
  ['Facebook', 'facebook'],
  ['Instagram', 'instagram'],
  ['LinkedIn', 'linkedin'],
  ['Threads', 'threads'],
  ['YouTube', 'youtube'],
  ['X', 'x'],
  ['TikTok', 'tiktok'],
  ['Snapchat', 'snapchat'],
  ['Pinterest', 'pinterest'],
  ['Google Business', 'google-business'],
  ['Bluesky', 'bluesky'],
  ['Telegram', 'telegram'],
];

const CLIENTS = [
  ['Claude', 'claude.png', 'claude'],
  ['ChatGPT', 'chatgpt.png', 'chatgpt'],
  ['Claude Code', 'claude-code.svg', 'claude-code'],
  ['Cursor', 'cursor.png', 'cursor'],
  ['VS Code', 'vscode.png', 'vs-code'],
  ['Codex', 'codex.png', 'codex'],
  ['Gemini CLI', 'gemini.png', 'gemini-cli'],
  ['Windsurf', 'windsurf.svg', 'windsurf'],
];

function LogoLink({ href, src, name }: { href: string; src: string; name: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-xl border bg-fd-card px-3.5 py-3 text-sm font-medium transition-colors hover:bg-fd-accent">
      <Logo src={src} size={26} />
      <span className="min-w-0 truncate">{name}</span>
    </Link>
  );
}

export function NetworkLogos() {
  return (
    <div className="not-prose my-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {NETWORKS.map(([name, slug]) => (
        <LogoLink key={slug} href={`/networks/${slug}`} src={`networks/${slug === 'google-business' ? 'gmb' : slug}.png`} name={name} />
      ))}
    </div>
  );
}

export function ClientLogos() {
  return (
    <div className="not-prose my-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {CLIENTS.map(([name, file, anchor]) => (
        <LogoLink key={file} href={`/mcp/clients#${anchor}`} src={`clients/${file}`} name={name} />
      ))}
    </div>
  );
}
