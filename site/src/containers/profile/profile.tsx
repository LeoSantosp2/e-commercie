'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { toast } from 'react-toastify';

import { HangingTag } from '@/components/hanging-tag';
import type { Address, Customer } from '@/types/customer';
import { getFormErrors, hasErrors } from '@/utils/form-fields';
import { sendAction } from '@/utils/send-action';

import { addAddress, removeAddress } from './actions';
import {
  ADDRESS_FIELDS,
  getAddressTitle,
  toAddressValues,
  type AddressValues,
} from './address';
import { AddressDetails } from './address-details';
import { AddressForm } from './address-form';
import { PersonalDataForm } from './personal-data-form';

interface Message {
  text: string;
  isError?: boolean;
  /** Endereço excluído, que pode ser cadastrado de novo. */
  removed?: AddressValues;
}

const TITLE_ID = 'profile-title';
const ADD_BUTTON_ID = 'add-address';
/** No lugar do id do endereço em edição. */
const NEW_ADDRESS = 'new';

function getEditButtonId(id: string) {
  return `edit-address-${id}`;
}

function toNotFoundMessage(title: string): Message {
  return {
    text: `${title} não existe mais. A lista foi atualizada.`,
    isError: true,
  };
}

/** Os dados pessoais em uma etiqueta e, ao lado, uma por endereço. */
export function Profile({ customer }: { customer: Customer }) {
  const [message, setMessage] = useState<Message>();
  const [editingId, setEditingId] = useState<string>();
  /** Elemento que recebe o foco se o controle usado sumir da tela. */
  const [nextFocus, setNextFocus] = useState<{ id: string }>();
  const [isPending, startTransition] = useTransition();
  const saveTransition = useTransition();
  const statusRef = useRef<HTMLDivElement>(null);

  // Abrir outro formulário esconderia o resultado do que está sendo enviado
  const isLocked = isPending || saveTransition[0];

  useEffect(() => {
    if (nextFocus && document.activeElement === document.body) {
      document.getElementById(nextFocus.id)?.focus();
    }
  }, [nextFocus]);

  // A mensagem fica no topo, e a etiqueta usada pode estar bem abaixo
  useEffect(() => {
    if (message) statusRef.current?.scrollIntoView({ block: 'nearest' });
  }, [message]);

  function openForm(id: string) {
    if (isLocked) return;

    setMessage(undefined);
    setEditingId(id);
  }

  function closeForm(focusId: string) {
    setEditingId(undefined);
    setNextFocus({ id: focusId });
  }

  function handleDelete(address: Address) {
    if (isLocked) return;

    const values = toAddressValues(address);
    const title = getAddressTitle(values);

    setMessage(undefined);
    startTransition(async () => {
      const result = await sendAction(removeAddress(address.id));

      // Em uma transição, a tela muda junto com a lista atualizada
      startTransition(() => {
        setNextFocus({ id: TITLE_ID });

        if (result.status === 'success') {
          // A API não aceitaria de volta um endereço incompleto
          const isComplete = !hasErrors(getFormErrors(ADDRESS_FIELDS, values));

          return setMessage({
            text: `${title} foi excluído.`,
            removed: isComplete ? values : undefined,
          });
        }
        if (result.status === 'not-found') {
          return setMessage(toNotFoundMessage(title));
        }
        setMessage({
          text: `${title} não foi excluído. ${'message' in result ? result.message : ''}`,
          isError: true,
        });
      });
    });
  }

  /** A API não restaura: o endereço volta com outro id, no fim da lista. */
  function handleUndo(removed: AddressValues) {
    if (isLocked) return;

    const title = getAddressTitle(removed);

    startTransition(async () => {
      const result = await sendAction(addAddress(removed));

      if (result.status === 'success') {
        toast.success(`${title} voltou para a lista.`);
      }
      startTransition(() => {
        setNextFocus({ id: TITLE_ID });
        setMessage(
          result.status === 'success'
            ? undefined
            : {
                text: `${title} não voltou para a lista. ${'message' in result ? result.message : ''}`,
                isError: true,
                removed,
              },
        );
      });
    });
  }

  return (
    <>
      <div className="px-gutter flex flex-wrap items-center gap-x-7 pt-[clamp(20px,2.5vw,36px)] pb-6">
        <h1 id={TITLE_ID} tabIndex={-1} className="text-title-xl font-semibold">
          Meu perfil
        </h1>
        <div
          ref={statusRef}
          role="status"
          className={`flex scroll-mt-4 flex-wrap items-center gap-x-3.5 font-medium wrap-anywhere ${message?.isError ? 'text-danger' : ''}`}
        >
          {message?.text}
          {message?.removed && (
            <button
              type="button"
              aria-disabled={isLocked}
              onClick={() => message.removed && handleUndo(message.removed)}
              className="text-foreground h-11 underline underline-offset-4 aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
            >
              Desfazer
            </button>
          )}
        </div>
      </div>
      <div className="h-2.5 bg-(--rail)" />
      <div className="px-gutter flex flex-col gap-x-[clamp(24px,3vw,44px)] gap-y-8 pb-16 min-[901px]:flex-row min-[901px]:items-start">
        <section
          aria-labelledby="personal-data-title"
          className="min-w-0 min-[901px]:flex-[1_1_340px]"
        >
          <HangingTag size="md">
            <h2
              id="personal-data-title"
              className="text-center text-3xl font-semibold"
            >
              Dados pessoais
            </h2>
            <PersonalDataForm customer={customer} />
          </HangingTag>
        </section>
        <section
          aria-labelledby="addresses-title"
          className="min-w-0 min-[901px]:-mt-2.5 min-[901px]:flex-[2_1_340px]"
        >
          <h2 id="addresses-title" className="sr-only">
            Endereços
          </h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,330px),1fr))] items-start gap-x-7 gap-y-9">
            {customer.addresses.map((address) => {
              const { id } = address;
              const editButtonId = getEditButtonId(id);

              return (
                <AddressTag key={id}>
                  {id === editingId ? (
                    <AddressForm
                      address={address}
                      transition={saveTransition}
                      onSave={(values) => {
                        closeForm(editButtonId);
                        toast.success(
                          `${getAddressTitle(values)} foi atualizado.`,
                        );
                      }}
                      onNotFound={() => {
                        closeForm(TITLE_ID);
                        setMessage(
                          toNotFoundMessage(
                            getAddressTitle(toAddressValues(address)),
                          ),
                        );
                      }}
                      onCancel={() => closeForm(editButtonId)}
                    />
                  ) : (
                    <AddressDetails
                      address={address}
                      editButtonId={editButtonId}
                      isLocked={isLocked}
                      onEdit={() => openForm(id)}
                      onDelete={() => handleDelete(address)}
                    />
                  )}
                </AddressTag>
              );
            })}
            <AddressTag>
              {editingId === NEW_ADDRESS ? (
                <AddressForm
                  transition={saveTransition}
                  onSave={(values) => {
                    closeForm(ADD_BUTTON_ID);
                    toast.success(`${getAddressTitle(values)} foi adicionado.`);
                  }}
                  onCancel={() => closeForm(ADD_BUTTON_ID)}
                />
              ) : (
                <button
                  type="button"
                  id={ADD_BUTTON_ID}
                  aria-disabled={isLocked}
                  onClick={() => openForm(NEW_ADDRESS)}
                  className="border-muted flex min-h-[132px] flex-col items-center justify-center gap-2 rounded-[14px] border-2 border-dashed font-semibold aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Adicionar endereço
                </button>
              )}
            </AddressTag>
          </ul>
        </section>
      </div>
    </>
  );
}

/**
 * Cada etiqueta desenha a arara até o fim da página, que corta a sobra. À
 * esquerda, ela para antes dos dados pessoais, exceto com as colunas empilhadas.
 */
function AddressTag({ children }: { children: React.ReactNode }) {
  return (
    <li className="relative flex min-w-0 flex-col before:absolute before:top-0 before:-left-[60px] before:h-2.5 before:w-[3000px] before:bg-(--rail) min-[901px]:before:-left-4">
      <HangingTag size="xs">{children}</HangingTag>
    </li>
  );
}
