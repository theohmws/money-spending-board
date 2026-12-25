import { Copy, Download } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { useMoneyMap } from '@/hooks/useMoneyMap';

type Props = Pick<
  ReturnType<typeof useMoneyMap>,
  'mt' | 'letter' | 'letterText'
> & { privacyNote: string };

export const MoneyMapLetter = ({
  mt,
  letter,
  letterText,
  privacyNote,
}: Props) => {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>(
    'idle'
  );

  if (!letter) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        {mt.letterEmpty}
      </p>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(letterText);
      setCopyState('copied');
    } catch {
      setCopyState('error');
    }
  };

  const download = () => {
    // The byte-order mark makes older Windows apps read the Thai correctly.
    const url = URL.createObjectURL(
      new Blob(['\uFEFF', letterText], { type: 'text/plain;charset=utf-8' })
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'family-letter.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Safari can still be reading the blob right after click().
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="lg" onClick={copy}>
          <Copy />
          {mt.copyLetter}
        </Button>
        <Button size="lg" variant="outline" onClick={download}>
          <Download />
          {mt.downloadLetter}
        </Button>
        <span role="status" className="text-sm text-muted-foreground">
          {copyState === 'copied' && mt.copied}
          {copyState === 'error' && mt.copyError}
        </span>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {privacyNote}
      </p>

      <Card>
        <CardContent className="flex flex-col gap-5 leading-relaxed [overflow-wrap:anywhere]">
          <div>
            <h3 className="text-lg font-semibold">{letter.title}</h3>
            <p className="mt-1">{letter.intro}</p>
            <p className="text-xs text-muted-foreground">{letter.updated}</p>
          </div>
          <div>
            <h4 className="font-semibold">{letter.stepsTitle}</h4>
            <ol className="mt-1.5 flex list-decimal flex-col gap-1 pl-5">
              {letter.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {letter.note}
            </p>
          </div>
          {letter.sections.map((section) => (
            <div key={section.id}>
              <h4 className="border-b pb-1 font-semibold">{section.title}</h4>
              <ul className="mt-2 flex flex-col gap-3">
                {section.items.map((item) => (
                  <li key={item.id}>
                    <div>
                      <span className="font-medium">{item.name}</span>
                      {item.facts.map((fact) => ` · ${fact}`)}
                    </div>
                    {item.lines.map((line) => (
                      <div
                        key={line}
                        className="whitespace-pre-line text-muted-foreground"
                      >
                        {line}
                      </div>
                    ))}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
