const whole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 });
const exact = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** $31.40, and $48 when there are no cents to show. */
export function money(cents: number): string {
  return cents % 100 === 0 ? whole.format(cents / 100) : exact.format(cents / 100);
}

/** Always with cents, for columns, totals and the running price. */
export function moneyExact(cents: number): string {
  return exact.format(cents / 100);
}

/** 20 cents, or $1.40 from a dollar up. */
export function smallMoney(cents: number): string {
  return cents < 100 ? `${cents} cents` : money(cents);
}
