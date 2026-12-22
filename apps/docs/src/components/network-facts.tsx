import { Icon } from '@/components/icons';

// The box at the top of a network's page
export function NetworkFacts({ identifier, limit, media, comments }: { identifier: string; limit: string; media: string; comments: string }) {
  const facts = [
    ['Hash', 'Identifier', identifier],
    ['Type', 'Text limit', limit],
    ['Image', 'Media', media],
    ['MessageCircle', 'Comments', comments],
  ];
  return (
    <dl className="not-prose my-6 grid gap-px overflow-hidden rounded-xl border bg-fd-border sm:grid-cols-2">
      {facts.map(([icon, label, value]) => (
        <div key={label} className="bg-fd-card p-4">
          <dt className="flex items-center gap-2 text-xs font-medium text-fd-muted-foreground [&_svg]:size-3.5">
            <Icon name={icon} /> {label}
          </dt>
          <dd className={label === 'Identifier' ? 'mt-1.5 font-mono text-sm' : 'mt-1.5 text-sm'}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
