import { HangingTag } from '@/components/hanging-tag';
import { Header } from '@/components/header';
import { getWallColors } from '@/utils/wall-colors';

import { WallSide } from './wall-side';

interface AccountLayoutProps {
  title: string;
  /** Classes com a altura mínima. */
  className: string;
  /** Posição da cor da parede em `getWallColors`. */
  wallIndex?: number;
  children: React.ReactNode;
}

/** Tela de acesso à conta: uma etiqueta pendurada entre as roupas da parede. */
export function AccountLayout({
  title,
  className,
  wallIndex = 1,
  children,
}: AccountLayoutProps) {
  return (
    <div className={`flex flex-col ${className}`}>
      <Header isMinimal />
      <main className={`flex flex-1 flex-col ${getWallColors(wallIndex)}`}>
        <div className="mt-7 h-2.5 bg-(--rail)" />
        <div className="flex flex-1 justify-center">
          <WallSide
            top={['jacket', 't-shirt']}
            middle={['jeans', 'hoodie']}
            folded="t-shirt-kit"
          />
          <div className="flex min-w-0 flex-[0_1_500px] flex-col px-4 pb-14">
            <HangingTag size="xl">
              <h1 className="text-title-sm text-center font-semibold">
                {title}
              </h1>
              {children}
            </HangingTag>
          </div>
          <WallSide
            top={['dress', 'shirt']}
            middle={['shorts', 'skirt']}
            folded="sweaters"
          />
        </div>
      </main>
    </div>
  );
}
