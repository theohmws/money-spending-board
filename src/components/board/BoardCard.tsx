'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { usePublicStats } from '@/hooks/usePublicStats';
import { useSpendingBoard } from '@/hooks/useSpendingBoard';
import { useWhatsNew } from '@/hooks/useWhatsNew';
import { AppConfig } from '@/utils/AppConfig';
import { HAS_LOGGED_IN_KEY } from '@/utils/hasLoggedIn';
import { goTo, takeConsentUrl } from '@/utils/oauthConsent';
import { readTaxDraft } from '@/utils/taxDraft';

import { AddTransactionModal } from './AddTransactionModal';
import { ApiTokensModal } from './ApiTokensModal';
import { AuthScreen } from './AuthScreen';
import { BoardHeader } from './BoardHeader';
import { BottomNav } from './BottomNav';
import { BudgetSplit } from './BudgetSplit';
import { CategorySettingsModal } from './CategorySettingsModal';
import { ConnectClaudeModal } from './ConnectClaudeModal';
import { ImportPreviewModal } from './ImportPreviewModal';
import { ImportSettingsModal } from './ImportSettingsModal';
import { LandingPage } from './LandingPage';
import { MoneyMapPanel } from './MoneyMapPanel';
import { ProfileModal } from './ProfileModal';
import { ProfilePanel } from './ProfilePanel';
import { RatioModal } from './RatioModal';
import { TaxPanel } from './TaxPanel';
import { TransactionList } from './TransactionList';
import { TrendChart } from './TrendChart';
import { WhatsNewModal } from './WhatsNewModal';

export const BoardCard = () => {
  const router = useRouter();
  const board = useSpendingBoard();
  const { themeTokens, goToTab, setAuthMode } = board;
  const [showAuthForm, setShowAuthForm] = useState(false);
  const { hasInvite } = board.moneyMapSharing;
  // Someone invited to a money map has to sign in, so skip the landing page.
  const showAuth = showAuthForm || hasInvite;
  const publicStats = usePublicStats(
    board.clientRef,
    board.showLogin && !showAuth
  );

  // Before the effect below, which marks this browser as signed in: that mark
  // tells someone who already used the app from someone new.
  const whatsNew = useWhatsNew(board.lang, board.showApp, hasInvite);

  // The landing page is for visitors who have never signed in on this
  // browser; returning users go straight to the sign-in form.
  useEffect(() => {
    try {
      if (board.showApp) {
        localStorage.setItem(HAS_LOGGED_IN_KEY, '1');
      } else if (localStorage.getItem(HAS_LOGGED_IN_KEY)) {
        setShowAuthForm(true);
      }
    } catch {
      // storage unavailable — fall back to always showing the landing page
    }
  }, [board.showApp]);

  // Signing in with Google always lands here; someone who was approving Claude
  // goes back to finish that.
  useEffect(() => {
    const consentUrl = board.showApp ? takeConsentUrl() : null;
    if (consentUrl) goTo(consentUrl);
  }, [board.showApp]);

  // Someone coming from the public tax calculator (/tax) skips the landing
  // page, and finds their numbers on the Tax tab once signed in. A family
  // invite opens the money map instead; a ref, so that answering the invite
  // later doesn't switch tabs.
  const hasInviteRef = useRef(hasInvite);
  useEffect(() => {
    hasInviteRef.current = hasInvite;
  }, [hasInvite]);
  useEffect(() => {
    if (board.showApp) {
      if (!hasInviteRef.current && readTaxDraft()) goToTab('tax');
      return;
    }
    if (new URLSearchParams(window.location.search).get('from') !== 'tax')
      return;
    let returning = false;
    try {
      returning = !!localStorage.getItem(HAS_LOGGED_IN_KEY);
    } catch {
      // storage unavailable: treat as a new visitor
    }
    setAuthMode(returning ? 'signin' : 'signup');
    setShowAuthForm(true);
  }, [board.showApp, goToTab, setAuthMode]);

  // The buttons on /about lead here with the form they ask for.
  useEffect(() => {
    const mode = new URLSearchParams(window.location.search).get('auth');
    if (mode !== 'signin' && mode !== 'signup') return;
    setAuthMode(mode);
    setShowAuthForm(true);
  }, [setAuthMode]);

  // Leaving the board drops whatever is typed but not saved on the Tax tab.
  const openAbout = () => {
    // eslint-disable-next-line no-alert
    if (board.tax.isDirty && !window.confirm(board.t.aboutUnsavedTax)) return;
    router.push('/about/');
  };

  // Signing out sends the user back to the landing page, so forget that they
  // have logged in before. Cleared before signing out so the effect above
  // doesn't skip the landing page when the session goes away.
  const handleSignOut = () => {
    try {
      localStorage.removeItem(HAS_LOGGED_IN_KEY);
    } catch {
      // storage unavailable — nothing to clear
    }
    setShowAuthForm(false);
    board.closeProfile();
    return board.signOut();
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col">
        {!board.isOnline && (
          <div
            role="status"
            className="bg-secondary px-4 py-2 text-center text-sm font-medium text-secondary-foreground"
          >
            {board.t.offlineBanner}
          </div>
        )}

        {board.booting && (
          <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
            {board.t.loadingLabel}
          </div>
        )}

        {board.showConfigError && (
          <div className="flex flex-1 items-center justify-center px-8 text-center text-sm leading-relaxed text-muted-foreground">
            {board.t.configMissing}
          </div>
        )}

        {board.showLogin && !showAuth && (
          <LandingPage
            t={board.t}
            lang={board.lang}
            toggleLang={board.toggleLang}
            themeTokens={themeTokens}
            stats={publicStats}
            onGetStarted={() => {
              if (board.authMode === 'signin') board.toggleAuthMode();
              setShowAuthForm(true);
            }}
            onSignIn={() => {
              if (board.authMode === 'signup') board.toggleAuthMode();
              setShowAuthForm(true);
            }}
          />
        )}

        {board.showLogin && showAuth && (
          <AuthScreen
            t={board.t}
            notice={hasInvite ? board.moneyMap.mt.inviteSignIn : null}
            lang={board.lang}
            toggleLang={board.toggleLang}
            authMode={board.authMode}
            authForm={board.authForm}
            onAuthEmailChange={board.onAuthEmailChange}
            onAuthPasswordChange={board.onAuthPasswordChange}
            authError={board.authError}
            authLoading={board.authLoading}
            submitAuth={board.submitAuth}
            oauthProviders={board.oauthProviders}
            signInWithOAuth={board.signInWithOAuth}
            toggleAuthMode={board.toggleAuthMode}
          />
        )}

        {board.showApp && (
          <div className="flex flex-1 flex-col">
            {/* The other pages aren't about one month, so its balance would only
                get in the way there. */}
            {(board.activeTab === 'overview' ||
              board.activeTab === 'graph') && (
              <BoardHeader
                t={board.t}
                selectedMonth={board.selectedMonth}
                monthOptions={board.monthOptions}
                onMonthChange={board.onMonthChange}
                balanceLabel={board.balanceLabel}
                incomeLabel={board.incomeLabel}
                expenseLabel={board.expenseLabel}
                transferLabel={board.transferLabel}
                hasTransfers={board.hasTransfers}
                spentPct={board.spentPct}
              />
            )}

            <main className="flex flex-1 flex-col gap-5 px-4 pb-28 pt-5 sm:px-6">
              {board.loadStatus === 'error' && (
                <Alert variant="destructive">
                  <div>{board.t.loadError}</div>
                  <Button
                    variant="outline"
                    className="mt-1.5 justify-self-start text-foreground"
                    onClick={board.retryLoad}
                  >
                    {board.t.retryLabel}
                  </Button>
                </Alert>
              )}
              {board.activeTab === 'overview' && (
                <>
                  <BudgetSplit
                    t={board.t}
                    showRuleInfo={board.showRuleInfo}
                    toggleRuleInfo={board.toggleRuleInfo}
                    openRatioModal={board.openRatioModal}
                    categoryCards={board.categoryCards}
                    hasBudget={board.hasBudget}
                    needsIncome={board.needsIncome}
                    openProfile={board.openProfile}
                    profileRatioLabel={board.profileRatioLabel}
                    themeTokens={themeTokens}
                  />
                  <TransactionList
                    t={board.t}
                    transactionRows={board.transactionRows}
                    needsReviewCount={board.needsReviewCount}
                    transactionFilter={board.transactionFilter}
                    setTransactionFilter={board.setTransactionFilter}
                    badgeColors={board.badgeColors}
                    startImport={board.startImport}
                    deleteError={board.deleteError}
                    loadStatus={board.loadStatus}
                    isOnline={board.isOnline}
                    themeTokens={themeTokens}
                  />
                </>
              )}

              {board.activeTab === 'graph' && (
                <TrendChart
                  t={board.t}
                  graphSummary={board.graphSummary}
                  monthlyTotals={board.monthlyTotals}
                  compareRows={board.compareRows}
                  trendMonthLimit={board.trendMonthLimit}
                  setTrendMonthLimit={board.setTrendMonthLimit}
                  trendSeries={board.trendSeries}
                  setTrendSeries={board.setTrendSeries}
                  onMonthChange={board.onMonthChange}
                />
              )}

              {board.activeTab === 'tax' && (
                <TaxPanel {...board.tax} isOnline={board.isOnline} />
              )}

              {board.activeTab === 'map' && (
                <MoneyMapPanel
                  {...board.moneyMap}
                  sharing={board.moneyMapSharing}
                  ownerName={board.ownerName}
                  isOnline={board.isOnline}
                  offlineMessage={board.t.offlineBanner}
                  backLabel={board.t.profileTitle}
                  onBack={() => board.goToTab('profile')}
                />
              )}

              {board.activeTab === 'profile' && (
                <ProfilePanel
                  t={board.t}
                  headerAvatarBg={board.headerAvatarBg}
                  headerAvatarInitial={board.headerAvatarInitial}
                  headerAvatarPhoto={board.headerAvatarPhoto}
                  profileName={board.profileName}
                  userEmail={board.userEmail}
                  monthlyIncomeLabel={board.monthlyIncomeLabel}
                  profileRatioLabel={board.profileRatioLabel}
                  openProfile={board.openProfile}
                  goToTab={board.goToTab}
                  openRatioModal={board.openRatioModal}
                  openCategorySettings={board.openCategorySettings}
                  openImportSettings={board.openImportSettings}
                  openApiTokens={board.openApiTokens}
                  connectedApps={board.connectedApps}
                  whatsNew={whatsNew}
                  canExportCsv={board.canExportCsv}
                  exportCsv={board.exportCsv}
                  lang={board.lang}
                  toggleLang={board.toggleLang}
                  theme={board.theme}
                  setTheme={board.setTheme}
                  palette={board.palette}
                  setPalette={board.setPalette}
                  signOut={handleSignOut}
                  isOnline={board.isOnline}
                  openAbout={openAbout}
                />
              )}
            </main>

            <BottomNav
              t={board.t}
              activeTab={board.activeTab}
              goToTab={board.goToTab}
              openAddModal={board.openAddModal}
              isOnline={board.isOnline}
            />
          </div>
        )}

        {board.showApp && board.deletedNote !== null && (
          <div
            role="status"
            className="fixed inset-x-4 bottom-24 z-20 mx-auto flex max-w-md items-center justify-between gap-3 rounded-lg bg-foreground py-1 pl-4 pr-2 text-sm text-background shadow-md"
          >
            <span className="min-w-0 truncate">
              {board.t.transactionDeleted.replace(
                '{note}',
                () => board.deletedNote ?? ''
              )}
            </span>
            <button
              type="button"
              onClick={board.undoDelete}
              disabled={!board.isOnline}
              className="h-11 shrink-0 rounded-md px-3 font-semibold underline underline-offset-4 outline-none focus-visible:ring focus-visible:ring-ring disabled:opacity-50"
            >
              {board.t.undoLabel}
            </button>
          </div>
        )}

        {!board.showApp && AppConfig.versionLabel && (
          <div className="px-6 pb-3 pt-1 text-center text-xs text-muted-foreground">
            {AppConfig.versionLabel}
          </div>
        )}
      </div>

      <AddTransactionModal
        t={board.t}
        lang={board.lang}
        showAddModal={board.showAddModal}
        editingTxId={board.editingTxId}
        closeAddModal={board.closeAddModal}
        txType={board.txType}
        setTxType={board.setTxType}
        txForm={board.txForm}
        onTxAmountChange={board.onTxAmountChange}
        onTxNoteChange={board.onTxNoteChange}
        onTxDateChange={board.onTxDateChange}
        categoryOptions={board.categoryOptions}
        saveTransaction={board.saveTransaction}
        deleteEditingTx={board.deleteEditingTx}
        saveError={board.saveError}
        amountMissing={board.amountMissing}
        isSaving={board.isSaving}
        isOnline={board.isOnline}
      />
      <RatioModal
        t={board.t}
        showRatioModal={board.showRatioModal}
        closeRatioModal={board.closeRatioModal}
        ratioRows={board.ratioRows}
        ratioSum={board.ratioSum}
        saveRatios={board.saveRatios}
        ratiosSaveError={board.ratiosSaveError}
      />
      <CategorySettingsModal
        t={board.t}
        showCategorySettings={board.showCategorySettings}
        closeCategorySettings={board.closeCategorySettings}
        categorySettingsRows={board.categorySettingsRows}
        saveCategoryMeta={board.saveCategoryMeta}
        categoryMetaSaveError={board.categoryMetaSaveError}
      />
      <ProfileModal
        t={board.t}
        showProfile={board.showProfile}
        closeProfile={board.closeProfile}
        profileForm={board.profileForm}
        onProfileNameChange={board.onProfileNameChange}
        onProfileIncomeChange={board.onProfileIncomeChange}
        avatarSwatches={board.avatarSwatches}
        accountPhotoUrl={board.accountPhotoUrl}
        selectAvatarPhoto={board.selectAvatarPhoto}
        saveProfile={board.saveProfile}
        profileSaveError={board.profileSaveError}
      />
      <ImportPreviewModal
        t={board.t}
        importStatus={board.importStatus}
        importSourceChoices={board.importSourceChoices}
        selectImportFile={board.selectImportFile}
        importPreviewRows={board.importPreviewRows}
        importParseError={board.importParseError}
        importParseErrorDetail={board.importParseErrorDetail}
        passwordIsRetry={board.passwordIsRetry}
        importError={board.importError}
        submitPassword={board.submitPassword}
        cancelImport={board.cancelImport}
        toggleRowIncluded={board.toggleRowIncluded}
        editRowDescription={board.editRowDescription}
        editRowCategory={board.editRowCategory}
        confirmImport={board.confirmImport}
        isConfirming={board.isConfirming}
        categoryChoices={board.categoryChoices}
      />
      <ImportSettingsModal
        t={board.t}
        showImportSettings={board.showImportSettings}
        closeImportSettings={board.closeImportSettings}
        ruleRows={board.ruleRows}
        newRuleKeyword={board.newRuleKeyword}
        onNewRuleKeywordChange={board.onNewRuleKeywordChange}
        newRuleCategory={board.newRuleCategory}
        onNewRuleCategoryChange={board.onNewRuleCategoryChange}
        addRule={board.addRule}
        ruleError={board.ruleError}
        categoryChoices={board.categoryChoices}
        badgeColorsForm={board.badgeColorsForm}
        ownNamesForm={board.ownNamesForm}
        onOwnNamesFormChange={board.onOwnNamesFormChange}
        selectBadgeColor={board.selectBadgeColor}
        saveBadgeColors={board.saveBadgeColors}
        badgeColorsError={board.badgeColorsError}
      />
      <WhatsNewModal
        {...whatsNew}
        locale={board.locale}
        closeLabel={board.t.closeLabel}
      />
      <ConnectClaudeModal
        {...board.connectedApps}
        locale={board.locale}
        closeLabel={board.t.closeLabel}
        isOnline={board.isOnline}
      />
      <ApiTokensModal
        t={board.t}
        showApiTokens={board.showApiTokens}
        closeApiTokens={board.closeApiTokens}
        apiTokenRows={board.apiTokenRows}
        newTokenName={board.newTokenName}
        onNewTokenNameChange={board.onNewTokenNameChange}
        createApiToken={board.createApiToken}
        creatingToken={board.creatingToken}
        revealedToken={board.revealedToken}
        dismissRevealedToken={board.dismissRevealedToken}
        apiTokenError={board.apiTokenError}
        shortcutEndpoint={board.shortcutEndpoint}
        deviceCode={board.deviceCode}
        onDeviceCodeChange={board.onDeviceCodeChange}
        isOnline={board.isOnline}
      />
    </div>
  );
};
