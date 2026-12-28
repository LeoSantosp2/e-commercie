import { Header } from '@/components/header';
import { Notice } from '@/components/notice';
import { RetryButton } from '@/components/retry-button';

/** Página exibida quando a API falha e não há nada para mostrar. */
export function LoadError({ message }: { message: string }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="px-gutter">
        <Notice message={message}>
          <RetryButton />
        </Notice>
      </main>
    </div>
  );
}
