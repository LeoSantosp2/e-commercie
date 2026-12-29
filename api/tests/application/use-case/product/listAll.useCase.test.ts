import { ListAllUseCase } from '@/application/use-case/product/listAll.useCase';
import { ProductFilters } from '@/domain/entities/product.entity';
import { BadRequestError, NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeCategory, makeProduct } from '../../../helpers/fixtures';
import {
  makeCategoryRepository,
  makeProductRepository,
} from '../../../helpers/mocks';

describe('product ListAllUseCase', () => {
  const setup = () => {
    const productRepository = makeProductRepository();
    const categoryRepository = makeCategoryRepository();
    const useCase = new ListAllUseCase(productRepository, categoryRepository);

    return { useCase, productRepository, categoryRepository };
  };

  it('should return the page and the total without filters', async () => {
    const { useCase, productRepository, categoryRepository } = setup();
    const products = [makeProduct()];
    const filters = { categoryId: '' };
    productRepository.listAll.mockResolvedValue([products, 1]);

    const result = await useCase.execute(0, 10, filters);

    expect(result).toEqual({ data: products, total: 1 });
    expect(categoryRepository.listOne).not.toHaveBeenCalled();
    expect(productRepository.listAll).toHaveBeenCalledWith(0, 10, filters);
  });

  it('should validate the category when filtering by it', async () => {
    const { useCase, productRepository, categoryRepository } = setup();
    const filters = { categoryId: IDS.category };
    categoryRepository.listOne.mockResolvedValue(makeCategory());
    productRepository.listAll.mockResolvedValue([[], 0]);

    const result = await useCase.execute(10, 5, filters);

    expect(result).toEqual({ data: [], total: 0 });
    expect(categoryRepository.listOne).toHaveBeenCalledWith(IDS.category);
    expect(productRepository.listAll).toHaveBeenCalledWith(10, 5, filters);
  });

  it('should throw NotFoundError when the filtered category does not exist', async () => {
    const { useCase, productRepository, categoryRepository } = setup();
    categoryRepository.listOne.mockResolvedValue(null);

    await expect(
      useCase.execute(0, 10, { categoryId: IDS.category }),
    ).rejects.toThrow(new NotFoundError('Categoria não encontrada'));
    expect(productRepository.listAll).not.toHaveBeenCalled();
  });

  it.each([
    [1.5, 10],
    [0, Number.NaN],
  ])(
    'should throw BadRequestError for skip=%p and limit=%p',
    async (skip, limit) => {
      const { useCase, productRepository } = setup();

      await expect(
        useCase.execute(skip, limit, { categoryId: '' }),
      ).rejects.toThrow(new BadRequestError('skip ou limit inválido'));
      expect(productRepository.listAll).not.toHaveBeenCalled();
    },
  );

  it.each<[string, Partial<ProductFilters>]>([
    ['size P', { size: 'P' }],
    ['size M', { size: 'M' }],
    ['size G', { size: 'G' }],
    ['size GG', { size: 'GG' }],
    ['only minPrice', { minPrice: 20000 }],
    ['only maxPrice', { maxPrice: 10000 }],
    ['a price range', { minPrice: 10000, maxPrice: 20000 }],
    ['equal prices', { minPrice: 10000, maxPrice: 10000 }],
    ['prices equal to 0', { minPrice: 0, maxPrice: 0 }],
    ['a name', { name: 'Camisa Polo' }],
    ['an accented name', { name: 'Cal\u00e7a' }],
    ['the highest price', { minPrice: 2147483647, maxPrice: 2147483647 }],
  ])('should forward the filters with %s', async (_, partial) => {
    const { useCase, productRepository, categoryRepository } = setup();
    const filters = { categoryId: '', ...partial };
    const products = [makeProduct()];
    productRepository.listAll.mockResolvedValue([products, 1]);

    await expect(useCase.execute(0, 10, filters)).resolves.toEqual({
      data: products,
      total: 1,
    });
    expect(productRepository.listAll.mock.calls).toStrictEqual([
      [0, 10, { categoryId: '', ...partial }],
    ]);
    expect(categoryRepository.listOne).not.toHaveBeenCalled();
  });

  it('should forward every filter combined with an existing category', async () => {
    const { useCase, productRepository, categoryRepository } = setup();
    const filters: ProductFilters = {
      categoryId: IDS.category,
      size: 'GG',
      minPrice: 10000,
      maxPrice: 20000,
      name: 'camisa',
    };
    categoryRepository.listOne.mockResolvedValue(makeCategory());
    productRepository.listAll.mockResolvedValue([[], 0]);

    await useCase.execute(0, 10, filters);

    expect(categoryRepository.listOne).toHaveBeenCalledWith(IDS.category);
    expect(productRepository.listAll.mock.calls).toStrictEqual([
      [
        0,
        10,
        {
          categoryId: IDS.category,
          size: 'GG',
          minPrice: 10000,
          maxPrice: 20000,
          name: 'camisa',
        },
      ],
    ]);
  });

  describe('invalid filters', () => {
    const expectBadRequest = async (
      filters: object,
      message: string,
      skip = 0,
    ) => {
      const { useCase, productRepository, categoryRepository } = setup();

      const error = await useCase
        .execute(skip, 10, {
          categoryId: IDS.category,
          ...filters,
        } as ProductFilters)
        .catch((reason: unknown) => reason);

      expect(error).toBeInstanceOf(BadRequestError);
      expect(error).toHaveProperty('message', message);
      expect(categoryRepository.listOne).not.toHaveBeenCalled();
      expect(productRepository.listAll).not.toHaveBeenCalled();
    };

    it.each([['XG'], ['p'], [''], [['P', 'M']], [['P']]])(
      'should throw BadRequestError for size=%j',
      async (size) => {
        await expectBadRequest({ size }, 'O tamanho deve ser P, M, G ou GG');
      },
    );

    describe.each(['minPrice', 'maxPrice'])('%s', (field) => {
      it.each([[NaN], [-1], [1.5], [2147483648], [Infinity]])(
        'should throw BadRequestError for %p',
        async (price) => {
          await expectBadRequest(
            { [field]: price },
            'minPrice ou maxPrice inválido',
          );
        },
      );
    });

    it('should throw BadRequestError when only one price of the range is invalid', async () => {
      const message = 'minPrice ou maxPrice inválido';

      await expectBadRequest({ minPrice: 100, maxPrice: NaN }, message);
      await expectBadRequest({ minPrice: NaN, maxPrice: 100 }, message);
    });

    it.each([
      [10001, 10000],
      [1, 0],
    ])(
      'should throw BadRequestError for minPrice=%p above maxPrice=%p',
      async (minPrice, maxPrice) => {
        await expectBadRequest(
          { minPrice, maxPrice },
          'minPrice não pode ser maior que maxPrice',
        );
      },
    );

    it.each([
      ['empty', ''],
      ['blank', '   '],
      ['a null character', '\0'],
      ['text with a null character', 'cami\0sa'],
      ['only an accent', '\u0301'],
      ['only accents and spaces', ' \u0301 '],
    ])('should throw BadRequestError when the name is %s', async (_, name) => {
      await expectBadRequest({ name }, 'name inválido');
    });

    it('should report the size and the prices before the name', async () => {
      await expectBadRequest(
        { size: 'XG', name: '' },
        'O tamanho deve ser P, M, G ou GG',
      );
      await expectBadRequest(
        { minPrice: NaN, name: '' },
        'minPrice ou maxPrice inválido',
      );
      await expectBadRequest(
        { minPrice: 2, maxPrice: 1, name: '' },
        'minPrice não pode ser maior que maxPrice',
      );
    });

    it('should report skip and limit before the filters', async () => {
      await expectBadRequest(
        { size: 'XG', minPrice: NaN, name: '' },
        'skip ou limit inválido',
        NaN,
      );
    });
  });
});
