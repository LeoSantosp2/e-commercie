'use client';

import { Slide, ToastContainer, type CloseButtonProps } from 'react-toastify';

function CloseButton({ closeToast }: CloseButtonProps) {
  return (
    <button
      type="button"
      aria-label="Fechar aviso"
      onClick={() => closeToast(true)}
      className="-my-2 -mr-2 ml-auto grid size-11 flex-none place-items-center"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M5 5l14 14M19 5L5 19" />
      </svg>
    </button>
  );
}

/**
 * Onde aparecem as mensagens de sucesso, criadas com `toast.success`. As cores
 * vêm do globals.css e seguem o tema do site, inclusive nos avisos já abertos.
 */
export function Toaster() {
  return (
    <ToastContainer
      aria-label="Avisos (Alt+T)"
      // O contêiner já é anunciado: o papel padrão, "alert", repetiria o texto
      role="group"
      closeButton={CloseButton}
      closeOnClick={false}
      hideProgressBar
      transition={Slide}
    />
  );
}
