import Link from 'next/link';

import { RetryButton } from '@/components/retry-button';

import type { Reviewer } from './load-reviewer';
import type { ReviewItem } from './review-items';
import { Reviews } from './reviews';

interface ReviewsSectionProps {
  productId: string;
  /** Sem isto, as avaliações falharam ao carregar. */
  reviews?: ReviewItem[];
  reviewer: Reviewer;
}

/** Nota média, comentários e, para clientes, o formulário de avaliação. */
export function ReviewsSection({
  productId,
  reviews,
  reviewer,
}: ReviewsSectionProps) {
  return (
    <section
      id="avaliacoes"
      aria-label="Avaliações"
      className="px-gutter scroll-mt-4 pb-16"
    >
      <div className="bg-field flex flex-col gap-8 rounded-3xl p-[clamp(22px,3vw,44px)]">
        {reviews ? (
          <Reviews
            productId={productId}
            reviews={reviews}
            notice={
              reviewer.status === 'customer' ? undefined : (
                <ReviewerNotice reviewer={reviewer} />
              )
            }
          />
        ) : (
          <div className="flex flex-col items-start gap-[18px]">
            <h2 className="text-3xl font-semibold">Avaliações</h2>
            <p className="text-lg">
              Não foi possível carregar as avaliações agora. Tente novamente em
              instantes.
            </p>
            <RetryButton />
          </div>
        )}
      </div>
    </section>
  );
}

interface ReviewerNoticeProps {
  reviewer: Exclude<Reviewer, { status: 'customer' }>;
}

/** No lugar do formulário, para quem não pode avaliar. */
function ReviewerNotice({ reviewer }: ReviewerNoticeProps) {
  switch (reviewer.status) {
    case 'visitor':
      return (
        <p>
          <Link
            href={reviewer.loginPath}
            className="text-accent font-semibold underline underline-offset-4"
          >
            Entre na sua conta
          </Link>{' '}
          para avaliar esta peça.
        </p>
      );
    case 'not-customer':
      return (
        <p>
          Sua conta não tem um cadastro de cliente, então não é possível avaliar
          com ela.
        </p>
      );
    case 'unavailable':
      return (
        <div className="flex flex-col items-start gap-3.5">
          <p>
            Não foi possível confirmar sua conta agora. Tente novamente em
            instantes para avaliar esta peça.
          </p>
          <RetryButton />
        </div>
      );
  }
}
