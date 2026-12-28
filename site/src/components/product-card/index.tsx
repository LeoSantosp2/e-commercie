import Image from 'next/image';
import Link from 'next/link';

import type { ProductImage } from '@/types/image';
import type { Product } from '@/types/product';
import { formatPrice } from '@/utils/format-price';

interface ProductCardProps {
  product: Product;
  /** Sem imagem, a arara mostra um cabide vazio. */
  image?: ProductImage;
  /** Classe com a largura máxima da imagem. */
  imageWidth: string;
}

/**
 * Peça pendurada na arara. A cor da arara e da tábua vem da variável CSS
 * `--rail`, definida pela prateleira.
 */
export function ProductCard({ product, image, imageWidth }: ProductCardProps) {
  const isSoldOut = !product.stocks.some((stock) => stock.quantity > 0);

  return (
    <article className="relative flex h-full flex-col">
      <div className="h-2 bg-(--rail)" />
      <div
        className={`relative mx-auto aspect-[200/180] w-[92%] ${imageWidth}`}
      >
        {image ? (
          <Image
            src={`/uploads/${image.storageKey}`}
            // O nome do produto já está no link logo abaixo
            alt=""
            fill
            sizes="270px"
            className="object-cover"
          />
        ) : (
          <svg
            viewBox="0 0 200 180"
            fill="none"
            strokeWidth="5"
            strokeLinejoin="round"
            aria-hidden="true"
            className="stroke-hanger size-full"
          >
            <path d="M100 0v36M36 84l64-48 64 48z" />
          </svg>
        )}
      </div>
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
        {isSoldOut && <span className="text-sm font-semibold">Esgotado</span>}
      </div>
    </article>
  );
}
