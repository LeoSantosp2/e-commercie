import 'server-only';

import { cache } from 'react';

import { listCategories } from '@/services/categories';
import { loadOrNull } from '@/utils/load-or-null';

/**
 * Uma única chamada por requisição, mesmo que várias partes da página usem as
 * categorias. `null` indica falha na API.
 */
export const loadCategories = cache(() =>
  loadOrNull(listCategories(), 'Falha ao carregar as categorias'),
);
