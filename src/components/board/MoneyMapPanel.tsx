import { Check, ChevronLeft, Plus } from 'lucide-react';
import { useEffect } from 'react';

import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { useMoneyMap } from '@/hooks/useMoneyMap';
import type { useMoneyMapSharing } from '@/hooks/useMoneyMapSharing';
import { cn } from '@/utils/cn';

import { MoneyMapItemModal } from './MoneyMapItemModal';
import { MoneyMapLetter } from './MoneyMapLetter';
import { MoneyMapShareCard } from './MoneyMapShareCard';
import { MoneyMapSharedView, MoneyMapSharedWithMe } from './MoneyMapSharedView';

type MoneyMap = ReturnType<typeof useMoneyMap>;
type Props = MoneyMap & {
  sharing: ReturnType<typeof useMoneyMapSharing>;
  ownerName: string;
  isOnline: boolean;
  offlineMessage: string;
  backLabel: string;
  onBack: () => void;
};

const Figure = ({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) => (
  <div className="min-w-0">
    <div className="text-xs text-muted-foreground">{label}</div>
    <div className="mt-0.5 truncate font-semibold tabular-nums">{value}</div>
  </div>
);

const Fact = ({ label, value }: { label: string; value: string }) =>
  value ? (
    <div className="whitespace-pre-line text-muted-foreground">
      <span className="font-medium text-foreground">{label}:</span> {value}
    </div>
  ) : null;

const ItemCard = ({
  mt,
  row,
  isOnline,
}: {
  mt: MoneyMap['mt'];
  row: MoneyMap['rows'][number];
  isOnline: boolean;
}) => (
  <li>
    <Card size="sm" className="h-full">
      <CardContent className="flex flex-1 flex-col gap-2 [overflow-wrap:anywhere]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground">
              {row.categoryLabel}
            </div>
            <h3 className="text-base font-medium leading-snug">{row.name}</h3>
          </div>
          {row.valueLabel && (
            <div
              className={cn(
                'shrink-0 font-semibold tabular-nums',
                row.isDebt && 'text-destructive'
              )}
            >
              {row.valueLabel}
            </div>
          )}
        </div>
        {row.detail && (
          <div className="text-muted-foreground">{row.detail}</div>
        )}
        <Fact label={mt.docsShort} value={row.docs} />
        <Fact label={mt.beneficiaryShort} value={row.beneficiary} />
        <Fact label={mt.todoShort} value={row.todo} />
        {!row.isContact && (
          <div className="flex flex-wrap gap-1.5">
            {row.gapLabels.map((label) => (
              <Badge key={label} variant="destructive">
                {label}
              </Badge>
            ))}
            {row.gapLabels.length === 0 && (
              <Badge variant="secondary">
                <Check />
                {mt.complete}
              </Badge>
            )}
          </div>
        )}
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <Button
            variant="outline"
            size="lg"
            onClick={row.onEdit}
            aria-label={`${mt.edit} ${row.name}`}
          >
            {mt.edit}
          </Button>
          {row.needsTelling && (
            <Button
              variant="outline"
              size="lg"
              onClick={row.onMarkTold}
              disabled={!isOnline}
            >
              {mt.markTold}
            </Button>
          )}
          <Button
            variant="ghost"
            size="lg"
            onClick={row.onDelete}
            disabled={!isOnline}
            aria-label={`${mt.remove} ${row.name}`}
            className="ml-auto text-destructive"
          >
            {mt.remove}
          </Button>
        </div>
      </CardContent>
    </Card>
  </li>
);

export const MoneyMapPanel = (props: Props) => {
  const {
    mt,
    loadStatus,
    retryLoad,
    view,
    setView,
    summary,
    filter,
    setFilter,
    filterOptions,
    query,
    setQuery,
    rows,
    listError,
    deletedName,
    undoDelete,
    openAdd,
    letter,
    letterText,
    sharing,
    ownerName,
    isOnline,
    backLabel,
    onBack,
  } = props;
  // A reload in the background keeps showing what's already here.
  const hasData = summary.count > 0 || loadStatus === 'ready';

  // Someone may have accepted, left or been removed since the app opened.
  const { refresh } = sharing;
  useEffect(() => refresh(), [refresh]);

  if (sharing.openMap) {
    return <MoneyMapSharedView mt={mt} sharing={sharing} isOnline={isOnline} />;
  }

  return (
    <section className="flex flex-col gap-4">
      <div>
        <Button
          variant="ghost"
          className="-ml-2.5 mb-1 h-11 text-muted-foreground"
          onClick={onBack}
        >
          <ChevronLeft />
          {backLabel}
        </Button>
        <h2 className="text-base font-semibold">{mt.title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {mt.intro}
        </p>
      </div>

      <MoneyMapSharedWithMe mt={mt} sharing={sharing} isOnline={isOnline} />

      {loadStatus === 'error' && (
        <Alert variant="destructive">
          <div>{mt.loadError}</div>
          <Button
            variant="outline"
            className="mt-1.5 justify-self-start text-foreground"
            onClick={retryLoad}
          >
            {mt.retry}
          </Button>
        </Alert>
      )}

      {!hasData && loadStatus === 'loading' && (
        <div
          role="status"
          className="py-8 text-center text-sm text-muted-foreground"
        >
          {mt.loading}
        </div>
      )}

      {hasData && (
        <>
          <Card>
            <CardContent className="flex flex-col gap-3">
              <div>
                <div className="text-sm text-muted-foreground">
                  {mt.scoreLabel}
                </div>
                <div className="text-3xl font-semibold tabular-nums">
                  {summary.percent}%
                </div>
              </div>
              <div
                role="progressbar"
                aria-label={mt.scoreLabel}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={summary.percent}
                className="h-2 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${summary.percent}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Figure label={mt.net} value={summary.netLabel} />
                <Figure label={mt.count} value={summary.count} />
                <Figure label={mt.gapCount} value={summary.gaps} />
              </div>
            </CardContent>
          </Card>

          <Tabs
            value={view}
            onValueChange={(value) => setView(value as typeof view)}
          >
            <TabsList>
              <TabsTrigger value="list">{mt.listTab}</TabsTrigger>
              <TabsTrigger value="letter">{mt.letterTab}</TabsTrigger>
            </TabsList>
          </Tabs>
        </>
      )}

      {hasData && view === 'letter' && (
        <>
          <MoneyMapShareCard
            mt={mt}
            sharing={sharing}
            ownerName={ownerName}
            isOnline={isOnline}
          />
          <MoneyMapLetter
            mt={mt}
            letter={letter}
            letterText={letterText}
            privacyNote={mt.letterPrivacy}
          />
        </>
      )}

      {hasData && view === 'list' && (
        <>
          <Button size="lg" onClick={openAdd} disabled={!isOnline}>
            <Plus />
            {mt.add}
          </Button>

          {listError && <Alert variant="destructive">{listError}</Alert>}

          {summary.count > 0 && (
            <>
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={mt.search}
                aria-label={mt.search}
                className="h-10"
              />
              <div className="flex flex-wrap gap-2">
                {filterOptions.map((option) => (
                  <Button
                    key={option.id}
                    size="lg"
                    variant={filter === option.id ? 'default' : 'outline'}
                    aria-pressed={filter === option.id}
                    onClick={() => setFilter(option.id)}
                  >
                    {option.label} {option.count}
                  </Button>
                ))}
              </div>
            </>
          )}

          {rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {summary.count === 0 ? mt.empty : mt.noMatch}
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {rows.map((row) => (
                <ItemCard key={row.id} mt={mt} row={row} isOnline={isOnline} />
              ))}
            </ul>
          )}
        </>
      )}

      {deletedName !== null && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-24 z-20 mx-auto flex max-w-md items-center justify-between gap-3 rounded-lg bg-foreground py-1 pl-4 pr-2 text-sm text-background shadow-md"
        >
          <span className="min-w-0 truncate">{mt.deleted(deletedName)}</span>
          <button
            type="button"
            onClick={undoDelete}
            disabled={!isOnline}
            className="h-11 shrink-0 rounded-md px-3 font-semibold underline underline-offset-4 outline-none focus-visible:ring focus-visible:ring-ring disabled:opacity-50"
          >
            {mt.undo}
          </button>
        </div>
      )}

      <MoneyMapItemModal {...props} />
    </section>
  );
};
