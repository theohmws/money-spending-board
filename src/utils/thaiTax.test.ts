import {
  bracketBreakdown,
  calculateThaiTax,
  isDeductionAvailable,
  progressiveTax,
  roomLeft,
  TAX_RULES,
} from '@/utils/thaiTax';

const rules = TAX_RULES[2569]!;

describe('progressiveTax', () => {
  it('is zero up to 150,000', () => {
    expect(progressiveTax(150_000, rules.brackets).tax).toBe(0);
  });

  it('sums each bracket', () => {
    // 150k*5% + 200k*10% + 100k*15% = 7,500 + 20,000 + 15,000
    expect(progressiveTax(600_000, rules.brackets)).toEqual({
      tax: 42_500,
      marginalRate: 0.15,
    });
  });

  it('uses 35% above 5,000,000', () => {
    expect(progressiveTax(6_000_000, rules.brackets).marginalRate).toBe(0.35);
  });
});

describe('bracketBreakdown', () => {
  it('fills brackets in order and marks the current one', () => {
    const b = bracketBreakdown(420_000, rules.brackets);
    expect(b.currentIndex).toBe(2);
    expect(b.rows.map((r) => r.status).slice(0, 4)).toEqual([
      'full',
      'full',
      'current',
      'empty',
    ]);
    expect(b.rows.map((r) => r.amount).slice(0, 4)).toEqual([
      150_000, 150_000, 120_000, 0,
    ]);
    expect(b.rows.map((r) => r.tax).slice(0, 3)).toEqual([0, 7_500, 12_000]);
    expect(b.toNextBracket).toBe(80_000);
    expect(b.toLowerBracket).toBe(120_000);
  });

  it('adds up to the same tax as progressiveTax', () => {
    [0, 99_999.5, 300_000, 640_321.75, 1_234_567, 6_000_000].forEach((net) => {
      const total = bracketBreakdown(net, rules.brackets).rows.reduce(
        (sum, r) => sum + r.amount * r.rate,
        0
      );
      expect(Math.round(total * 100) / 100).toBeCloseTo(
        progressiveTax(net, rules.brackets).tax,
        2
      );
    });
  });

  it('keeps net income on a limit in the lower bracket', () => {
    const b = bracketBreakdown(300_000, rules.brackets);
    expect(b.currentIndex).toBe(1);
    expect(b.toNextBracket).toBe(0);
    expect(b.rows[2]!.status).toBe('empty');
  });

  it('starts in the first bracket with nothing to drop to', () => {
    const b = bracketBreakdown(0, rules.brackets);
    expect(b.currentIndex).toBe(0);
    expect(b.rows[0]!.status).toBe('current');
    expect(b.toLowerBracket).toBeNull();
    expect(b.toNextBracket).toBe(150_000);
  });

  it('has no next bracket at the top', () => {
    const b = bracketBreakdown(6_000_000, rules.brackets);
    expect(b.currentIndex).toBe(7);
    expect(b.toNextBracket).toBeNull();
    expect(b.rows[7]!.amount).toBe(1_000_000);
  });
});

describe('calculateThaiTax', () => {
  it('handles a plain salary with only the automatic deductions', () => {
    const r = calculateThaiTax(
      { annualIncome: 600_000, deductions: {} },
      rules
    );
    expect(r.expense).toBe(100_000);
    expect(r.netIncome).toBe(440_000);
    // 7,500 + 140k*10%
    expect(r.tax).toBe(21_500);
  });

  it('caps RMF at 30% of income and the retirement group at 500k', () => {
    const r = calculateThaiTax(
      {
        annualIncome: 3_000_000,
        deductions: { providentFund: 450_000, rmf: 500_000 },
      },
      rules
    );
    expect(r.allowances.providentFund).toBe(450_000);
    expect(r.allowances.rmf).toBe(50_000);
  });

  it('keeps life + health insurance within 100k combined', () => {
    const r = calculateThaiTax(
      {
        annualIncome: 1_000_000,
        deductions: { lifeInsurance: 90_000, healthInsurance: 25_000 },
      },
      rules
    );
    expect(r.allowances.lifeInsurance + r.allowances.healthInsurance).toBe(
      100_000
    );
  });

  it('limits donations to 10% of income after other deductions', () => {
    const r = calculateThaiTax(
      { annualIncome: 400_000, deductions: { donation: 100_000 } },
      rules
    );
    // 400k - 100k expense - 60k personal = 240k -> 24k
    expect(r.allowances.donation).toBe(24_000);
  });

  it('reports refund vs tax owed from withholding', () => {
    const r = calculateThaiTax(
      { annualIncome: 600_000, deductions: {}, withheld: 25_000 },
      rules
    );
    expect(r.refund).toBe(3_500);
  });

  it('never goes below zero', () => {
    const r = calculateThaiTax(
      { annualIncome: 100_000, deductions: {} },
      rules
    );
    expect(r.netIncome).toBe(0);
    expect(r.tax).toBe(0);
  });
});

describe('roomLeft', () => {
  it('shows what can still be bought before hitting the cap', () => {
    const r = calculateThaiTax(
      { annualIncome: 1_000_000, deductions: { rmf: 100_000 } },
      rules
    );
    // RMF cap = 30% of 1M = 300k
    expect(roomLeft('rmf', r, rules)).toBe(200_000);
  });

  it('respects the shared 500k retirement ceiling', () => {
    const r = calculateThaiTax(
      { annualIncome: 3_000_000, deductions: { providentFund: 450_000 } },
      rules
    );
    expect(roomLeft('rmf', r, rules)).toBe(50_000);
  });

  it('respects the shared life + health ceiling', () => {
    const r = calculateThaiTax(
      { annualIncome: 1_000_000, deductions: { lifeInsurance: 90_000 } },
      rules
    );
    expect(roomLeft('healthInsurance', r, rules)).toBe(10_000);
  });

  it('has no cap for head-count allowances', () => {
    const r = calculateThaiTax({ annualIncome: 1, deductions: {} }, rules);
    expect(roomLeft('children', r, rules)).toBeNull();
  });
});

describe('year-specific rules', () => {
  it('has rules for 2567, 2568 and 2569', () => {
    expect(Object.keys(TAX_RULES)).toEqual(['2567', '2568', '2569']);
  });

  it('only offers each one-off measure in its own year', () => {
    const r67 = TAX_RULES[2567]!;
    const r68 = TAX_RULES[2568]!;
    expect(isDeductionAvailable('ssf', r67)).toBe(true);
    expect(isDeductionAvailable('ssf', r68)).toBe(false);
    expect(isDeductionAvailable('easyEReceipt', r68)).toBe(true);
    expect(isDeductionAvailable('easyEReceipt', rules)).toBe(false);
    expect(isDeductionAvailable('solarRooftop', r68)).toBe(false);
    expect(isDeductionAvailable('solarRooftop', rules)).toBe(true);
  });

  it('ignores an item that is not deductible that year', () => {
    const r = calculateThaiTax(
      { annualIncome: 600_000, deductions: { easyEReceipt: 50_000 } },
      rules
    );
    expect(r.allowances.easyEReceipt).toBe(0);
  });

  it('applies Easy E-Receipt and the 9,000 social security cap in 2568', () => {
    const r = calculateThaiTax(
      {
        annualIncome: 600_000,
        deductions: { easyEReceipt: 60_000, socialSecurity: 10_500 },
      },
      TAX_RULES[2568]!
    );
    expect(r.allowances.easyEReceipt).toBe(50_000);
    expect(r.allowances.socialSecurity).toBe(9_000);
  });

  it('counts SSF inside the 500k retirement ceiling in 2567', () => {
    const r = calculateThaiTax(
      {
        annualIncome: 3_000_000,
        deductions: { providentFund: 450_000, ssf: 200_000 },
      },
      TAX_RULES[2567]!
    );
    expect(r.allowances.ssf).toBe(50_000);
  });
});
