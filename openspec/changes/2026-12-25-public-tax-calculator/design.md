# Design

1. **Reuse the Tax tab.** `/tax` renders `TaxPanel` with `useTaxPlanner` in guest mode, so tax rules and fields stay in one place. PDF import is left out: it asks a stranger to open a file holding their tax ID.
2. **`sessionStorage` for the draft.** It is salary data, so it must not stay on a shared computer. It survives the Google sign-in redirect. It does not follow a confirmation link opened in another tab.
3. **A saved year wins.** The draft only fills a year with nothing saved, and is never saved without the user pressing Save.
4. **The form renders in the browser only.** The page is built ahead of time, but the default tax year depends on today's date. Headings, brackets and questions are in the HTML for search engines.
