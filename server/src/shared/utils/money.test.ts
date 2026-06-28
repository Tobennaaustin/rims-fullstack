import { money, applyVat } from '@/shared/utils/money';

describe('money()', () => {
  it('rounds to two decimal places', () => {
    expect(money(10)).toBe(10);
    expect(money(10.005)).toBe(10.01);
    expect(money(10.004)).toBe(10);
    expect(money(0.1 + 0.2)).toBe(0.3); // float-drift guard
  });

  it('handles multiplication results cleanly', () => {
    expect(money(19.99 * 3)).toBe(59.97);
  });
});

describe('applyVat()', () => {
  it('computes 7.5% VAT and gross total', () => {
    const { vatAmount, totalAmount } = applyVat(1000, 0.075);
    expect(vatAmount).toBe(75);
    expect(totalAmount).toBe(1075);
  });

  it('rounds VAT to two decimals', () => {
    const { vatAmount, totalAmount } = applyVat(333.33, 0.075);
    expect(vatAmount).toBe(25);
    expect(totalAmount).toBe(358.33);
  });

  it('supports a zero rate', () => {
    const { vatAmount, totalAmount } = applyVat(500, 0);
    expect(vatAmount).toBe(0);
    expect(totalAmount).toBe(500);
  });
});
