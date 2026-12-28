import 'server-only';

import type { Category } from '@/types/category';

import { api } from './api';

export function listCategories() {
  return api<Category[]>('/categories');
}

export function getCategory(id: string) {
  return api<Category>(`/categories/${encodeURIComponent(id)}`);
}
