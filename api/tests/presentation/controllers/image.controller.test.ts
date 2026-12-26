import { CreateUseCase } from '@/application/use-case/image/create.useCase';
import { DeleteUseCase } from '@/application/use-case/image/delete.useCase';
import { ListByProductUseCase } from '@/application/use-case/image/listByProduct.useCase';
import { UpdateUseCase } from '@/application/use-case/image/update.useCase';
import { ImageController } from '@/presentation/controllers/image.controller';

import { makeRequest, makeResponse } from '../../helpers/express';
import { IDS, makeImage } from '../../helpers/fixtures';
import { makeUseCase } from '../../helpers/use-case';

describe('ImageController', () => {
  const setup = () => {
    const listByProduct = makeUseCase<ListByProductUseCase>();
    const create = makeUseCase<CreateUseCase>();
    const update = makeUseCase<UpdateUseCase>();
    const remove = makeUseCase<DeleteUseCase>();
    const controller = new ImageController(
      listByProduct,
      create,
      update,
      remove,
    );

    return { controller, listByProduct, create, update, remove };
  };

  it('GET should answer with the images of the product', async () => {
    const { controller, listByProduct } = setup();
    const images = [makeImage()];
    listByProduct.execute.mockResolvedValue(images);
    const res = makeResponse();

    await controller.GET(
      makeRequest({ params: { productId: IDS.product } }),
      res,
    );

    expect(listByProduct.execute).toHaveBeenCalledWith(IDS.product);
    expect(res.json).toHaveBeenCalledWith(images);
  });

  it('POST should register the uploaded file names and answer 201', async () => {
    const { controller, create } = setup();
    const files = [{ filename: 'a.jpg' }, { filename: 'b.png' }];
    const res = makeResponse();

    await controller.POST(
      makeRequest({
        params: { productId: IDS.product },
        files: files as Express.Multer.File[],
      }),
      res,
    );

    expect(create.execute).toHaveBeenCalledWith(IDS.product, [
      'a.jpg',
      'b.png',
    ]);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      status: 'success',
      message: 'Imagens enviadas com sucesso',
    });
  });

  it('POST should pass an empty list when no file was uploaded', async () => {
    const { controller, create } = setup();

    await controller.POST(
      makeRequest({ params: { productId: IDS.product } }),
      makeResponse(),
    );

    expect(create.execute).toHaveBeenCalledWith(IDS.product, []);
  });

  it('PUT should update the image and answer 204', async () => {
    const { controller, update } = setup();
    const body = { position: 1, isPrimary: true };
    const res = makeResponse();

    await controller.PUT(makeRequest({ params: { id: IDS.image }, body }), res);

    expect(update.execute).toHaveBeenCalledWith(IDS.image, body);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });

  it('DELETE should delete the image and answer 204', async () => {
    const { controller, remove } = setup();
    const res = makeResponse();

    await controller.DELETE(makeRequest({ params: { id: IDS.image } }), res);

    expect(remove.execute).toHaveBeenCalledWith(IDS.image);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });
});
