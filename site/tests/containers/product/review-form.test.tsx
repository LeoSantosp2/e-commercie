import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addReview,
  editReview,
  type ReviewResult,
} from '@/containers/product/actions';
import { ReviewForm } from '@/containers/product/review-form';

import { createDeferred } from '../../helpers/deferred';
import { buildReviewItem, uuid } from '../../helpers/factories';
import {
  getToasts,
  getToastTexts,
  renderWithToaster,
} from '../../helpers/toast';

vi.mock('@/containers/product/actions');

const PRODUCT_ID = uuid(1);
const RATING_ERROR = 'Escolha uma nota de 1 a 5 estrelas.';
const EMPTY_ERROR = 'Escreva um comentário.';
const LENGTH_ERROR = 'Reduza o comentário para até 500 caracteres.';

const callbacks = {
  onSave: vi.fn(),
  onConflict: vi.fn(),
  onNotFound: vi.fn(),
  onForbidden: vi.fn(),
};

const renderForm = (
  props: Partial<React.ComponentProps<typeof ReviewForm>> = {},
) =>
  renderWithToaster(
    <ReviewForm productId={PRODUCT_ID} {...callbacks} {...props} />,
  );

const getRating = () => screen.getByRole('radiogroup', { name: 'Sua nota' });
const getStar = (name: string) => screen.getByRole('radio', { name });
const getComment = () => screen.getByRole('textbox', { name: 'Comentário' });
const getButton = (name: string) => screen.getByRole('button', { name });
const submit = () => userEvent.click(getButton('Enviar avaliação'));

async function fillIn(comment = 'Tecido macio') {
  await userEvent.click(getStar('4 estrelas'));
  await userEvent.type(getComment(), comment);
}

/** Colar é imediato. Digitar centenas de letras deixaria o teste lento. */
async function paste(text: string) {
  await userEvent.click(getComment());
  await userEvent.paste(text);
}

function expectNothingSent() {
  expect(addReview).not.toHaveBeenCalled();
  expect(editReview).not.toHaveBeenCalled();
}

beforeEach(() => {
  vi.mocked(addReview).mockResolvedValue({ status: 'success' });
  vi.mocked(editReview).mockResolvedValue({ status: 'success' });
});

describe('new review', () => {
  it('should start empty, without errors or stealing the focus', () => {
    renderForm();

    expect(
      screen.getByRole('form', { name: 'Avalie esta peça' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    screen
      .getAllByRole('radio')
      .forEach((star) => expect(star).not.toBeChecked());
    expect(screen.getByText('Escolha de 1 a 5')).toBeInTheDocument();
    expect(getComment()).toHaveValue('');
    expect(getComment()).toBeRequired();
    expect(getComment()).toHaveAccessibleDescription(/^0 de 500\s*$/);
    expect(getRating()).toHaveAttribute('aria-invalid', 'false');
    expect(document.body).toHaveFocus();
    expect(
      screen.queryByRole('button', { name: 'Cancelar' }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ['1 estrela', 'Muito ruim'],
    ['2 estrelas', 'Ruim'],
    ['3 estrelas', 'Regular'],
    ['4 estrelas', 'Boa'],
    ['5 estrelas', 'Muito boa'],
  ])('should describe %s as "%s"', async (star, text) => {
    renderForm();

    await userEvent.click(getStar(star));

    expect(getStar(star)).toBeChecked();
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('should send the review once, without outer spaces', async () => {
    renderForm();
    await fillIn('  Tecido macio ');

    await submit();

    await waitFor(() =>
      expect(getToastTexts()).toEqual(['Avaliação enviada. Obrigado!']),
    );
    expect(addReview).toHaveBeenCalledExactlyOnceWith(PRODUCT_ID, {
      rating: 4,
      comment: 'Tecido macio',
    });
    expect(editReview).not.toHaveBeenCalled();
    expect(callbacks.onSave).toHaveBeenCalledTimes(1);
  });

  it('should be usable with only the keyboard', async () => {
    renderForm();

    await userEvent.tab();
    await userEvent.keyboard(' {ArrowRight}{ArrowRight}');
    expect(getStar('3 estrelas')).toBeChecked();
    await userEvent.tab();
    await userEvent.keyboard('Boa{Tab}{Enter}');

    await waitFor(() => expect(callbacks.onSave).toHaveBeenCalledTimes(1));
    expect(addReview).toHaveBeenCalledExactlyOnceWith(PRODUCT_ID, {
      rating: 3,
      comment: 'Boa',
    });
  });
});

describe('validation', () => {
  it('should mark both fields and focus the rating, sending nothing', async () => {
    renderForm();

    await submit();

    expect(getRating()).toHaveAttribute('aria-invalid', 'true');
    expect(getRating()).toHaveAccessibleDescription(RATING_ERROR);
    expect(getComment()).toHaveAttribute('aria-invalid', 'true');
    expect(getComment()).toHaveAccessibleDescription(`0 de 500 ${EMPTY_ERROR}`);
    expect(getStar('1 estrela')).toHaveFocus();
    expectNothingSent();
  });

  it('should remove each error as it is fixed', async () => {
    renderForm();
    await submit();

    await userEvent.click(getStar('4 estrelas'));
    expect(screen.queryByText(RATING_ERROR)).not.toBeInTheDocument();
    expect(getRating()).toHaveAttribute('aria-invalid', 'false');
    expect(screen.getByText(EMPTY_ERROR)).toBeInTheDocument();

    await userEvent.type(getComment(), 'Boa');
    expect(screen.queryByText(EMPTY_ERROR)).not.toBeInTheDocument();
    expect(getComment()).toHaveAttribute('aria-invalid', 'false');
  });

  it('should require more than spaces, focusing the comment', async () => {
    renderForm();
    await fillIn('   ');

    await submit();

    expect(getComment()).toHaveFocus();
    expect(screen.getByText(EMPTY_ERROR)).toBeInTheDocument();
    expect(getRating()).not.toHaveAccessibleDescription();
    expectNothingSent();
  });

  it('should count the characters and refuse more than 500, without cutting', async () => {
    renderForm();
    await userEvent.click(getStar('4 estrelas'));
    await paste('a'.repeat(501));
    expect(screen.getByText('501 de 500')).toBeInTheDocument();
    expect(screen.queryByText(LENGTH_ERROR)).not.toBeInTheDocument();

    await submit();

    expect(screen.getByText(LENGTH_ERROR)).toBeInTheDocument();
    expect(getComment()).toHaveValue('a'.repeat(501));
    expect(getComment()).toHaveFocus();
    expectNothingSent();

    await userEvent.keyboard('{Backspace}');
    expect(screen.getByText('500 de 500')).toBeInTheDocument();
    await submit();
    expect(addReview).toHaveBeenCalledExactlyOnceWith(PRODUCT_ID, {
      rating: 4,
      comment: 'a'.repeat(500),
    });
  });
});

describe('sending', () => {
  it('should block the form, keeping the focus, until the answer', async () => {
    const { promise, resolve } = createDeferred<ReviewResult>();
    vi.mocked(addReview).mockReturnValue(promise);
    renderForm({ onCancel: vi.fn() });
    await fillIn();

    await submit();

    const button = await screen.findByRole('button', { name: 'Enviando...' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveFocus();
    expect(getButton('Cancelar')).toBeDisabled();
    expect(getComment()).toHaveAttribute('readonly');
    await userEvent.click(button);
    await userEvent.click(getStar('1 estrela'));
    expect(getStar('4 estrelas')).toBeChecked();
    expect(addReview).toHaveBeenCalledTimes(1);
    expect(callbacks.onSave).not.toHaveBeenCalled();
    expect(getToasts()).toEqual([]);

    await act(async () => resolve({ status: 'success' }));

    expect(callbacks.onSave).toHaveBeenCalledTimes(1);
  });

  it('should send once with a double click', async () => {
    const { promise, resolve } = createDeferred<ReviewResult>();
    vi.mocked(addReview).mockReturnValue(promise);
    renderForm();
    await fillIn();

    await userEvent.dblClick(getButton('Enviar avaliação'));

    expect(addReview).toHaveBeenCalledTimes(1);
    await act(async () => resolve({ status: 'success' }));
  });

  it.each<[string, () => Promise<ReviewResult>, string]>([
    [
      'the API fails',
      async () => ({ status: 'failed', message: 'Fora do ar' }),
      'Fora do ar',
    ],
    [
      'the site does not answer',
      () => Promise.reject(new Error('Failed to fetch')),
      'Não foi possível conectar ao servidor. Tente novamente mais tarde.',
    ],
    [
      'the API refuses a field',
      async () => ({ status: 'invalid', errors: { rating: RATING_ERROR } }),
      RATING_ERROR,
    ],
    [
      'the product is gone',
      async () => ({ status: 'not-found' }),
      'Esta peça não existe mais.',
    ],
  ])(
    'should explain and keep what was typed when %s',
    async (_, respond, text) => {
      vi.mocked(addReview).mockImplementationOnce(respond);
      renderForm();
      await fillIn();

      await submit();

      await waitFor(() =>
        expect(screen.getByRole('status')).toHaveTextContent(text),
      );
      expect(getStar('4 estrelas')).toBeChecked();
      expect(getComment()).toHaveValue('Tecido macio');
      expect(getToasts()).toEqual([]);
      expect(callbacks.onSave).not.toHaveBeenCalled();

      // Outra tentativa apaga a mensagem
      await submit();
      await waitFor(() => expect(callbacks.onSave).toHaveBeenCalledTimes(1));
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
    },
  );
});

describe('edition', () => {
  const REVIEW = buildReviewItem({ rating: 2, comment: 'Ficou curta' });

  it('should start with the current review and save the changes', async () => {
    renderForm({ review: REVIEW });
    expect(
      screen.getByRole('form', { name: 'Editar sua avaliação' }),
    ).toBeInTheDocument();
    expect(getStar('2 estrelas')).toBeChecked();
    expect(getComment()).toHaveValue('Ficou curta');
    expect(getComment()).toHaveFocus();

    await userEvent.type(getComment(), ' em mim');
    await userEvent.click(getButton('Salvar avaliação'));

    await waitFor(() =>
      expect(getToastTexts()).toEqual(['Avaliação atualizada.']),
    );
    expect(editReview).toHaveBeenCalledExactlyOnceWith(PRODUCT_ID, REVIEW.id, {
      rating: 2,
      comment: 'Ficou curta em mim',
    });
    expect(addReview).not.toHaveBeenCalled();
    expect(callbacks.onSave).toHaveBeenCalledTimes(1);
  });

  it('should ask for the comment that the review did not have', async () => {
    renderForm({ review: { ...REVIEW, comment: null } });
    expect(getComment()).toHaveValue('');

    await userEvent.click(getButton('Salvar avaliação'));

    expect(screen.getByText(EMPTY_ERROR)).toBeInTheDocument();
    expectNothingSent();
  });

  // A API aceita até 1000 caracteres
  it('should show a longer comment in full and ask to reduce it', async () => {
    const comment = 'a'.repeat(600);
    renderForm({ review: { ...REVIEW, comment } });
    expect(getComment()).toHaveValue(comment);
    expect(screen.getByText('600 de 500')).toBeInTheDocument();

    await userEvent.click(getButton('Salvar avaliação'));

    expect(screen.getByText(LENGTH_ERROR)).toBeInTheDocument();
    expectNothingSent();
  });

  it('should tell that it is saving', async () => {
    const { promise, resolve } = createDeferred<ReviewResult>();
    vi.mocked(editReview).mockReturnValue(promise);
    renderForm({ review: REVIEW });

    await userEvent.click(getButton('Salvar avaliação'));

    expect(
      await screen.findByRole('button', { name: 'Salvando...' }),
    ).toBeInTheDocument();
    await act(async () => resolve({ status: 'success' }));
  });
});
