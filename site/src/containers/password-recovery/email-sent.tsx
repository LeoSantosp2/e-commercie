import Link from 'next/link';

import { AccountLayout } from '@/components/account-layout';

import { ResendLinkButton } from './resend-link-button';

export function EmailSentContainer() {
  return (
    <AccountLayout
      title="Confira seu email"
      description="Se houver uma conta com o email informado, o link chega em instantes. Olhe também a caixa de spam."
      className="min-h-[max(860px,100dvh)]"
    >
      <div className="flex flex-col gap-3.5">
        <div className="flex flex-wrap justify-center gap-x-7">
          <ResendLinkButton />
          <Link
            href="/esqueci-minha-senha"
            className="text-accent inline-flex h-11 items-center font-semibold"
          >
            Usar outro email
          </Link>
        </div>
        {/* Nenhum email é enviado: sem isto, não há como seguir. Remover quando
            a API enviar o link */}
        <div className="border-muted rounded-2xl border-2 border-dashed px-[18px] py-3 text-center">
          <p className="text-muted text-sm">Só no protótipo</p>
          <Link
            href="/esqueci-minha-senha/nova-senha"
            className="inline-flex h-11 items-center font-semibold underline underline-offset-4"
          >
            Abrir o link do email
          </Link>
        </div>
      </div>
    </AccountLayout>
  );
}
