import { useState } from 'react';
import { toast } from 'react-toastify';

import { SAMPLE_CODES } from './sample-codes';

/** O código de pagamento do design, apresentado como o exemplo que é. */
export function SampleCode({ method }: { method: keyof typeof SAMPLE_CODES }) {
  const { text, imageLabel, viewBox, path, imageClasses, copyLabel } =
    SAMPLE_CODES[method];
  const [hasFailed, setHasFailed] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setHasFailed(false);
      toast.success('Código de exemplo copiado.');
    } catch {
      setHasFailed(true);
    }
  }

  return (
    <div className="flex flex-col items-start gap-4">
      {/* Fundo branco nos dois temas, como todo código para leitura */}
      <svg
        viewBox={viewBox}
        role="img"
        aria-label={imageLabel}
        shapeRendering="crispEdges"
        className={`fill-logo-dark rounded-xl bg-[#ffffff] ${imageClasses}`}
      >
        <path d={path} />
      </svg>
      <p className="font-medium">Código de exemplo: não serve para pagar.</p>
      <code className="text-compact font-sans font-medium wrap-anywhere select-all">
        {text}
      </code>
      <button
        type="button"
        onClick={handleCopy}
        className="bg-accent text-accent-foreground h-[54px] rounded-full px-7 font-semibold"
      >
        {copyLabel}
      </button>
      <p role="status" className="text-danger font-medium empty:-mt-4">
        {hasFailed && 'Não deu para copiar. Selecione o código acima e copie.'}
      </p>
    </div>
  );
}
