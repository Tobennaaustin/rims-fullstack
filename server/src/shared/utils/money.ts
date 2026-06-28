/** Round a monetary value to exactly two decimal places, avoiding float drift. */
export function money(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Compute VAT amount and gross total from a net subtotal and a VAT rate. */
export function applyVat(subTotal: number, vatRate: number): { vatAmount: number; totalAmount: number } {
  const vatAmount = money(subTotal * vatRate);
  const totalAmount = money(subTotal + vatAmount);
  return { vatAmount, totalAmount };
}
