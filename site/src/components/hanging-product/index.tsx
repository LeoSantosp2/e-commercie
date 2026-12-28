import Link from 'next/link';

import { ProductPhoto } from '@/components/product-photo';
import type { ProductWithImage } from '@/types/product';
import { formatPrice } from '@/utils/format-price';
import { isSoldOut } from '@/utils/is-sold-out';

/**
 * Peça pendurada com o preço em uma etiqueta. O pseudo-elemento desenha a arara
 * da linha, larga o bastante para sair pela borda da página, que a corta.
 */
export function HangingProduct({ product, image }: ProductWithImage) {
  return (
    <article className="relative flex h-full flex-col items-center px-2 pb-[42px] text-center before:absolute before:-top-2.5 before:-left-12 min-[821px]:before:-left-4 before:h-2.5 before:w-[3000px] before:bg-(--rail)">
      <ProductPhoto image={image} className="w-full max-w-[290px]" />
      <Link
        href={`/produto/${product.id}`}
        className="mt-[18px] leading-[1.35] font-medium after:absolute after:inset-0"
      >
        {product.name}
      </Link>
      <span className="bg-field text-price mt-2.5 inline-flex items-center gap-2.5 py-[11px] pr-4 pl-[18px] leading-none font-bold [clip-path:polygon(14px_0,100%_0,100%_100%,14px_100%,0_calc(100%-13px),0_13px)]">
        <span className="size-2 rounded-full bg-(--rail)" />
        {formatPrice(product.price)}
      </span>
      {isSoldOut(product) && (
        <span className="mt-1.5 text-sm font-semibold">Esgotado</span>
      )}
    </article>
  );
}
