import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';

import { cleanMoney, formatMoney, MoneyInput } from './money-input';

describe('formatMoney', () => {
  it('adds thousands separators', () => {
    expect(formatMoney('605660')).toBe('605,660');
    expect(formatMoney('1234567.5')).toBe('1,234,567.5');
    expect(formatMoney('')).toBe('');
  });
});

describe('cleanMoney', () => {
  it('keeps digits and one point with at most 2 decimals', () => {
    expect(cleanMoney('12,345.678')).toBe('12345.67');
    expect(cleanMoney('1.2.3')).toBe('1.23');
    expect(cleanMoney('007')).toBe('7');
    expect(cleanMoney('abc')).toBe('');
  });
});

describe('MoneyInput', () => {
  const Harness = () => {
    const [value, setValue] = useState('');
    return (
      <>
        <MoneyInput
          aria-label="amount"
          value={value}
          onValueChange={setValue}
        />
        <output>{value}</output>
      </>
    );
  };

  it('shows commas but reports the plain number', () => {
    render(<Harness />);
    const input = screen.getByLabelText('amount') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '20203.5' } });
    expect(input.value).toBe('20,203.5');
    expect(screen.getByRole('status')).toHaveTextContent('20203.5');
  });
});
