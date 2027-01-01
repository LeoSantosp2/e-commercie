import Link from 'next/link';
import { Suspense } from 'react';

import { HangingTag } from '@/components/hanging-tag';
import { Header } from '@/components/header';
import { LoadError } from '@/components/load-error';
import { ProductPhoto } from '@/components/product-photo';
import { listProductImages } from '@/services/products';
import { listAllReviews } from '@/services/reviews';
import { formatPrice } from '@/utils/format-price';
import { loadCategories } from '@/utils/load-categories';
import { loadOrNull } from '@/utils/load-or-null';
import { getWallColors } from '@/utils/wall-colors';

import { AddToCartForm } from './add-to-cart-form';
import { Gallery } from './gallery';
import { loadProduct } from './load-product';
import { loadReviewer } from './load-reviewer';
import { RatingLink } from './rating-link';
import { RelatedProducts } from './related-products';
import { toReviewItems } from './review-items';
import { ReviewsSection } from './reviews-section';

export async function ProductContainer({ id }: { id: string }) {
  // Fora do Suspense: depois que o envio começa, o status não pode virar 404
  const [product, images, categories, reviews, reviewer] = await Promise.all([
    loadProduct(id),
    loadOrNull(listProductImages(id), 'Falha ao carregar as imagens'),
    loadCategories(),
    loadOrNull(listAllReviews(id), 'Falha ao carregar as avaliações'),
    loadReviewer(id),
  ]);

  if (!product) {
    return (
      <LoadError message="Não foi possível carregar o produto agora. Tente novamente em instantes." />
    );
  }

  // Sem a categoria, a página segue com a primeira cor e um link genérico
  const categoryIndex =
    categories?.findIndex((item) => item.id === product.categoryId) ?? -1;
  const categoryName = categories?.[categoryIndex]?.name;

  // O id e o nome completo dos autores não podem chegar ao navegador
  const userId = reviewer.status === 'customer' ? reviewer.id : undefined;
  const reviewItems = reviews ? toReviewItems(reviews, userId) : undefined;

  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main
        className={`flex-1 overflow-hidden ${getWallColors(Math.max(categoryIndex, 0))}`}
      >
        <div className="px-gutter pt-3 pb-3.5">
          <Link
            href={`/categoria/${product.categoryId}`}
            className="inline-flex min-h-11 items-center gap-2 font-medium"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 5l-7 7 7 7" />
            </svg>
            {categoryName ?? 'Voltar para a categoria'}
          </Link>
        </div>
        <div className="h-2.5 bg-(--rail)" />
        <div className="px-gutter flex flex-col pb-16 min-[941px]:flex-row min-[941px]:justify-center min-[941px]:gap-[clamp(24px,4vw,64px)]">
          <section aria-label="Fotos" className="min-w-0 min-[941px]:flex-1">
            {images?.length ? (
              <Gallery images={images} productName={product.name} />
            ) : (
              <ProductPhoto className="max-w-[720px]" />
            )}
          </section>
          {/* Empilhada, a etiqueta ganha a própria arara */}
          <div className="-mx-gutter mt-7 h-2.5 bg-(--rail) min-[941px]:hidden" />
          <section
            aria-labelledby="product-name"
            className="mx-auto w-full max-w-[500px] min-[941px]:mx-0 min-[941px]:flex-none"
          >
            <HangingTag size="lg">
              <div className="flex flex-col gap-3">
                <h1
                  id="product-name"
                  className="text-title-sm font-semibold text-balance wrap-anywhere"
                >
                  {product.name}
                </h1>
                <p className="text-input wrap-anywhere whitespace-pre-line">
                  {product.description}
                </p>
                <RatingLink reviews={reviewItems} />
              </div>
              <p className="text-price-hero font-bold">
                {formatPrice(product.price)}
              </p>
              <AddToCartForm product={product} />
            </HangingTag>
          </section>
        </div>
        <ReviewsSection
          productId={product.id}
          reviews={reviewItems}
          reviewer={reviewer}
        />
        <Suspense>
          <RelatedProducts product={product} />
        </Suspense>
      </main>
    </div>
  );
}
