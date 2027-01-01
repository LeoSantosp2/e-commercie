import { HangingTag } from '@/components/hanging-tag';

interface RailSectionProps {
  label: string;
  children: React.ReactNode;
}

/**
 * Cada etiqueta desenha a arara de ponta a ponta da página, que corta a sobra:
 * empilhadas, cada uma tem a sua.
 */
export function RailSection({ label, children }: RailSectionProps) {
  return (
    <section
      aria-label={label}
      className="relative min-w-0 pt-2.5 before:absolute before:top-0 before:-left-[1500px] before:h-2.5 before:w-[5000px] before:bg-(--rail)"
    >
      <HangingTag size="md">{children}</HangingTag>
    </section>
  );
}
