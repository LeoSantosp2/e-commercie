import 'server-only';

import { cache } from 'react';

import { listCategories } from '@/services/categories';
import { loadOrNull } from '@/utils/load-or-null';

/**
 * A lista já traz a categoria da página, então uma única chamada por requisição
 * atende ao título, às abas e à página. `null` indica falha na API.
 */
export const loadCategories = cache(() =>
  loadOrNull(listCategories(), 'Falha ao carregar as categorias'),
);
