import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { CategoryContainer } from '@/containers/category';
import { loadCategories } from '@/containers/category/load-categories';

type Props = PageProps<'/categoria/[id]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const categories = await loadCategories();

  // API fora do ar: fica o título padrão do layout
  if (!categories) return {};

  const category = categories.find((item) => item.id === id);

  if (!category) notFound();

  return { title: category.name };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { id } = await params;

  return <CategoryContainer id={id} searchParams={await searchParams} />;
}
