import { useState } from 'react';

/**
 * A API ainda não tem pedidos nem pagamento. Quando tiver, só este componente
 * precisa mudar.
 */
export function CheckoutButton() {
  const [isUnavailable, setIsUnavailable] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsUnavailable(true)}
        className="bg-accent text-accent-foreground h-[60px] rounded-full text-lg font-semibold"
      >
        Finalizar compra
      </button>
      <p role="status" className="font-medium">
        {isUnavailable &&
          'Ainda não é possível finalizar a compra. Suas peças continuam no carrinho.'}
      </p>
    </>
  );
}
