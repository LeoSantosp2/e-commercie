export interface ShippingOption {
  name: string;
  /** Prazo em dias úteis. */
  days: number;
  /** Em centavos. */
  price: number;
}

/** Valores de exemplo, do design: a API não tem frete. A tela avisa isso. */
export const SHIPPING_OPTIONS: ShippingOption[] = [
  { name: 'Econômica', days: 8, price: 1990 },
  { name: 'Expressa', days: 3, price: 3490 },
];
