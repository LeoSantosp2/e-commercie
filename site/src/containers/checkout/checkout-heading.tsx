export const CHECKOUT_TITLE_ID = 'checkout-title';

export function CheckoutHeading({ children }: { children?: React.ReactNode }) {
  return (
    <div className="px-gutter flex flex-col items-start gap-4 pt-[clamp(20px,2.5vw,36px)] pb-6">
      <h1
        id={CHECKOUT_TITLE_ID}
        tabIndex={-1}
        className="text-title-xl font-semibold wrap-anywhere"
      >
        Entrega e pagamento
      </h1>
      {children}
    </div>
  );
}
