import { DeleteUseCase } from '@/application/use-case/review/delete.useCase';
import { ForbiddenError, NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeReview } from '../../../helpers/fixtures';
import {
  makeEmployeeRepository,
  makeReviewRepository,
} from '../../../helpers/mocks';

describe('review DeleteUseCase', () => {
  const setup = () => {
    const reviewRepository = makeReviewRepository();
    const employeeRepository = makeEmployeeRepository();
    const useCase = new DeleteUseCase(reviewRepository, employeeRepository);

    return { useCase, reviewRepository, employeeRepository };
  };

  it('should delete the review of its author without checking for an employee', async () => {
    const { useCase, reviewRepository, employeeRepository } = setup();
    reviewRepository.listOne.mockResolvedValue(makeReview());

    await useCase.execute(IDS.review, IDS.customer);

    expect(reviewRepository.listOne).toHaveBeenCalledWith(IDS.review);
    expect(reviewRepository.delete).toHaveBeenCalledWith(IDS.review);
    expect(employeeRepository.existsById).not.toHaveBeenCalled();
  });

  it('should let an employee delete the review of any customer', async () => {
    const { useCase, reviewRepository, employeeRepository } = setup();
    reviewRepository.listOne.mockResolvedValue(makeReview());
    employeeRepository.existsById.mockResolvedValue(true);

    await useCase.execute(IDS.review, IDS.employee);

    expect(employeeRepository.existsById).toHaveBeenCalledWith(IDS.employee);
    expect(reviewRepository.delete).toHaveBeenCalledWith(IDS.review);
  });

  it('should throw ForbiddenError when the user is neither the author nor an employee', async () => {
    const { useCase, reviewRepository, employeeRepository } = setup();
    reviewRepository.listOne.mockResolvedValue(makeReview());
    employeeRepository.existsById.mockResolvedValue(false);

    await expect(useCase.execute(IDS.review, IDS.user)).rejects.toThrow(
      new ForbiddenError('Acesso negado'),
    );
    expect(reviewRepository.delete).not.toHaveBeenCalled();
  });

  it('should throw NotFoundError when the review does not exist', async () => {
    const { useCase, reviewRepository, employeeRepository } = setup();
    reviewRepository.listOne.mockResolvedValue(null);
    employeeRepository.existsById.mockResolvedValue(true);

    await expect(useCase.execute(IDS.review, IDS.employee)).rejects.toThrow(
      new NotFoundError('Avaliação não encontrada'),
    );
    expect(reviewRepository.delete).not.toHaveBeenCalled();
  });
});
