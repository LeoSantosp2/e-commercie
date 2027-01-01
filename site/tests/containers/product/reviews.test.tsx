import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { startTransition, useEffect, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addReview,
  editReview,
  removeReview,
  type ReviewResult,
} from '@/containers/product/actions';
import type { Reviewer } from '@/containers/product/load-reviewer';
import type { ReviewItem } from '@/containers/product/review-items';
import { ReviewsSection } from '@/containers/product/reviews-section';

import { createDeferred } from '../../helpers/deferred';
import { mockDialog, pressEscape } from '../../helpers/dialog';
import { buildReviewItem, uuid } from '../../helpers/factories';
import {
  getToasts,
  getToastTexts,
  renderWithToaster,
} from '../../helpers/toast';

const router = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => router,
}));
vi.mock('@/containers/product/actions');

const PRODUCT_ID = uuid(1);
const CUSTOMER: Reviewer = { status: 'customer', id: uuid(200) };
const OFFLINE =
  'Não foi possível conectar ao servidor. Tente novamente mais tarde.';

const OWN = buildReviewItem({
  id: uuid(801),
  rating: 4,
  comment: 'Minha opinião',
  author: 'Maria S.',
  isOwn: true,
});
const ANA = buildReviewItem({
  id: uuid(802),
  rating: 5,
  comment: 'Caimento ótimo',
  author: 'Ana L.',
  date: '29 de dezembro de 2026',
});
const BRUNO = buildReviewItem({
  id: uuid(803),
  rating: 4,
  comment: null,
  author: 'Bruno C.',
  date: 'Hoje',
});
const OTHERS = [ANA, BRUNO];

/** Entrega os dados novos como o Next.js, junto com o resultado da action. */
let refresh: (reviews: ReviewItem[], reviewer?: Reviewer) => void;

interface ScreenProps {
  reviews?: ReviewItem[];
  reviewer: Reviewer;
}

function Screen(props: ScreenProps) {
  const [data, setData] = useState(props);

  useEffect(() => {
    refresh = (reviews, reviewer = props.reviewer) =>
      startTransition(() => setData({ reviews, reviewer }));
  }, [props.reviewer]);

  return <ReviewsSection productId={PRODUCT_ID} {...data} />;
}

const open = (reviews?: ReviewItem[], reviewer: Reviewer = CUSTOMER) =>
  renderWithToaster(<Screen reviews={reviews} reviewer={reviewer} />);

const getSection = () =>
  within(screen.getByRole('region', { name: 'Avaliações' }));
const getTitle = () => screen.getByRole('heading', { name: 'Avaliações' });
const getButton = (name: string) => screen.getByRole('button', { name });
const queryButton = (name: string) => screen.queryByRole('button', { name });
const click = (name: string) => userEvent.click(getButton(name));
const getCards = () =>
  within(screen.getByRole('list', { name: 'Comentários' })).getAllByRole(
    'listitem',
  );
/** Quem aparece na lista, na ordem da tela. */
const getAuthors = () =>
  getCards().map(
    (card) => within(card).getByText(/^(Maria S|Ana L|Bruno C)\.$/).textContent,
  );
const getForm = (name: string) => screen.getByRole('form', { name });
const findForm = (name: string) => screen.findByRole('form', { name });
const getComment = () => screen.getByRole('textbox', { name: 'Comentário' });
const getStar = (name: string) => screen.getByRole('radio', { name });

beforeEach(() => {
  mockDialog();
  vi.mocked(addReview).mockResolvedValue({ status: 'success' });
  vi.mocked(editReview).mockResolvedValue({ status: 'success' });
  vi.mocked(removeReview).mockResolvedValue({ status: 'success' });
});

describe('reading', () => {
  it('should show the average, the count and how many there are of each rating', () => {
    open([ANA, BRUNO, OWN]);

    expect(getSection().getByText('4,3')).toBeInTheDocument();
    expect(
      getSection().getByRole('img', { name: 'Média 4,3 de 5' }),
    ).toBeInTheDocument();
    expect(getSection().getByText('3 avaliações')).toBeInTheDocument();
    const filter = screen.getByRole('group', { name: 'Filtrar por nota' });
    expect(
      within(filter)
        .getAllByRole('button')
        .map((bar) => bar.getAttribute('aria-label')),
    ).toEqual([
      '5 estrelas, 1 avaliação',
      '4 estrelas, 2 avaliações',
      '3 estrelas, 0 avaliações',
      '2 estrelas, 0 avaliações',
      '1 estrela, 0 avaliações',
    ]);
  });

  it('should show each review, also without a comment', () => {
    open(OTHERS);

    const [ana, bruno] = getCards();
    expect(
      within(ana).getByRole('img', { name: '5 de 5 estrelas' }),
    ).toBeInTheDocument();
    expect(within(ana).getByText('Caimento ótimo')).toBeInTheDocument();
    expect(within(ana).getByText('Ana L.')).toBeInTheDocument();
    expect(within(ana).getByText('29 de dezembro de 2026')).toBeInTheDocument();
    expect(
      within(bruno).getByText('Avaliou sem comentar.'),
    ).toBeInTheDocument();
    expect(within(bruno).getByText('Hoje')).toBeInTheDocument();
  });

  it('should show in full a comment longer than the limit of the store', () => {
    const comment = 'a'.repeat(1000);
    open([{ ...ANA, comment }]);

    expect(screen.getByText(comment)).toBeInTheDocument();
  });

  it('should invite to be the first when there are no reviews', () => {
    open([]);

    expect(
      getSection().getByText(/^Ninguém avaliou esta peça ainda\./),
    ).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(getForm('Avalie esta peça')).toBeInTheDocument();
  });

  it('should only offer to try again when the reviews failed to load', async () => {
    open(undefined);

    expect(
      getSection().getByText(
        'Não foi possível carregar as avaliações agora. Tente novamente em instantes.',
      ),
    ).toBeInTheDocument();
    // Sem a lista, não dá para saber se o cliente já avaliou
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(getSection().queryByText(/^Ninguém/)).not.toBeInTheDocument();

    await click('Tentar novamente');
    expect(router.refresh).toHaveBeenCalledTimes(1);
  });

  it('should scroll the list with the buttons', async () => {
    const scrollBy = vi.fn();
    open(OTHERS);
    Object.assign(screen.getByRole('list'), { scrollBy });
    vi.spyOn(screen.getByRole('list'), 'clientWidth', 'get').mockReturnValue(
      1000,
    );

    await click('Próximos comentários');
    await click('Comentários anteriores');

    expect(scrollBy.mock.calls).toEqual([[{ left: 800 }], [{ left: -800 }]]);
  });

  it('should have no scroll buttons for a single review', () => {
    open([ANA]);

    expect(queryButton('Próximos comentários')).not.toBeInTheDocument();
    expect(queryButton('Comentários anteriores')).not.toBeInTheDocument();
  });
});

describe('who can review', () => {
  it('should ask a visitor to log in', () => {
    const loginPath = '/login?destino=/produto/x';
    open(OTHERS, { status: 'visitor', loginPath });

    const link = getSection().getByRole('link', { name: 'Entre na sua conta' });
    expect(link).toHaveAttribute('href', loginPath);
    expect(link.parentElement).toHaveTextContent(
      'Entre na sua conta para avaliar esta peça.',
    );
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
  });

  it('should explain to an employee who is not a customer', () => {
    open(OTHERS, { status: 'not-customer' });

    expect(
      getSection().getByText(/^Sua conta não tem um cadastro de cliente/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(getSection().queryByRole('link')).not.toBeInTheDocument();
  });

  it('should offer to try again when the account was not confirmed', async () => {
    open(OTHERS, { status: 'unavailable' });

    expect(
      getSection().getByText(/^Não foi possível confirmar sua conta agora/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(getAuthors()).toEqual(['Ana L.', 'Bruno C.']);

    await click('Tentar novamente');
    expect(router.refresh).toHaveBeenCalledTimes(1);
  });

  it('should show the form to a customer who has not reviewed yet', () => {
    open(OTHERS);

    expect(getForm('Avalie esta peça')).toBeInTheDocument();
    expect(queryButton('Editar sua avaliação')).not.toBeInTheDocument();
    expect(queryButton('Excluir sua avaliação')).not.toBeInTheDocument();
  });

  it('should let who already reviewed change only the own review', () => {
    open([OWN, ...OTHERS]);

    expect(
      getSection().getByText(/^Você já avaliou esta peça\./),
    ).toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    const [own] = getCards();
    // `getButton` falharia se outra avaliação também tivesse os botões
    expect(own).toContainElement(getButton('Editar sua avaliação'));
    expect(own).toContainElement(getButton('Excluir sua avaliação'));
  });
});

describe('filter', () => {
  const FIVE = '5 estrelas, 1 avaliação';
  const FOUR = '4 estrelas, 2 avaliações';

  beforeEach(() => {
    open([OWN, ...OTHERS]);
  });

  it('should show only the chosen rating, without changing the average', async () => {
    await click(FIVE);

    expect(getAuthors()).toEqual(['Ana L.']);
    expect(screen.getByText('Mostrando só 5 estrelas')).toBeInTheDocument();
    expect(getButton(FIVE)).toHaveAttribute('aria-pressed', 'true');
    expect(getButton(FOUR)).toHaveAttribute('aria-pressed', 'false');
    expect(getSection().getByText('3 avaliações')).toBeInTheDocument();

    await click(FOUR);
    expect(getAuthors()).toEqual(['Maria S.', 'Bruno C.']);
    expect(getButton(FIVE)).toHaveAttribute('aria-pressed', 'false');
  });

  it('should show all again with the same bar', async () => {
    await click(FIVE);
    await click(FIVE);

    expect(getAuthors()).toHaveLength(3);
    expect(getButton(FIVE)).toHaveAttribute('aria-pressed', 'false');
    expect(queryButton('Ver todas')).not.toBeInTheDocument();
  });

  it('should show all with "Ver todas", keeping the place of the keyboard', async () => {
    await click(FIVE);

    await click('Ver todas');

    expect(getAuthors()).toHaveLength(3);
    expect(queryButton('Ver todas')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Comentários' })).toHaveFocus();
  });

  it('should not offer a rating without reviews', () => {
    expect(getButton('3 estrelas, 0 avaliações')).toBeDisabled();
    expect(getButton(FIVE)).toBeEnabled();
  });

  it('should show all when the last review of the rating is gone', async () => {
    await click(FIVE);

    await act(async () => refresh([OWN, BRUNO]));

    expect(getAuthors()).toEqual(['Maria S.', 'Bruno C.']);
    expect(queryButton('Ver todas')).not.toBeInTheDocument();
  });
});

describe('new review', () => {
  async function send(comment = 'Gostei muito') {
    await userEvent.click(getStar('4 estrelas'));
    await userEvent.type(getComment(), comment);
    await click('Enviar avaliação');
  }

  it('should show the review in the list, in place of the form', async () => {
    vi.mocked(addReview).mockImplementation(async () => {
      refresh([OWN, ...OTHERS]);
      return { status: 'success' };
    });
    open(OTHERS);
    // A avaliação nova ficaria fora deste filtro
    await click('5 estrelas, 1 avaliação');

    await send();

    await waitFor(() =>
      expect(screen.queryByRole('form')).not.toBeInTheDocument(),
    );
    expect(getAuthors()).toEqual(['Maria S.', 'Ana L.', 'Bruno C.']);
    expect(getToastTexts()).toEqual(['Avaliação enviada. Obrigado!']);
    // O botão de enviar sumiu junto com o formulário
    expect(getButton('Editar sua avaliação')).toHaveFocus();
  });

  it('should become an edition when it was reviewed in another tab', async () => {
    vi.mocked(addReview).mockImplementation(async () => {
      refresh([OWN, ...OTHERS]);
      return { status: 'already-reviewed' };
    });
    open(OTHERS);
    await userEvent.click(getStar('1 estrela'));
    await userEvent.type(getComment(), 'Gostei muito');
    await click('Enviar avaliação');

    const form = await findForm('Editar sua avaliação');
    expect(within(form).getByRole('status')).toHaveTextContent(
      'Você já tinha avaliado esta peça. Salve para trocar a avaliação anterior por esta.',
    );
    // O que foi digitado, e não a avaliação anterior
    expect(getComment()).toHaveValue('Gostei muito');
    expect(getStar('1 estrela')).toBeChecked();
    expect(getToasts()).toEqual([]);
    expect(editReview).not.toHaveBeenCalled();

    await click('Salvar avaliação');

    await waitFor(() =>
      expect(getToastTexts()).toEqual(['Avaliação atualizada.']),
    );
    expect(editReview).toHaveBeenCalledExactlyOnceWith(PRODUCT_ID, OWN.id, {
      rating: 1,
      comment: 'Gostei muito',
    });
    expect(addReview).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
  });

  it('should let the customer keep the previous review after the conflict', async () => {
    vi.mocked(addReview).mockImplementation(async () => {
      refresh([OWN, ...OTHERS]);
      return { status: 'already-reviewed' };
    });
    open(OTHERS);
    await send();
    await findForm('Editar sua avaliação');

    await click('Cancelar');

    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(screen.getByText('Minha opinião')).toBeInTheDocument();
    expect(editReview).not.toHaveBeenCalled();
  });

  it('should explain when the account is no longer of a customer', async () => {
    vi.mocked(addReview).mockImplementation(async () => {
      refresh(OTHERS, { status: 'not-customer' });
      return {
        status: 'forbidden',
        message: 'Acesso permitido somente para clientes',
      };
    });
    open(OTHERS);

    await send();

    expect(
      await screen.findByText(
        'Sua avaliação não foi salva. Acesso permitido somente para clientes',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(getTitle()).toHaveFocus();
    expect(getToasts()).toEqual([]);
  });
});

describe('edition', () => {
  const edit = () => click('Editar sua avaliação');

  beforeEach(() => {
    open([OWN, ...OTHERS]);
  });

  it('should open the current review, hiding the buttons of the card', async () => {
    await edit();

    expect(getForm('Editar sua avaliação')).toBeInTheDocument();
    expect(getComment()).toHaveValue('Minha opinião');
    expect(getComment()).toHaveFocus();
    expect(getStar('4 estrelas')).toBeChecked();
    expect(queryButton('Editar sua avaliação')).not.toBeInTheDocument();
    expect(queryButton('Excluir sua avaliação')).not.toBeInTheDocument();
  });

  it('should give up without sending or keeping the changes', async () => {
    await edit();
    await userEvent.type(getComment(), ' mudou');

    await click('Cancelar');

    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(getButton('Editar sua avaliação')).toHaveFocus();
    expect(editReview).not.toHaveBeenCalled();

    await edit();
    expect(getComment()).toHaveValue('Minha opinião');
  });

  it('should move the focus to the title when the filter hides the card', async () => {
    await edit();
    await click('5 estrelas, 1 avaliação');

    await click('Cancelar');

    expect(getAuthors()).toEqual(['Ana L.']);
    expect(getTitle()).toHaveFocus();
  });

  it('should save and show the new review', async () => {
    vi.mocked(editReview).mockImplementation(async () => {
      refresh([{ ...OWN, rating: 1, comment: 'Mudei de ideia' }, ...OTHERS]);
      return { status: 'success' };
    });
    await edit();
    await userEvent.click(getStar('1 estrela'));
    await userEvent.clear(getComment());
    await userEvent.type(getComment(), 'Mudei de ideia');

    await click('Salvar avaliação');

    await waitFor(() =>
      expect(getToastTexts()).toEqual(['Avaliação atualizada.']),
    );
    expect(editReview).toHaveBeenCalledExactlyOnceWith(PRODUCT_ID, OWN.id, {
      rating: 1,
      comment: 'Mudei de ideia',
    });
    expect(within(getCards()[0]).getByText('Mudei de ideia')).toBeVisible();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(getButton('Editar sua avaliação')).toHaveFocus();
  });

  it('should stay open when the API fails', async () => {
    vi.mocked(editReview).mockResolvedValue({
      status: 'failed',
      message: 'Fora do ar',
    });
    await edit();
    await userEvent.type(getComment(), ' mudou');

    await click('Salvar avaliação');

    expect(await screen.findByText('Fora do ar')).toBeInTheDocument();
    expect(getComment()).toHaveValue('Minha opinião mudou');
    expect(getToasts()).toEqual([]);
  });

  it('should become a new review when the other was deleted', async () => {
    vi.mocked(editReview).mockImplementation(async () => {
      refresh(OTHERS);
      return { status: 'not-found' };
    });
    await edit();
    await userEvent.type(getComment(), ' mudou');
    await click('Salvar avaliação');

    const form = await findForm('Avalie esta peça');
    expect(within(form).getByRole('status')).toHaveTextContent(
      'Sua avaliação não existe mais. Envie de novo para publicar esta.',
    );
    expect(getComment()).toHaveValue('Minha opinião mudou');
    expect(getStar('4 estrelas')).toBeChecked();
    expect(queryButton('Cancelar')).not.toBeInTheDocument();
    expect(addReview).not.toHaveBeenCalled();

    await click('Enviar avaliação');

    await waitFor(() =>
      expect(addReview).toHaveBeenCalledExactlyOnceWith(PRODUCT_ID, {
        rating: 4,
        comment: 'Minha opinião mudou',
      }),
    );
    expect(editReview).toHaveBeenCalledTimes(1);
  });

  it('should close and explain when the API does not allow it', async () => {
    vi.mocked(editReview).mockResolvedValue({
      status: 'forbidden',
      message: 'Acesso negado',
    });
    await edit();

    await click('Salvar avaliação');

    const message = await screen.findByText(
      'Sua avaliação não foi salva. Acesso negado',
    );
    expect(message).toHaveRole('status');
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(getTitle()).toHaveFocus();

    // Outra tentativa apaga a mensagem
    await edit();
    expect(message).toBeEmptyDOMElement();
  });
});

describe('deletion', () => {
  const getDialog = () => screen.getByRole<HTMLDialogElement>('dialog');
  const ask = () => click('Excluir sua avaliação');
  const confirm = () => click('Excluir avaliação');
  const waitForClosedDialog = () =>
    waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  beforeEach(() => {
    open([OWN, ...OTHERS]);
  });

  it('should ask first, with the focus on the safe option', async () => {
    await ask();

    expect(getDialog()).toHaveAccessibleName('Excluir sua avaliação?');
    expect(getDialog()).toHaveAccessibleDescription(
      'Sua nota e seu comentário saem da página desta peça. Não dá para desfazer.',
    );
    expect(getButton('Cancelar')).toHaveFocus();
    expect(removeReview).not.toHaveBeenCalled();
  });

  it.each([
    ['the button', () => click('Cancelar')],
    ['Esc', async () => act(async () => pressEscape(getDialog()))],
  ])('should give up with %s, deleting nothing', async (_, giveUp) => {
    await ask();

    await giveUp();

    await waitForClosedDialog();
    expect(getButton('Excluir sua avaliação')).toHaveFocus();
    expect(getAuthors()).toHaveLength(3);
    expect(removeReview).not.toHaveBeenCalled();

    // Pode ser aberta de novo
    await ask();
    expect(getDialog()).toBeInTheDocument();
  });

  it('should delete once, staying open until it is done', async () => {
    const { promise, resolve } = createDeferred<ReviewResult>();
    vi.mocked(removeReview).mockReturnValue(promise);
    await click('4 estrelas, 2 avaliações');
    await ask();
    await userEvent.dblClick(getButton('Excluir avaliação'));

    const button = await screen.findByRole('button', { name: 'Excluindo...' });
    await userEvent.click(button);
    await click('Cancelar');
    await act(async () => pressEscape(getDialog()));
    expect(getDialog()).toBeInTheDocument();
    expect(removeReview).toHaveBeenCalledExactlyOnceWith(PRODUCT_ID, OWN.id);
    expect(getToasts()).toEqual([]);

    await act(async () => {
      refresh(OTHERS);
      resolve({ status: 'success' });
    });

    await waitForClosedDialog();
    expect(getToastTexts()).toEqual(['Sua avaliação foi excluída.']);
    // Sem o filtro
    expect(getAuthors()).toEqual(['Ana L.', 'Bruno C.']);
    // O botão usado sumiu junto com a avaliação
    expect(getTitle()).toHaveFocus();
    // Pode avaliar de novo, sem o texto excluído
    expect(getForm('Avalie esta peça')).toBeInTheDocument();
    expect(getComment()).toHaveValue('');
  });

  it.each<[string, () => Promise<ReviewResult>, string]>([
    [
      'the API fails',
      async () => ({ status: 'failed', message: 'Erro interno' }),
      'Sua avaliação não foi excluída. Erro interno',
    ],
    [
      'the site does not answer',
      () => Promise.reject(new Error('Failed to fetch')),
      `Sua avaliação não foi excluída. ${OFFLINE}`,
    ],
  ])('should explain in the dialog when %s', async (_, respond, text) => {
    vi.mocked(removeReview).mockImplementation(respond);
    await ask();

    await confirm();

    const message = await within(getDialog()).findByText(text);
    expect(message).toHaveRole('status');
    // Só no diálogo, para não ser lida duas vezes
    expect(screen.getAllByText(text)).toHaveLength(1);
    expect(getToasts()).toEqual([]);
    expect(getAuthors()).toHaveLength(3);
  });

  it('should be able to try again after a failure', async () => {
    vi.mocked(removeReview).mockResolvedValueOnce({
      status: 'failed',
      message: 'Erro interno',
    });
    await ask();
    await confirm();
    await within(getDialog()).findByText(/Erro interno$/);

    await confirm();

    await waitForClosedDialog();
    expect(removeReview).toHaveBeenCalledTimes(2);
    expect(getToastTexts()).toEqual(['Sua avaliação foi excluída.']);
    expect(screen.queryByText(/Erro interno$/)).not.toBeInTheDocument();
  });

  it('should not take the failure to the next time the dialog opens', async () => {
    vi.mocked(removeReview).mockResolvedValueOnce({
      status: 'failed',
      message: 'Erro interno',
    });
    await ask();
    await confirm();
    await within(getDialog()).findByText(/Erro interno$/);
    await click('Cancelar');
    await waitForClosedDialog();

    await ask();

    expect(within(getDialog()).getByRole('status')).toBeEmptyDOMElement();
  });

  it('should close and tell in the section when it was already deleted', async () => {
    vi.mocked(removeReview).mockImplementation(async () => {
      refresh(OTHERS);
      return { status: 'not-found' };
    });
    await ask();

    await confirm();

    await waitForClosedDialog();
    expect(
      getSection().getByText('Sua avaliação já tinha sido excluída.'),
    ).toHaveRole('status');
    expect(getAuthors()).toEqual(['Ana L.', 'Bruno C.']);
    expect(getTitle()).toHaveFocus();
    expect(getToasts()).toEqual([]);
  });

  it('should close and tell in the section when the API does not allow it', async () => {
    vi.mocked(removeReview).mockResolvedValue({
      status: 'forbidden',
      message: 'Acesso negado',
    });
    await ask();

    await confirm();

    await waitForClosedDialog();
    expect(
      getSection().getByText('Sua avaliação não foi excluída. Acesso negado'),
    ).toHaveRole('status');
    expect(getAuthors()).toHaveLength(3);
    expect(getButton('Excluir sua avaliação')).toHaveFocus();
    expect(getToasts()).toEqual([]);
  });

  // O navegador pode ignorar o bloqueio do Esc na segunda vez
  it('should not lose the failure if the dialog closes before the answer', async () => {
    const { promise, resolve } = createDeferred<ReviewResult>();
    vi.mocked(removeReview).mockReturnValue(promise);
    await ask();
    await confirm();
    await act(async () => getDialog().close());
    await waitForClosedDialog();

    // Durante a exclusão, a avaliação continua bloqueada
    await ask();
    await click('Editar sua avaliação');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();

    await act(async () => resolve({ status: 'failed', message: 'Fora do ar' }));

    expect(
      getSection().getByText('Sua avaliação não foi excluída. Fora do ar'),
    ).toHaveRole('status');
  });
});
