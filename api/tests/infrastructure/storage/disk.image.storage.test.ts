import { rm } from 'node:fs/promises';
import path from 'node:path';

import { UPLOADS_DIR } from '@/infrastructure/config/multer';
import { DiskImageStorage } from '@/infrastructure/storage/disk.image.storage';

jest.mock('node:fs/promises', () => ({ rm: jest.fn() }));

const rmMock = rm as jest.MockedFunction<typeof rm>;

describe('DiskImageStorage', () => {
  const storage = new DiskImageStorage();

  it('should remove every file from the uploads folder', async () => {
    rmMock.mockResolvedValue(undefined);

    await storage.delete(['a.jpg', 'b.png']);

    expect(rmMock).toHaveBeenCalledTimes(2);
    expect(rmMock).toHaveBeenCalledWith(path.join(UPLOADS_DIR, 'a.jpg'), {
      force: true,
    });
    expect(rmMock).toHaveBeenCalledWith(path.join(UPLOADS_DIR, 'b.png'), {
      force: true,
    });
  });

  it('should do nothing for an empty list', async () => {
    await storage.delete([]);

    expect(rmMock).not.toHaveBeenCalled();
  });

  it('should log a failure and keep removing the other files', async () => {
    const failure = new Error('EPERM');
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    rmMock.mockRejectedValueOnce(failure).mockResolvedValueOnce(undefined);

    await expect(storage.delete(['a.jpg', 'b.png'])).resolves.toBeUndefined();

    expect(rmMock).toHaveBeenCalledTimes(2);
    expect(consoleError).toHaveBeenCalledWith(
      'Erro ao remover o arquivo a.jpg',
      failure,
    );
  });
});
