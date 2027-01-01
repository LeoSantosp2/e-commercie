import { Header } from '@/components/header';
import { LoadError } from '@/components/load-error';
import { Notice } from '@/components/notice';
import { loadCustomer } from '@/utils/load-customer';
import { loadOrNull } from '@/utils/load-or-null';
import { getWallColors } from '@/utils/wall-colors';

import { Checkout } from './checkout';
import { CheckoutHeading } from './checkout-heading';

export async function CheckoutContainer() {
  const result = await loadOrNull(
    loadCustomer('/finalizar-compra'),
    'Falha ao carregar os endereços de entrega',
  );

  if (!result) {
    return (
      <LoadError message="Não foi possível carregar seus endereços agora. Suas peças continuam no carrinho." />
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className={`flex-1 overflow-hidden ${getWallColors(1)}`}>
        {result.customer ? (
          <Checkout addresses={result.customer.addresses} />
        ) : (
          <>
            <CheckoutHeading />
            <div className="px-gutter">
              <Notice message="Sua conta não tem um cadastro de cliente, então não é possível comprar com ela." />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
