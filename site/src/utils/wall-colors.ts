const WALL_COLORS = [
  'bg-(--wall) [--wall:var(--color-wall-blue)] [--rail:var(--color-rail-blue)]',
  'bg-(--wall) [--wall:var(--color-wall-peach)] [--rail:var(--color-rail-peach)]',
  'bg-(--wall) [--wall:var(--color-wall-green)] [--rail:var(--color-rail-green)]',
];

/**
 * Classes que pintam a parede e definem as variáveis CSS `--wall` e `--rail`,
 * com as cores da parede e da arara. Elas se repetem a cada três posições.
 */
export function getWallColors(index: number) {
  return WALL_COLORS[index % WALL_COLORS.length];
}
