const formatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const amountFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
});

/** Como `formatPrice`, sem o símbolo da moeda: `5990` vira `59,90`. */
export function formatAmount(cents: number) {
  return amountFormatter.format(cents / 100);
}

/** Formata um valor em centavos: `5990` vira `R$ 59,90`. */
export function formatPrice(cents: number) {
  return formatter.format(cents / 100);
}
