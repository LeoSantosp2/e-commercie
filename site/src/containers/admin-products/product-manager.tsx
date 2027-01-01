'use client';

import { useRef, useState, useTransition } from 'react';
import { toast } from 'react-toastify';

import { DeleteDialog } from '@/components/delete-dialog';
import type { Category } from '@/types/category';
import type { ProductImage } from '@/types/image';
import type { Product } from '@/types/product';
import { sendAction } from '@/utils/send-action';

import { openProduct, removeProduct } from './actions';
import {
  getEditButtonId,
  ProductActionsContext,
  type ListMessageContent,
  type ProductReference,
} from './product-actions-context';
import { ProductForm } from './product-form';
import { focusListTitle } from './product-list-section';

interface ProductManagerProps {
  categories: Category[];
  /** O cadastro, que fica escondido durante uma edição. */
  newProduct: React.ReactNode;
  formClassName: string;
  /** A lista de produtos. */
  children: React.ReactNode;
}

function toNotFoundMessage(name: string): ListMessageContent {
  return {
    text: `${name} não existe mais. A lista foi atualizada.`,
    isError: true,
  };
}

export function ProductManager({
  categories,
  newProduct,
  formClassName,
  children,
}: ProductManagerProps) {
  const [editing, setEditing] = useState<{
    product: Product;
    images: ProductImage[];
  }>();
  const [deleting, setDeleting] = useState<ProductReference>();
  const [deleteFailure, setDeleteFailure] = useState<string>();
  const [message, setMessage] = useState<ListMessageContent>();
  const [isSaving, setIsSaving] = useState(false);
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const isLocked = isPending || isSaving;

  function handleEdit({ id, name }: ProductReference) {
    if (isLocked) return;

    if (editing?.product.id === id) {
      // Já está aberto: buscar de novo descartaria o que foi digitado
      setMessage(undefined);
      formRef.current?.querySelector<HTMLElement>('#edit-name')?.focus();
      return;
    }

    setMessage({ text: `Abrindo ${name}...` });
    startTransition(async () => {
      const result = await sendAction(openProduct(id));

      startTransition(() => {
        if (result.status === 'success') {
          setMessage(undefined);
          return setEditing(result);
        }
        setMessage(
          result.status === 'not-found'
            ? toNotFoundMessage(name)
            : {
                text: `Não foi possível abrir ${name}. ${'message' in result ? result.message : ''}`,
                isError: true,
              },
        );
      });
    });
  }

  function handleDelete(product: ProductReference) {
    if (isLocked) return;

    setMessage(undefined);
    setDeleteFailure(undefined);
    setDeleting(product);
  }

  function confirmDelete({ id, name }: ProductReference) {
    if (isPending) return;

    setDeleteFailure(undefined);
    startTransition(async () => {
      const result = await sendAction(removeProduct(id));

      // Em uma transição, a tela muda junto com a lista atualizada
      startTransition(() => {
        if (result.status === 'failed' || result.status === 'invalid') {
          return setDeleteFailure(
            `O produto não foi excluído. ${'message' in result ? result.message : ''}`,
          );
        }

        if (editing?.product.id === id) setEditing(undefined);
        dialogRef.current?.close();
        // O botão usado some junto com o produto
        focusListTitle({ preventScroll: true });

        if (result.status === 'success') toast.success(`${name} foi excluído.`);
        else setMessage(toNotFoundMessage(name));
      });
    });
  }

  /** O foco sai antes de o formulário sumir. */
  function closeEditing(hasListChanged: boolean) {
    const button =
      editing && document.getElementById(getEditButtonId(editing.product.id));

    // Uma lista nova traz outro botão no lugar deste
    if (button && !hasListChanged) button.focus();
    else focusListTitle();
    setEditing(undefined);
  }

  return (
    <ProductActionsContext
      value={{
        isLocked,
        message,
        onEdit: handleEdit,
        onDelete: handleDelete,
        setIsSaving,
      }}
    >
      <section ref={formRef} className={formClassName}>
        {editing && (
          <ProductForm
            key={editing.product.id}
            categories={categories}
            product={editing.product}
            images={editing.images}
            onClose={closeEditing}
            onNotFound={() => {
              setMessage(toNotFoundMessage(editing.product.name));
              focusListTitle();
              setEditing(undefined);
            }}
          />
        )}
        {/* Escondido, o cadastro mantém o que já foi digitado */}
        <div hidden={!!editing}>{newProduct}</div>
      </section>
      {children}
      {deleting && (
        <DeleteDialog
          ref={dialogRef}
          title={`Excluir ${deleting.name}?`}
          description="O produto sai da loja, e as fotos dele também são excluídas. Não dá para desfazer."
          confirmLabel="Excluir produto"
          isPending={isPending}
          failure={deleteFailure}
          onConfirm={() => confirmDelete(deleting)}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </ProductActionsContext>
  );
}
