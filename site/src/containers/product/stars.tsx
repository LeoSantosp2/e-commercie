export const STAR_PATH =
  'M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z';

interface StarsProps {
  /** De 0 a 5. Uma parte da estrela é pintada se não for inteiro. */
  value: number;
  /** Nome da imagem para leitores de tela. */
  label: string;
  /** Altura em pixels. */
  size: number;
}

/** Cinco estrelas vazias com as pintadas por cima, cortadas na nota. */
export function Stars({ value, label, size }: StarsProps) {
  return (
    <span
      role="img"
      aria-label={label}
      className="relative inline-block flex-none"
      // Sem isto, o recorte seria em relação ao espaço disponível
      style={{ width: size * 5 }}
    >
      <StarRow size={size} className="stroke-muted fill-none" />
      <span
        className="absolute inset-y-0 left-0 overflow-hidden"
        style={{ width: `${value * 20}%` }}
      >
        <StarRow size={size} className="fill-star" />
      </span>
    </span>
  );
}

function StarRow({ size, className }: { size: number; className: string }) {
  return (
    <svg
      width={size * 5}
      height={size}
      viewBox="0 0 120 24"
      strokeWidth="1.5"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {[0, 24, 48, 72, 96].map((x) => (
        <path key={x} d={STAR_PATH} transform={`translate(${x} 0)`} />
      ))}
    </svg>
  );
}
