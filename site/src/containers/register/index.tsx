import Link from 'next/link';

import { HangingTag } from '@/components/hanging-tag';
import { Header } from '@/components/header';
import { getWallColors } from '@/utils/wall-colors';

import { RegisterForm } from './register-form';
import { WallSide } from './wall-side';

export function RegisterContainer() {
  return (
    <div className="flex min-h-[max(1010px,100dvh)] flex-col">
      <Header isMinimal />
      <main className={`flex flex-1 flex-col ${getWallColors(1)}`}>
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
                Crie sua conta
              </h1>
              <RegisterForm />
              <div className="border-muted flex flex-col items-center border-t-2 border-dashed pt-3.5">
                <p className="flex items-center gap-1.5">
                  Já tem conta?
                  <Link
                    href="/login"
                    className="text-accent inline-flex min-h-11 items-center font-semibold"
                  >
                    Entrar
                  </Link>
                </p>
                <Link
                  href="/esqueci-minha-senha"
                  className="text-accent inline-flex min-h-11 items-center font-semibold"
                >
                  Esqueci minha senha
                </Link>
              </div>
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
