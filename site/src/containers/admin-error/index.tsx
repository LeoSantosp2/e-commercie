'use client';

import { useRouter } from 'next/navigation';

import { AdminHeader } from '@/components/admin-header';
import { Notice } from '@/components/notice';
import { RetryButton } from '@/components/retry-button';

export function AdminErrorContainer({ reset }: { reset: () => void }) {
  const router = useRouter();

  return (
    <div className="flex min-h-dvh flex-col">
      <AdminHeader />
      <main className="px-gutter">
        <Notice message="Não foi possível abrir esta página agora. Tente novamente em instantes.">
          <RetryButton
            onRetry={async () => {
              // Sozinho, `reset` mostraria o mesmo erro, sem consultar a API
              router.refresh();
              reset();
            }}
          />
        </Notice>
      </main>
    </div>
  );
}
