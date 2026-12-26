import type { LucideIcon } from 'lucide-react';
import {
  ChevronRight,
  Download,
  FileCog,
  Info,
  LogOut,
  Map,
  MessageCircle,
  PieChart,
  Shapes,
  Smartphone,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { useSpendingBoard } from '@/hooks/useSpendingBoard';
import type { useWhatsNew } from '@/hooks/useWhatsNew';
import { AppConfig } from '@/utils/AppConfig';
import type { Palette } from '@/utils/BoardConfig';
import { PALETTES } from '@/utils/BoardConfig';

type Props = Pick<
  ReturnType<typeof useSpendingBoard>,
  | 't'
  | 'headerAvatarBg'
  | 'headerAvatarInitial'
  | 'headerAvatarPhoto'
  | 'profileName'
  | 'userEmail'
  | 'monthlyIncomeLabel'
  | 'profileRatioLabel'
  | 'openProfile'
  | 'goToTab'
  | 'openRatioModal'
  | 'openCategorySettings'
  | 'openImportSettings'
  | 'openApiTokens'
  | 'connectedApps'
  | 'canExportCsv'
  | 'exportCsv'
  | 'lang'
  | 'toggleLang'
  | 'theme'
  | 'setTheme'
  | 'palette'
  | 'setPalette'
  | 'signOut'
  | 'isOnline'
> & { whatsNew: ReturnType<typeof useWhatsNew>; openAbout: () => void };

// Light-mode theme hue of each Tinysoy palette, shown as the swatch.
const PALETTE_SWATCH: Record<Palette, string> = {
  edamame: 'oklch(0.5 0.13 140)',
  kuromame: 'oklch(0.24 0.012 70)',
  dry: 'oklch(0.5 0.035 80)',
  thuanao: 'oklch(0.52 0.12 55)',
};

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2 className="mb-2 px-1 text-sm font-medium text-muted-foreground">
      {title}
    </h2>
    <div className="divide-y divide-border overflow-hidden rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10">
      {children}
    </div>
  </section>
);

const Row = ({
  icon: Icon,
  title,
  description,
  value,
  trailing: Trailing = ChevronRight,
  onClick,
  disabled,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  value?: string;
  trailing?: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left outline-none transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:ring focus-visible:ring-inset focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
  >
    <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-medium">{title}</span>
      {description && (
        <span className="mt-0.5 block text-xs text-muted-foreground">
          {description}
        </span>
      )}
    </span>
    {value && (
      <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
        {value}
      </span>
    )}
    <Trailing
      className="size-4 shrink-0 text-muted-foreground"
      aria-hidden="true"
    />
  </button>
);

const Choice = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="flex flex-col gap-2 px-4 py-3">
    <div className="text-sm font-medium">{label}</div>
    {children}
  </div>
);

export const ProfilePanel = ({
  t,
  headerAvatarBg,
  headerAvatarInitial,
  headerAvatarPhoto,
  profileName,
  userEmail,
  monthlyIncomeLabel,
  profileRatioLabel,
  openProfile,
  goToTab,
  openRatioModal,
  openCategorySettings,
  openImportSettings,
  openApiTokens,
  connectedApps,
  whatsNew,
  canExportCsv,
  exportCsv,
  lang,
  toggleLang,
  theme,
  setTheme,
  palette,
  setPalette,
  signOut,
  isOnline,
  openAbout,
}: Props) => (
  <div className="flex flex-col gap-6">
    <h1 className="text-xl font-semibold">{t.profileTitle}</h1>

    <div className="flex items-center gap-3">
      <Avatar
        color={headerAvatarBg}
        initial={headerAvatarInitial}
        photoUrl={headerAvatarPhoto}
        className="size-14 text-xl"
      />
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-semibold">
          {profileName || t.addYourName}
        </div>
        <div className="truncate text-sm text-muted-foreground">
          {userEmail}
        </div>
      </div>
      <Button
        variant="outline"
        className="h-11 px-4"
        aria-label={t.editProfile}
        onClick={openProfile}
      >
        {t.edit}
      </Button>
    </div>

    <Group title={t.moneyGroup}>
      <Row
        icon={Map}
        title={t.moneyMapEntryLabel}
        description={t.moneyMapEntryDesc}
        onClick={() => goToTab('map')}
      />
      <Row
        icon={Wallet}
        title={t.monthlyIncome}
        value={monthlyIncomeLabel ?? t.notSet}
        onClick={openProfile}
      />
      <Row
        icon={PieChart}
        title={t.splitRatio}
        description={t.needsWantsSavings}
        value={profileRatioLabel}
        onClick={openRatioModal}
      />
      <Row
        icon={Shapes}
        title={t.categoryIconsColors}
        onClick={openCategorySettings}
      />
    </Group>

    <Group title={t.dataGroup}>
      <Row
        icon={MessageCircle}
        title={connectedApps.ct.entryLabel}
        description={connectedApps.ct.entryDesc}
        onClick={connectedApps.open}
      />
      <Row
        icon={FileCog}
        title={t.importSettingsEntryLabel}
        description={t.importSettingsEntryDesc}
        onClick={openImportSettings}
      />
      <Row
        icon={Smartphone}
        title={t.apiTokensEntryLabel}
        description={t.apiTokensEntryDesc}
        onClick={openApiTokens}
      />
      <Row
        icon={Download}
        title={t.exportCsvEntryLabel}
        description={canExportCsv ? t.exportCsvEntryDesc : t.exportCsvEmpty}
        trailing={Download}
        onClick={exportCsv}
        disabled={!canExportCsv}
      />
    </Group>

    <Group title={t.displayGroup}>
      <Choice label={t.language}>
        <Tabs
          value={lang}
          onValueChange={(value) => {
            if (value !== lang) toggleLang();
          }}
        >
          <TabsList className="h-11">
            <TabsTrigger value="th">ไทย</TabsTrigger>
            <TabsTrigger value="en">English</TabsTrigger>
          </TabsList>
        </Tabs>
      </Choice>
      <Choice label={t.appearance}>
        <Tabs
          value={theme}
          onValueChange={(value) => setTheme(value as typeof theme)}
        >
          <TabsList className="h-11">
            <TabsTrigger value="light">{t.light}</TabsTrigger>
            <TabsTrigger value="dark">{t.dark}</TabsTrigger>
          </TabsList>
        </Tabs>
      </Choice>
      <Choice label={t.paletteLabel}>
        <div className="grid grid-cols-4 gap-2">
          {PALETTES.map((name) => (
            <Button
              key={name}
              variant="outline"
              onClick={() => setPalette(name)}
              aria-pressed={palette === name}
              className={`h-16 flex-col px-1 text-xs ${
                palette === name ? 'border-primary ring-1 ring-primary' : ''
              }`}
            >
              <span
                className="size-5 rounded-full"
                style={{ background: PALETTE_SWATCH[name] }}
              />
              {t.paletteNames[name]}
            </Button>
          ))}
        </div>
      </Choice>
    </Group>

    <Group title={whatsNew.wt.group}>
      <Row
        icon={Sparkles}
        title={whatsNew.wt.title}
        value={AppConfig.version && `v${AppConfig.version}`}
        onClick={whatsNew.openAll}
      />
      <Row
        icon={Info}
        title={t.aboutEntryLabel}
        description={t.aboutEntryDesc}
        onClick={openAbout}
        disabled={!isOnline}
      />
    </Group>

    <div className="flex flex-col gap-3">
      <Button variant="outline" className="h-11" onClick={signOut}>
        <LogOut />
        {t.signOut}
      </Button>
      {AppConfig.versionLabel && (
        <div className="text-center text-xs text-muted-foreground">
          {AppConfig.versionLabel}
        </div>
      )}
    </div>
  </div>
);
