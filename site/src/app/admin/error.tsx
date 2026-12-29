'use client';

import { AdminErrorContainer } from '@/containers/admin-error';

export default function AdminError({ reset }: { reset: () => void }) {
  return <AdminErrorContainer reset={reset} />;
}
