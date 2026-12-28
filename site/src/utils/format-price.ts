const formatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

/** Formata um valor em centavos: `5990` vira `R$ 59,90`. */
export function formatPrice(cents: number) {
  return formatter.format(cents / 100);
}
