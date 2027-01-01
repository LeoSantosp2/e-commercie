import { CreateUseCase } from '@/application/use-case/review/create.useCase';
import { DeleteUseCase } from '@/application/use-case/review/delete.useCase';
import { ListByProductUseCase } from '@/application/use-case/review/listByProduct.useCase';
import { UpdateUseCase } from '@/application/use-case/review/update.useCase';
import { ReviewController } from '@/presentation/controllers/review.controller';

import { makeRequest, makeResponse } from '../../helpers/express';
import { IDS, makeReview } from '../../helpers/fixtures';
import { makeUseCase } from '../../helpers/use-case';

describe('ReviewController', () => {
  const user = { id: IDS.customer };
  const body = { rating: 5, comment: 'Produto excelente' };

  const setup = () => {
    const listByProduct = makeUseCase<ListByProductUseCase>();
    const create = makeUseCase<CreateUseCase>();
    const update = makeUseCase<UpdateUseCase>();
    const remove = makeUseCase<DeleteUseCase>();
    const controller = new ReviewController(
      listByProduct,
      create,
      update,
      remove,
    );

    return { controller, listByProduct, create, update, remove };
  };

  it('GET should convert the pagination and answer with the page', async () => {
    const { controller, listByProduct } = setup();
    const page = { data: [makeReview()], total: 1 };
    listByProduct.execute.mockResolvedValue(page);
    const res = makeResponse();

    await controller.GET(
      makeRequest({
        params: { productId: IDS.product },
        query: { skip: '10', limit: '5' },
      }),
      res,
    );

    expect(listByProduct.execute).toHaveBeenCalledWith(IDS.product, 10, 5);
    expect(res.json).toHaveBeenCalledWith(page);
  });

  it('GET should pass NaN when the pagination is missing', async () => {
    const { controller, listByProduct } = setup();

    await controller.GET(
      makeRequest({ params: { productId: IDS.product } }),
      makeResponse(),
    );

    expect(listByProduct.execute).toHaveBeenCalledWith(IDS.product, NaN, NaN);
  });

  it('POST should create the review of the authenticated user and answer 201', async () => {
    const { controller, create } = setup();
    const res = makeResponse();

    await controller.POST(
      makeRequest({ params: { productId: IDS.product }, body, user }),
      res,
    );

    expect(create.execute).toHaveBeenCalledWith(
      IDS.product,
      IDS.customer,
      body,
    );
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      status: 'success',
      message: 'Avaliação criada com sucesso',
    });
  });

  it('PUT should update the review as the authenticated user and answer 204', async () => {
    const { controller, update } = setup();
    const res = makeResponse();

    await controller.PUT(
      makeRequest({ params: { id: IDS.review }, body, user }),
      res,
    );

    expect(update.execute).toHaveBeenCalledWith(IDS.review, IDS.customer, body);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });

  it('DELETE should delete the review as the authenticated user and answer 204', async () => {
    const { controller, remove } = setup();
    const res = makeResponse();

    await controller.DELETE(
      makeRequest({ params: { id: IDS.review }, user }),
      res,
    );

    expect(remove.execute).toHaveBeenCalledWith(IDS.review, IDS.customer);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });
});
