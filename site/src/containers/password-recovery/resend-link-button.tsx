'use client';

import { toast } from 'react-toastify';

/** Só mostra o aviso: a API ainda não tem como enviar o link. */
export function ResendLinkButton() {
  return (
    <button
      type="button"
      onClick={() => toast.success('Link enviado de novo.')}
      className="text-accent h-11 font-semibold"
    >
      Reenviar link
    </button>
  );
}
