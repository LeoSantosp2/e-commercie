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

// Só para funcionários. A API não documenta uma recusa a nomes repetidos

export async function createCategory(name: string, accessToken?: string) {
  await api('/categories', { method: 'POST', body: { name }, accessToken });
}

export function updateCategory(id: string, name: string, accessToken?: string) {
  return api<void>(`/categories/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: { name },
    accessToken,
  });
}

/** Falha com 400 se a categoria tiver produtos. */
export function deleteCategory(id: string, accessToken?: string) {
  return api<void>(`/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    accessToken,
  });
}
