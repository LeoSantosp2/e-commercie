'use client';

import { useEffect, useRef } from 'react';

interface DeleteDialogProps {
  ref: React.RefObject<HTMLDialogElement | null>;
  title: string;
  /** O que se perde com a exclusão. */
  description: string;
  confirmLabel: string;
  isPending: boolean;
  failure?: string;
  onConfirm: () => void;
  /** Chamada ao fechar de qualquer forma, também com Esc. */
  onClose: () => void;
}

/** Abre ao ser montado. Ao fechar, o navegador devolve o foco ao botão usado. */
export function DeleteDialog({
  ref,
  title,
  description,
  confirmLabel,
  isPending,
  failure,
  onConfirm,
  onClose,
}: DeleteDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    // Em desenvolvimento, o React roda o efeito duas vezes
    if (!dialog || dialog.open) return;

    dialog.showModal();
    // Sem isto, o foco iria para o botão de excluir
    cancelRef.current?.focus();
  }, [ref]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="delete-title"
      aria-describedby="delete-description"
      onCancel={(event) => {
        if (isPending) event.preventDefault();
      }}
      onClose={onClose}
      className="bg-background text-foreground m-auto w-[calc(100%-2rem)] max-w-[460px] rounded-3xl p-[clamp(20px,2.5vw,32px)] backdrop:bg-[rgb(0_0_0/0.5)]"
    >
      <div className="flex flex-col gap-4">
        <h2
          id="delete-title"
          className="text-panel font-semibold wrap-anywhere"
        >
          {title}
        </h2>
        <p id="delete-description">{description}</p>
        <p role="status" className="text-danger font-medium empty:sr-only">
          {failure}
        </p>
        <div className="flex flex-wrap items-center gap-x-[18px] gap-y-2">
          <button
            type="button"
            aria-disabled={isPending}
            onClick={onConfirm}
            className="bg-danger text-background h-12 rounded-full px-[26px] font-semibold aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
          >
            {isPending ? 'Excluindo...' : confirmLabel}
          </button>
          <button
            ref={cancelRef}
            type="button"
            aria-disabled={isPending}
            onClick={() => {
              if (!isPending) ref.current?.close();
            }}
            className="h-11 font-medium underline underline-offset-4 aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
          >
            Cancelar
          </button>
        </div>
      </div>
    </dialog>
  );
}
