import {
  MAX_INTEGER,
  ProductRepository,
  ProductFilters,
  SIZES,
  removeAccents,
} from '@/domain/entities/product.entity';
import { CategoryRepository } from '@/domain/entities/category.entity';

import { BadRequestError, NotFoundError } from '@/domain/errors/app.error';

const isValidPrice = (price: number) =>
  Number.isInteger(price) && price >= 0 && price <= MAX_INTEGER;

export class ListAllUseCase {
  constructor(
    protected readonly productRepository: ProductRepository,
    protected readonly categoryRepository: CategoryRepository,
  ) {}

  async execute(skip: number, limit: number, filters: ProductFilters) {
    if (!Number.isInteger(skip) || !Number.isInteger(limit)) {
      throw new BadRequestError('skip ou limit inválido');
    }

    const { size, minPrice, maxPrice, name } = filters;

    if (size !== undefined && !SIZES.includes(size)) {
      throw new BadRequestError('O tamanho deve ser P, M, G ou GG');
    }

    if (
      (minPrice !== undefined && !isValidPrice(minPrice)) ||
      (maxPrice !== undefined && !isValidPrice(maxPrice))
    ) {
      throw new BadRequestError('minPrice ou maxPrice inválido');
    }

    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice > maxPrice
    ) {
      throw new BadRequestError('minPrice não pode ser maior que maxPrice');
    }

    // A busca ignora acentos: um nome só com eles equivale a um nome vazio.
    // O PostgreSQL não aceita o caractere nulo em textos
    if (
      name !== undefined &&
      (!removeAccents(name).trim() || name.includes('\0'))
    ) {
      throw new BadRequestError('name inválido');
    }

    if (filters.categoryId) {
      const category = await this.categoryRepository.listOne(
        filters.categoryId,
      );

      if (!category) {
        throw new NotFoundError('Categoria não encontrada');
      }
    }

    const data = await this.productRepository.listAll(skip, limit, filters);

    return {
      data: data[0],
      total: data[1],
    };
  }
}
