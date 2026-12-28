import Link from 'next/link';

import { ProductPhoto } from '@/components/product-photo';
import type { ProductWithImage } from '@/types/product';
import { formatPrice } from '@/utils/format-price';
import { isSoldOut } from '@/utils/is-sold-out';

interface ProductCardProps extends ProductWithImage {
  /** Classe com a largura máxima da imagem. */
  imageWidth: string;
}

/**
 * Peça pendurada na arara. A cor da arara e da tábua vem da variável CSS
 * `--rail`, definida pela prateleira.
 */
export function ProductCard({ product, image, imageWidth }: ProductCardProps) {
  return (
    <article className="relative flex h-full flex-col">
      <div className="h-2 bg-(--rail)" />
      <ProductPhoto image={image} className={`w-[92%] ${imageWidth}`} />
      <div className="h-3.5 bg-(--rail)" />
      <div className="flex min-h-[118px] flex-col gap-0.5 px-4 pt-4 pb-5 text-center">
        <Link
          href={`/produto/${product.id}`}
          className="leading-[1.35] font-medium after:absolute after:inset-0"
        >
          {product.name}
        </Link>
        <span className="text-price font-bold">
          {formatPrice(product.price)}
        </span>
        {isSoldOut(product) && (
          <span className="text-sm font-semibold">Esgotado</span>
        )}
      </div>
    </article>
  );
}
