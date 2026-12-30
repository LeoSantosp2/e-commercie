'use client';

import { ProductListErrorContainer } from '@/containers/admin-products/product-list-error';

export default function AdminProductsError({ reset }: { reset: () => void }) {
  return <ProductListErrorContainer reset={reset} />;
}
