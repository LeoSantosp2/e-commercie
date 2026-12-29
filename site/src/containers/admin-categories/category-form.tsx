'use client';

import { useId, useRef, useState, useTransition } from 'react';

import type { Category } from '@/types/category';
import { sendAction } from '@/utils/send-action';

import { addCategory, renameCategory } from './actions';
import { getNameError, NAME_FIELD } from './category-name';

interface CategoryFormProps {
  /** A categoria a renomear. Sem ela, o formulário cadastra uma nova. */
  category?: Category;
  /** As da tela, para avisar de nomes repetidos sem esperar o servidor. */
  categories: Category[];
  onSave: (name: string) => void;
  onNotFound?: () => void;
  onCancel?: () => void;
}

export function CategoryForm({
  category,
  categories,
  onSave,
  onNotFound,
  onCancel,
}: CategoryFormProps) {
  const [name, setName] = useState(category?.name ?? '');
  const [wasSubmitted, setWasSubmitted] = useState(false);
  /** Recusa do servidor, que vale até o nome mudar. */
  const [refusal, setRefusal] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  const nameError = getNameError(name, categories, category?.id);
  // Durante o envio, a lista pode já ter o nome que acabou de ser salvo
  const error = refusal ?? (wasSubmitted && !isPending ? nameError : undefined);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isPending) return;

    setWasSubmitted(true);
    setRefusal(undefined);
    setFailure(undefined);
    if (nameError) return inputRef.current?.focus();

    startTransition(async () => {
      const result = await sendAction(
        category ? renameCategory(category.id, name) : addCategory(name),
      );

      // Em uma transição, a tela muda junto com a lista atualizada
      startTransition(() => {
        if (result.status === 'failed') return setFailure(result.message);
        if (result.status === 'not-found') return onNotFound?.();
        if (result.status === 'invalid') {
          setRefusal(result.errors.name);
          inputRef.current?.focus();
          return;
        }

        setName('');
        setWasSubmitted(false);
        inputRef.current?.focus();
        onSave(name.trim());
      });
    });
  }

  return (
    <form
      noValidate
      aria-labelledby={`${id}-title`}
      onSubmit={handleSubmit}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !isPending) onCancel?.();
      }}
      className="flex flex-1 flex-col gap-3.5"
    >
      <h2 id={`${id}-title`} className="text-panel font-semibold">
        {category ? 'Editar categoria' : 'Nova categoria'}
      </h2>
      <div className="flex flex-1 flex-col gap-1.5">
        <label
          htmlFor={`${id}-name`}
          className={category ? 'sr-only' : 'font-medium'}
        >
          {category ? 'Nome da categoria' : NAME_FIELD.label}
        </label>
        <input
          ref={inputRef}
          id={`${id}-name`}
          type="text"
          autoComplete={NAME_FIELD.autoComplete}
          // Só ao editar, quando o botão usado acabou de sumir
          autoFocus={!!category}
          required
          value={name}
          readOnly={isPending}
          onChange={(event) => {
            setName(event.target.value);
            setRefusal(undefined);
            setFailure(undefined);
          }}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className="border-muted focus-visible:border-accent focus-visible:shadow-accent aria-invalid:not-focus-visible:border-danger h-11 w-full border-b-2 text-lg focus-visible:shadow-[0_2px_0] focus-visible:outline-hidden"
        />
        {error && (
          <p id={`${id}-error`} className="text-danger text-sm leading-[1.4]">
            {error}
          </p>
        )}
        <p role="status" className="text-danger text-sm leading-[1.4]">
          {failure}
        </p>
      </div>
      <div className="mb-1.5 flex items-center gap-[18px]">
        <button
          type="submit"
          aria-disabled={isPending}
          className={`bg-accent text-accent-foreground h-12 rounded-full px-[26px] font-semibold aria-disabled:cursor-not-allowed aria-disabled:opacity-70 ${category ? '' : 'flex-1'}`}
        >
          {category
            ? isPending
              ? 'Salvando...'
              : 'Salvar'
            : isPending
              ? 'Cadastrando...'
              : 'Cadastrar'}
        </button>
        {category && (
          <button
            type="button"
            disabled={isPending}
            onClick={onCancel}
            className="h-11 font-medium underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-70"
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
