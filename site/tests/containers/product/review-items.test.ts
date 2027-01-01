// @vitest-environment node
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { toReviewItems } from '@/containers/product/review-items';

import { buildReview, uuid } from '../../helpers/factories';

// Antes dos imports: um servidor fora do Brasil, 12 horas à frente de São Paulo
const originalTimeZone = vi.hoisted(() => {
  const { TZ } = process.env;
  process.env.TZ = 'Asia/Tokyo';

  return TZ;
});

const USER_ID = uuid(200);

const getAuthor = (customerName: string) =>
  toReviewItems([buildReview({ customerName })])[0].author;
const getDate = (createdAt: string) =>
  toReviewItems([buildReview({ createdAt })])[0].date;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2027-01-15T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

afterAll(() => {
  if (originalTimeZone === undefined) delete process.env.TZ;
  else process.env.TZ = originalTimeZone;
});

describe('author', () => {
  it.each([
    ['Marina Alves', 'Marina A.'],
    ['Marina de Souza Alves', 'Marina A.'],
    ['marina alves', 'marina A.'],
    ['João Élcio', 'João É.'],
    ['  Marina \t  Alves  ', 'Marina A.'],
    ['Marina', 'Marina'],
    ['Marina 🌸🌸', 'Marina 🌸.'],
  ])('should abbreviate "%s" to "%s"', (name, expected) => {
    expect(getAuthor(name)).toBe(expected);
  });
});

describe('date', () => {
  it('should run in another time zone, or the tests below prove nothing', () => {
    expect(new Date().getTimezoneOffset()).toBe(-9 * 60);
  });

  // Em São Paulo, o dia começa às 3h do horário UTC
  it.each([
    ['2026-12-30T02:59:59.999Z', '29 de dezembro de 2026'],
    ['2026-12-30T03:00:00.000Z', '30 de dezembro de 2026'],
    ['2027-01-01T02:59:59.999Z', '31 de dezembro de 2026'],
    ['2027-01-01T03:00:00.000Z', '1 de janeiro de 2027'],
  ])('should show %s as the day in São Paulo', (createdAt, expected) => {
    expect(getDate(createdAt)).toBe(expected);
  });

  it.each([
    // 22h30 do dia 31 em São Paulo, já dia 1º em UTC
    ['2027-01-01T01:30:00.000Z', '2026-12-31T02:59:59.999Z', /^30 de dezembro/],
    ['2027-01-01T01:30:00.000Z', '2026-12-31T03:00:00.000Z', /^Hoje$/],
    ['2027-01-01T02:59:59.999Z', '2026-12-31T03:00:00.000Z', /^Hoje$/],
    ['2027-01-01T03:00:00.000Z', '2026-12-31T03:00:00.000Z', /^31 de dezembro/],
    // Mesmo dia, em outro ano
    ['2027-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z', /de 2026$/],
  ])('should show at %s the review of %s as %s', (now, createdAt, expected) => {
    vi.setSystemTime(new Date(now));

    expect(getDate(createdAt)).toMatch(expected);
  });

  it('should be the one of the creation, even after an edition', () => {
    const [{ date }] = toReviewItems([
      buildReview({
        createdAt: '2026-12-29T12:00:00.000Z',
        updatedAt: '2027-01-15T12:00:00.000Z',
      }),
    ]);

    expect(date).toBe('29 de dezembro de 2026');
  });
});

describe('order and ownership', () => {
  const REVIEWS = [
    buildReview({ id: uuid(801), customerId: uuid(201) }),
    buildReview({ id: uuid(802), customerId: uuid(202) }),
    buildReview({ id: uuid(803), customerId: USER_ID }),
    buildReview({ id: uuid(804), customerId: uuid(204) }),
  ];
  const getSummary = (userId?: string) =>
    toReviewItems(REVIEWS, userId).map(({ id, isOwn }) => [id, isOwn]);

  it('should put the review of the user first and keep the others in order', () => {
    expect(getSummary(USER_ID)).toEqual([
      [uuid(803), true],
      [uuid(801), false],
      [uuid(802), false],
      [uuid(804), false],
    ]);
  });

  it.each([{ userId: undefined }, { userId: uuid(299) }])(
    'should keep the order when no review is from the user $userId',
    ({ userId }) => {
      expect(getSummary(userId)).toEqual([
        [uuid(801), false],
        [uuid(802), false],
        [uuid(803), false],
        [uuid(804), false],
      ]);
    },
  );

  it('should be empty without reviews', () => {
    expect(toReviewItems([], USER_ID)).toEqual([]);
  });
});

describe('privacy', () => {
  it('should give the browser only what the screen shows', () => {
    const items = toReviewItems(
      [
        buildReview({
          id: uuid(801),
          rating: 2,
          comment: null,
          customerId: uuid(201),
          customerName: 'Marina de Souza Alves',
          createdAt: '2026-12-29T12:00:00.000Z',
        }),
        buildReview({ customerId: USER_ID, customerName: 'João Pereira' }),
      ],
      USER_ID,
    );

    // toStrictEqual: nenhum campo a mais pode ir para o navegador
    expect(items[1]).toStrictEqual({
      id: uuid(801),
      rating: 2,
      comment: null,
      author: 'Marina A.',
      date: '29 de dezembro de 2026',
      isOwn: false,
    });
    const text = JSON.stringify(items);
    [uuid(201), USER_ID, 'Souza', 'Alves', 'Pereira'].forEach((secret) =>
      expect(text).not.toContain(secret),
    );
  });
});
