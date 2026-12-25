'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useI18n } from '@/hooks/useI18n';
import { useTaxPlanner } from '@/hooks/useTaxPlanner';
import type { Transaction } from '@/utils/BoardConfig';
import { cn } from '@/utils/cn';
import { TAX_PAGE_I18N } from '@/utils/taxPageI18n';
import { LATEST_RULES_YEAR, TAX_RULES } from '@/utils/thaiTax';

import { TaxPanel } from './TaxPanel';

const NO_TRANSACTIONS: Transaction[] = [];
const { brackets } = TAX_RULES[LATEST_RULES_YEAR]!;

const baht = (n: number) => n.toLocaleString('en-US');

export const TaxCalculatorPage = () => {
  const { lang, toggleLang } = useI18n();
  const pt = TAX_PAGE_I18N[lang];
  const tax = useTaxPlanner(useRef(null), undefined, NO_TRANSACTIONS, lang, {
    guest: true,
  });
  // The page is prerendered at build time, but the default year depends on
  // today's date, so the form itself only renders in the browser.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div lang={lang} className="min-h-screen bg-background text-foreground">
      <div className="mx-auto w-full max-w-3xl px-4 pb-10 pt-6 sm:px-6">
        <header className="flex items-center justify-between gap-3">
          <Link
            href="/"
            aria-label={pt.home}
            className="flex h-11 items-center gap-2.5"
          >
            <img src="/icon-512.png" alt="" className="size-9 rounded-xl" />
            <span className="text-base font-semibold">
              Money Spending Board
            </span>
          </Link>
          <Button variant="outline" size="sm" onClick={toggleLang}>
            {lang === 'th' ? 'EN' : 'TH'}
          </Button>
        </header>

        <main className="mt-8 flex flex-col gap-8">
          <div>
            <h1 className="text-balance text-2xl font-semibold leading-tight tracking-tight">
              {pt.headline(mounted ? tax.taxYear : LATEST_RULES_YEAR)}
            </h1>
            <p className="mt-2 text-base leading-relaxed text-muted-foreground">
              {pt.intro}
            </p>
          </div>

          <div className="min-h-screen">
            {mounted && (
              <TaxPanel
                {...tax}
                isOnline
                guestAction={
                  <Card>
                    <CardHeader>
                      <CardTitle>{pt.saveTitle}</CardTitle>
                      <CardDescription>{pt.saveDesc}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Link
                        href="/?from=tax"
                        className={cn(buttonVariants({ size: 'lg' }), 'w-full')}
                      >
                        {pt.saveButton}
                      </Link>
                    </CardContent>
                  </Card>
                }
              />
            )}
          </div>

          <section>
            <h2 className="text-lg font-semibold">{pt.bracketsTitle}</h2>
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th scope="col" className="py-2 text-left font-medium">
                    {pt.bracketNet}
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    {pt.bracketRate}
                  </th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {brackets.map(({ upTo, rate }, i) => {
                  const from = i === 0 ? 0 : (brackets[i - 1]!.upTo ?? 0) + 1;
                  return (
                    <tr key={from} className="border-b">
                      <td className="py-2">
                        {upTo === null
                          ? pt.bracketAbove(baht(from))
                          : `${baht(from)} – ${baht(upTo)}`}
                      </td>
                      <td className="py-2 text-right">
                        {rate === 0
                          ? pt.bracketExempt
                          : `${Math.round(rate * 100)}%`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          <section>
            <h2 className="text-lg font-semibold">{pt.faqTitle}</h2>
            <dl className="mt-3 flex flex-col gap-4">
              {pt.faq.map(({ q, a }) => (
                <div key={q}>
                  <dt className="font-medium">{q}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {a}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </main>
      </div>
    </div>
  );
};
