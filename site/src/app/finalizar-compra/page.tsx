import type { Metadata } from 'next';

import { CheckoutContainer } from '@/containers/checkout';

export const metadata: Metadata = { title: 'Entrega e pagamento' };

export default function CheckoutPage() {
  return <CheckoutContainer />;
}
