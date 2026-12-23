import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { useSpendingBoard } from '@/hooks/useSpendingBoard';

type Props = Pick<
  ReturnType<typeof useSpendingBoard>,
  't' | 'activeGraphTab' | 'setActiveGraphTab'
>;

export const GraphTabs = ({ t, activeGraphTab, setActiveGraphTab }: Props) => (
  <Tabs
    value={activeGraphTab}
    onValueChange={(value) => setActiveGraphTab(value as typeof activeGraphTab)}
  >
    <TabsList variant="default">
      <TabsTrigger value="trend">{t.trendTab}</TabsTrigger>
      <TabsTrigger value="compare">{t.compareTab}</TabsTrigger>
    </TabsList>
  </Tabs>
);
