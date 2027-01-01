'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { ApiError } from '@/services/api';
import { createReview, deleteReview, updateReview } from '@/services/reviews';
import type { NewReview } from '@/types/review';
import {
  getFormErrors,
  hasErrors,
  type FormFailure,
  type FormResult,
} from '@/utils/form-fields';
import { isUuid } from '@/utils/is-uuid';
import { buildAccessPath } from '@/utils/login-destination';
import { endSession } from '@/utils/session';
import { toFormFailure } from '@/utils/to-form-failure';
import { requireUser } from '@/utils/user-access';

import { readReview, REVIEW_FIELDS } from './review-fields';

/** Os três últimos indicam que a tela estava desatualizada. */
export type ReviewResult =
  | FormResult
  /** O produto já foi avaliado em outra aba ou aparelho. */
  | { status: 'already-reviewed' }
  /** A avaliação ou o produto foi excluído. */
  | { status: 'not-found' }
  /** A conta aberta não é de um cliente ou não é a do autor. */
  | { status: 'forbidden'; message: string };

const OUTDATED_STATUSES = [403, 404, 409];

/**
 * Qualquer pessoa pode chamar uma Server Action, então nada roda antes de
 * confirmar que há um usuário. A API confirma o resto: que ele é cliente e autor
 * da avaliação. As falhas dela viram um resultado, para o formulário manter o
 * que foi digitado. `operation` devolve a falha da validação, se houver.
 */
async function runAsReviewer(
  productId: unknown,
  operation: (accessToken: string) => Promise<FormFailure | void>,
  failure: string,
): Promise<ReviewResult> {
  const productPath = isUuid(productId)
    ? (`/produto/${productId}` as const)
    : undefined;

  try {
    const { accessToken } = await requireUser(productPath);
    if (!productPath) return { status: 'not-found' };

    const invalid = await operation(accessToken);
    if (invalid) return invalid;

    revalidatePath(productPath);
    return { status: 'success' };
  } catch (error) {
    if (error instanceof ApiError) {
      // Com os cookies de uma sessão recusada, o proxy não abriria o login
      if (error.status === 401) {
        await endSession();
        redirect(buildAccessPath('/login', productPath));
      }

      if (productPath && OUTDATED_STATUSES.includes(error.status)) {
        revalidatePath(productPath);
      }
      if (error.status === 403) {
        return { status: 'forbidden', message: error.message };
      }
      if (error.status === 404) return { status: 'not-found' };
      if (error.status === 409) return { status: 'already-reviewed' };
    }

    return toFormFailure(error, REVIEW_FIELDS, failure);
  }
}

async function saveReview(
  input: unknown,
  save: (review: NewReview) => Promise<void>,
): Promise<FormFailure | void> {
  const review = readReview(input);
  const errors = getFormErrors(REVIEW_FIELDS, review);
  if (hasErrors(errors)) return { status: 'invalid', errors };

  await save(review);
}

function assertReviewId(id: unknown): asserts id is string {
  if (!isUuid(id)) throw new ApiError(404, 'Avaliação não encontrada');
}

export async function addReview(
  productId: unknown,
  input: unknown,
): Promise<ReviewResult> {
  return runAsReviewer(
    productId,
    (accessToken) =>
      saveReview(input, (review) =>
        // `runAsReviewer` já conferiu o id
        createReview(productId as string, review, accessToken),
      ),
    'Falha ao enviar a avaliação',
  );
}

export async function editReview(
  productId: unknown,
  id: unknown,
  input: unknown,
): Promise<ReviewResult> {
  return runAsReviewer(
    productId,
    (accessToken) =>
      saveReview(input, async (review) => {
        assertReviewId(id);
        await updateReview(id, review, accessToken);
      }),
    'Falha ao atualizar a avaliação',
  );
}

export async function removeReview(
  productId: unknown,
  id: unknown,
): Promise<ReviewResult> {
  return runAsReviewer(
    productId,
    async (accessToken) => {
      assertReviewId(id);
      await deleteReview(id, accessToken);
    },
    'Falha ao excluir a avaliação',
  );
}
