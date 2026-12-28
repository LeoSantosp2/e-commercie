import Link from 'next/link';

export function EmptyCart() {
  return (
    <div className="flex flex-col items-center gap-2 px-5 pb-16 text-center">
      <svg
        viewBox="0 0 200 90"
        fill="none"
        strokeWidth="6"
        strokeLinejoin="round"
        aria-hidden="true"
        className="stroke-hanger w-[min(320px,90%)]"
      >
        <path d="M100 0v28M40 72l60-44 60 44z" />
      </svg>
      <p className="mt-3 mb-2 text-2xl font-semibold">
        Seu carrinho está vazio
      </p>
      <Link
        href="/"
        className="bg-accent text-accent-foreground inline-flex h-[52px] items-center rounded-full px-7 font-semibold"
      >
        Ver roupas
      </Link>
    </div>
  );
}
