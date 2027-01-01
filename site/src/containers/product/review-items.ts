import type { Review } from '@/types/review';

/** O que o navegador recebe: sem o id nem o nome completo do autor. */
export interface ReviewItem {
  id: string;
  rating: number;
  comment: string | null;
  /** Ex: Marina A. */
  author: string;
  /** Ex: 29 de dezembro de 2026. */
  date: string;
  isOwn: boolean;
}

// O fuso é fixo porque o do servidor pode ser outro
const DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'long',
  timeZone: 'America/Sao_Paulo',
});

function formatDate(date: string) {
  const text = DATE_FORMAT.format(new Date(date));

  return text === DATE_FORMAT.format(new Date()) ? 'Hoje' : text;
}

function abbreviateName(name: string) {
  const [first, ...others] = name.trim().split(/\s+/);
  const last = others.at(-1);

  // Com [0], um emoji seria cortado ao meio
  return last ? `${first} ${Array.from(last)[0].toUpperCase()}.` : first;
}

/** Só no servidor. A avaliação do usuário vem primeiro. */
export function toReviewItems(reviews: Review[], userId?: string) {
  const items = reviews.map(
    ({ id, rating, comment, customerId, customerName, createdAt }) => ({
      id,
      rating,
      comment,
      author: abbreviateName(customerName),
      date: formatDate(createdAt),
      isOwn: customerId === userId,
    }),
  );

  return items.sort(
    (a, b) => Number(b.isOwn) - Number(a.isOwn),
  ) satisfies ReviewItem[];
}
