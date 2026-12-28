import type { Metadata } from 'next';

import { ProductContainer } from '@/containers/product';
import { loadProduct } from '@/containers/product/load-product';

type Props = PageProps<'/produto/[id]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await loadProduct(id);

  // API fora do ar: ficam os metadados padrão do layout
  if (!product) return {};

  return { title: product.name, description: product.description };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;

  return <ProductContainer id={id} />;
}
