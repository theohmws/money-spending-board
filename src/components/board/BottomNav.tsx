import type { LucideIcon } from 'lucide-react';
import { ChartNoAxesColumn, House, Plus, Receipt, User } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { useSpendingBoard } from '@/hooks/useSpendingBoard';
import { cn } from '@/utils/cn';

type Props = Pick<
  ReturnType<typeof useSpendingBoard>,
  | 't'
  | 'activeTab'
  | 'setActiveTab'
  | 'openAddModal'
  | 'openProfile'
  | 'isOnline'
>;

const NavButton = ({
  icon: Icon,
  label,
  active = false,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-current={active ? 'page' : undefined}
    className={cn(
      'flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium outline-none transition-colors focus-visible:ring focus-visible:ring-ring/50',
      active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
    )}
  >
    <Icon className="size-5" aria-hidden="true" />
    {label}
  </button>
);

export const BottomNav = ({
  t,
  activeTab,
  setActiveTab,
  openAddModal,
  openProfile,
  isOnline,
}: Props) => {
  const goTo = (tab: typeof activeTab) => {
    setActiveTab(tab);
    window.scrollTo(0, 0);
  };

  return (
    <nav
      aria-label={t.mainNavLabel}
      className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1"
    >
      <div className="mx-auto flex max-w-3xl items-center px-2">
        <NavButton
          icon={House}
          label={t.overviewTab}
          active={activeTab === 'overview'}
          onClick={() => goTo('overview')}
        />
        <NavButton
          icon={ChartNoAxesColumn}
          label={t.graphTab}
          active={activeTab === 'graph'}
          onClick={() => goTo('graph')}
        />
        <div className="flex flex-1 justify-center">
          <Button
            onClick={openAddModal}
            disabled={!isOnline}
            aria-label={t.addTransaction}
            className="size-14 rounded-full"
          >
            <Plus className="size-6" />
          </Button>
        </div>
        <NavButton
          icon={Receipt}
          label={t.taxTab}
          active={activeTab === 'tax'}
          onClick={() => goTo('tax')}
        />
        {/* The money map is opened from the profile, so it's lit from there. */}
        <NavButton
          icon={User}
          label={t.profileTitle}
          active={activeTab === 'map'}
          onClick={openProfile}
        />
      </div>
    </nav>
  );
};
