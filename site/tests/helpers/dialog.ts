/**
 * O jsdom não abre nem fecha um `<dialog>`. Imita o navegador: ao abrir, o foco
 * vai para o primeiro botão; ao fechar, volta para onde estava, e só depois vem
 * o evento `close`.
 */
export function mockDialog() {
  let opener: Element | null = null;

  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) {
      opener = document.activeElement;
      this.open = true;
      this.querySelector('button')?.focus();
    },
    close(this: HTMLDialogElement) {
      if (!this.open) return;

      this.open = false;
      if (opener instanceof HTMLElement) opener.focus();
      queueMicrotask(() => this.dispatchEvent(new Event('close')));
    },
  });
}

/** Esc em um diálogo aberto: ele fecha, se a tela não impedir. */
export function pressEscape(dialog: HTMLDialogElement) {
  const wasAllowed = dialog.dispatchEvent(
    new Event('cancel', { cancelable: true }),
  );

  if (wasAllowed) dialog.close();
}
