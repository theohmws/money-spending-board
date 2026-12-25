import { Check, X } from 'lucide-react';

import type { ConnectClaudeDict } from '@/utils/connectClaudeI18n';

// What a connected app may do. Enforced by the database
// (20261225160000_connected_apps_limits.sql), not by this list.
export const ConnectedAppAccess = ({ ct }: { ct: ConnectClaudeDict }) => (
  <div className="flex flex-col gap-3 text-sm">
    {[
      { title: ct.canTitle, items: ct.can, Icon: Check, tone: 'text-primary' },
      {
        title: ct.cannotTitle,
        items: ct.cannot,
        Icon: X,
        tone: 'text-muted-foreground',
      },
    ].map(({ title, items, Icon, tone }) => (
      <div key={title}>
        <div className="font-medium">{title}</div>
        <ul className="mt-1 flex flex-col gap-1">
          {items.map((item) => (
            <li key={item} className="flex items-start gap-2 leading-relaxed">
              <Icon
                className={`mt-1 size-4 shrink-0 ${tone}`}
                aria-hidden="true"
              />
              {item}
            </li>
          ))}
        </ul>
      </div>
    ))}
  </div>
);
