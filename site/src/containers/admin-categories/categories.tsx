'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { toast } from 'react-toastify';

import { HangingTag } from '@/components/hanging-tag';
import type { Category } from '@/types/category';
import { sendAction } from '@/utils/send-action';

import { addCategory, removeCategory, type DeleteResult } from './actions';
import { CategoryDetails, formatProductCount } from './category-details';
import { CategoryForm } from './category-form';
import type { CategoryWithCount } from './get-categories';

interface Message {
  text: string;
  isError?: boolean;
  /** Nome da categoria excluída, que pode ser cadastrada de novo. */
  removedName?: string;
}

const TITLE_ID = 'categories-title';

function getEditButtonId(id: string) {
  return `edit-category-${id}`;
}

function formatCategoryCount(count: number) {
  if (count === 0) return 'Nenhuma categoria ainda';

  return count === 1 ? '1 categoria' : `${count} categorias`;
}

function toNotFoundMessage(name: string): Message {
  return {
    text: `${name} não existe mais. A lista foi atualizada.`,
    isError: true,
  };
}

function toDeleteMessage(name: string, result: DeleteResult): Message {
  switch (result.status) {
    case 'success':
      return { text: `${name} foi excluída.`, removedName: name };
    case 'has-products': {
      const { productCount } = result;
      return {
        text: `${name} tem ${formatProductCount(productCount)}. Mude a categoria ${productCount === 1 ? 'dele' : 'deles'} antes de excluir.`,
        isError: true,
      };
    }
    case 'not-found':
      return toNotFoundMessage(name);
    default:
      return {
        text: `${name} não foi excluída. ${'message' in result ? result.message : ''}`,
        isError: true,
      };
  }
}

/** Uma etiqueta por categoria. A primeira cadastra uma nova. */
export function Categories({
  categories,
}: {
  categories: CategoryWithCount[];
}) {
  const [message, setMessage] = useState<Message>();
  const [editingId, setEditingId] = useState<string>();
  /** Elemento que recebe o foco se o controle usado sumir da tela. */
  const [nextFocus, setNextFocus] = useState<{ id: string }>();
  const [isPending, startTransition] = useTransition();
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (nextFocus && document.activeElement === document.body) {
      document.getElementById(nextFocus.id)?.focus();
    }
  }, [nextFocus]);

  // A mensagem fica no topo, e a etiqueta usada pode estar bem abaixo
  useEffect(() => {
    if (message) statusRef.current?.scrollIntoView({ block: 'nearest' });
  }, [message]);

  function closeEditing(id: string, focusId: string) {
    // Durante o envio, outra categoria pode ter sido aberta para edição
    setEditingId((current) => (current === id ? undefined : current));
    setNextFocus({ id: focusId });
  }

  function handleDelete({ id, name }: Category) {
    if (isPending) return;

    setMessage(undefined);
    startTransition(async () => {
      const result = await sendAction(removeCategory(id));

      // Em uma transição, a tela muda junto com a lista atualizada
      startTransition(() => {
        setMessage(toDeleteMessage(name, result));
        setNextFocus({ id: TITLE_ID });
      });
    });
  }

  /** A API não restaura: a categoria volta com outro id, no fim da lista. */
  function handleUndo(name: string) {
    if (isPending) return;

    startTransition(async () => {
      const result = await sendAction(addCategory(name));

      if (result.status === 'success') {
        toast.success(`${name} voltou para a lista.`);
      }
      startTransition(() => {
        setNextFocus({ id: TITLE_ID });

        if (result.status === 'success') return setMessage(undefined);
        if (result.status === 'failed') {
          return setMessage({
            text: `${name} não voltou para a lista. ${result.message}`,
            isError: true,
            removedName: name,
          });
        }
        setMessage({
          text: `${name} não voltou para a lista: já existe uma categoria com esse nome.`,
          isError: true,
        });
      });
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
          <h1
            id={TITLE_ID}
            tabIndex={-1}
            className="text-title-lg font-semibold"
          >
            Categorias
          </h1>
          <span className="text-lg font-medium">
            {formatCategoryCount(categories.length)}
          </span>
        </div>
        <div
          ref={statusRef}
          role="status"
          className={`flex scroll-mt-4 flex-wrap items-center gap-x-3.5 font-medium wrap-anywhere ${message?.isError ? 'text-danger' : ''}`}
        >
          {message?.text}
          {message?.removedName && (
            <button
              type="button"
              aria-disabled={isPending}
              onClick={() =>
                message.removedName && handleUndo(message.removedName)
              }
              className="text-foreground h-11 underline underline-offset-4 aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
            >
              Desfazer
            </button>
          )}
        </div>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-x-7 gap-y-10">
        <Tag>
          <CategoryForm
            categories={categories}
            onSave={(name) => {
              setMessage(undefined);
              toast.success(`${name} foi cadastrada.`);
            }}
          />
        </Tag>
        {categories.map((category) => {
          const { id, name } = category;
          const editButtonId = getEditButtonId(id);

          return (
            <Tag key={id}>
              {id === editingId ? (
                <CategoryForm
                  category={category}
                  categories={categories}
                  onSave={(newName) => {
                    closeEditing(id, editButtonId);
                    toast.success(`${newName} foi atualizada.`);
                  }}
                  onNotFound={() => {
                    closeEditing(id, TITLE_ID);
                    setMessage(toNotFoundMessage(name));
                  }}
                  onCancel={() => closeEditing(id, editButtonId)}
                />
              ) : (
                <CategoryDetails
                  category={category}
                  editButtonId={editButtonId}
                  isLocked={isPending}
                  onEdit={() => {
                    setMessage(undefined);
                    setEditingId(id);
                  }}
                  onDelete={() => handleDelete(category)}
                />
              )}
            </Tag>
          );
        })}
      </ul>
    </div>
  );
}

/** Cada etiqueta desenha a arara de ponta a ponta: a sobra é cortada. */
function Tag({ children }: { children: React.ReactNode }) {
  return (
    <li className="relative flex min-w-0 flex-col before:absolute before:top-0 before:-left-[1500px] before:h-2.5 before:w-[4500px] before:bg-(--rail)">
      <HangingTag size="xs">{children}</HangingTag>
    </li>
  );
}
