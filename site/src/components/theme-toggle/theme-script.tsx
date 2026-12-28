import { THEME_STORAGE_KEY } from './storage-key';

const script = `try{if(localStorage.getItem('${THEME_STORAGE_KEY}')==='dark')document.documentElement.dataset.theme='dark'}catch{}`;

/**
 * Aplica o tema salvo antes da primeira pintura, para a página não piscar no
 * tema errado. Deve ficar no `<head>`.
 */
export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
