'use client';

import Form from 'next/form';
import { useState } from 'react';

import { LIST_PATH } from './list-params';

/** Uma busca nova volta à página 1. O campo mantém o foco após o envio. */
export function SearchForm({ query }: { query: string }) {
  const [text, setText] = useState(query);
  const [shownQuery, setShownQuery] = useState(query);
  const [sentQuery, setSentQuery] = useState<string>();

  // A busca também muda por fora, ao voltar no navegador ou após um cadastro.
  // A enviada daqui não: o campo pode já ter um texto mais novo
  if (query !== shownQuery) {
    setShownQuery(query);
    setSentQuery(undefined);
    if (query !== sentQuery) setText(query);
  }

  return (
    <Form
      action={LIST_PATH}
      scroll={false}
      role="search"
      onSubmit={() => setSentQuery(text.trim())}
      className="w-full max-w-[300px]"
    >
      <input
        type="search"
        name="q"
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-label="Pesquisar produto"
        placeholder="Pesquisar produto"
        autoComplete="off"
        className="border-muted bg-field placeholder:text-muted h-12 w-full rounded-full border px-[18px] placeholder:opacity-100"
      />
    </Form>
  );
}
