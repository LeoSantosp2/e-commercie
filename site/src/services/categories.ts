import 'server-only';

import type { Category } from '@/types/category';

import { api } from './api';

/** Da mais antiga para a mais nova, já que a API não garante uma ordem. */
export async function listCategories() {
  const categories = await api<Category[]>('/categories');

  return categories.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function getCategory(id: string) {
  return api<Category>(`/categories/${encodeURIComponent(id)}`);
}
