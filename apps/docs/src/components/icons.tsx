import { icons } from 'lucide-react';
import type { LoaderPlugin } from 'fumadocs-core/source';
import { Logo } from '@/components/logo';

export function Icon({ name }: { name: string }) {
  const Lucide = icons[name as keyof typeof icons];
  if (!Lucide) throw new Error(`Unknown icon: ${name}`);
  return <Lucide aria-hidden />;
}

// `icon` in a page's frontmatter: a logo's path, or the name of a Lucide icon
const resolveIcon = (icon: string) => (icon.includes('/') ? <Logo src={icon} size={16} /> : <Icon name={icon} />);

// The API reference folders come from openapi.yaml, which has no place for an icon
const FOLDERS: Record<string, string> = {
  Account: 'KeyRound',
  Channels: 'Share2',
  Posts: 'CalendarDays',
  Media: 'Image',
  Analytics: 'ChartNoAxesColumn',
  Notifications: 'Bell',
};

export const iconsPlugin: LoaderPlugin = {
  name: 'tidlly:icons',
  transformPageTree: {
    file(node) {
      if (typeof node.icon === 'string') node.icon = resolveIcon(node.icon);
      return node;
    },
    folder(node) {
      const icon = node.icon ?? (typeof node.name === 'string' ? FOLDERS[node.name] : undefined);
      if (typeof icon === 'string') node.icon = resolveIcon(icon);
      return node;
    },
  },
};
