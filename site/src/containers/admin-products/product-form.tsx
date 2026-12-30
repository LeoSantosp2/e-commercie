'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { flushSync } from 'react-dom';
import { toast } from 'react-toastify';

import type { Category } from '@/types/category';
import type { Size } from '@/types/product';
import { getFormErrors, hasErrors, type FormErrors } from '@/utils/form-fields';
import { formatAmount } from '@/utils/format-price';
import { sendAction } from '@/utils/send-action';
import { SIZES } from '@/utils/sizes';

import { addProduct } from './actions';
import { LIST_PATH } from './list-params';
import {
  EMPTY_PRODUCT,
  PRICE_DIGITS,
  PRODUCT_FIELDS,
  STOCK_DIGITS,
  type ProductValues,
} from './product-fields';
import { ProductPreview } from './product-preview';

type FieldName = keyof ProductValues;

const CONTROL_CLASSES =
  'border-muted bg-field placeholder:text-muted aria-invalid:border-danger w-full border placeholder:opacity-100';
const INPUT_CLASSES = `${CONTROL_CLASSES} h-12 rounded-full px-[18px]`;

function getStockId(size: Size) {
  return `stock-${size}`;
}

function keepDigits(text: string, maxLength: number) {
  return text.replace(/\D/g, '').slice(0, maxLength);
}

/** Cadastra um produto e mostra ao lado como ele aparece na loja. */
export function ProductForm({ categories }: { categories: Category[] }) {
  const [values, setValues] = useState(EMPTY_PRODUCT);
  const [wasSubmitted, setWasSubmitted] = useState(false);
  /** Recusas do servidor, que valem até o campo mudar. */
  const [refusals, setRefusals] = useState<FormErrors>({});
  const [failure, setFailure] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  const invalid = getFormErrors(PRODUCT_FIELDS, values);

  function change(changes: Partial<ProductValues>) {
    // Um <select> não tem `readOnly`
    if (isPending) return;

    setValues({ ...values, ...changes });
    setFailure(undefined);
    setRefusals((current) => ({
      ...current,
      ...Object.fromEntries(
        Object.keys(changes).map((name) => [name, undefined]),
      ),
    }));
  }

  /**
   * A formatação reescreve o campo, o que levaria o cursor para o fim. Ele volta
   * para a mesma distância do fim, que não muda com os pontos e os zeros.
   */
  function handlePriceChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const { inputType } = event.nativeEvent as InputEvent;
    let fromEnd = input.value.length - (input.selectionStart ?? 0);

    // Os zeros à esquerda vêm da formatação: "0,05"
    const digits = input.value.replace(/\D/g, '').replace(/^0+/, '');
    // Cortar o excesso mudaria o preço, se o dígito a mais estiver no meio
    const price = digits.length > PRICE_DIGITS ? values.price : digits;

    // O separador apagado volta: sem isto, o cursor não passaria por ele
    if (digits === values.price && inputType === 'deleteContentBackward') {
      fromEnd += 1;
    }

    flushSync(() => change({ price }));
    const caret = Math.max(input.value.length - fromEnd, 0);
    input.setSelectionRange(caret, caret);
  }

  function focusField(name?: FieldName) {
    const id = name === 'stocks' ? getStockId(SIZES[0]) : name;

    if (id) formRef.current?.querySelector<HTMLElement>(`#${id}`)?.focus();
  }

  function focusFirstInvalid(errors: FormErrors) {
    focusField(PRODUCT_FIELDS.find(({ name }) => errors[name])?.name);
  }

  function refuse(errors: FormErrors) {
    setRefusals(errors);
    focusFirstInvalid(errors);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isPending) return;

    setWasSubmitted(true);
    setRefusals({});
    setFailure(undefined);
    if (hasErrors(invalid)) return focusFirstInvalid(invalid);

    startTransition(async () => {
      const result = await sendAction(addProduct(values));

      // Em uma transição, a tela muda junto com a página atualizada
      startTransition(() => {
        if (result.status === 'failed') return setFailure(result.message);
        if (result.status === 'invalid') return refuse(result.errors);
        if (result.status === 'not-found') {
          setValues({ ...values, categoryId: '' });
          return refuse({
            categoryId: 'Essa categoria não existe mais. Escolha outra.',
          });
        }

        setValues(EMPTY_PRODUCT);
        setWasSubmitted(false);
        focusField('name');
        // O produto novo aparece no início da lista, sem busca. Durante o envio,
        // outra página pode ter sido aberta
        const { pathname, search } = window.location;
        if (pathname === LIST_PATH && search) {
          router.push(LIST_PATH, { scroll: false });
        }
        toast.success(`${values.name.trim()} foi cadastrado.`);
      });
    });
  }

  function getError(name: FieldName) {
    return refusals[name] ?? (wasSubmitted ? invalid[name] : undefined);
  }

  function getErrorProps(name: FieldName) {
    const error = getError(name);

    return {
      'aria-invalid': !!error,
      'aria-describedby': error ? `${name}-error` : undefined,
    };
  }

  function renderError(name: FieldName) {
    const error = getError(name);

    return (
      error && (
        <p id={`${name}-error`} className="text-danger text-sm leading-[1.4]">
          {error}
        </p>
      )
    );
  }

  return (
    <div className="flex flex-wrap gap-x-[clamp(24px,3vw,44px)] gap-y-6">
      <form
        ref={formRef}
        noValidate
        aria-labelledby="product-form-title"
        onSubmit={handleSubmit}
        className="flex min-w-0 flex-[3_1_340px] flex-col gap-[18px]"
      >
        <h1 id="product-form-title" className="text-title-md font-semibold">
          Novo produto
        </h1>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] items-start gap-x-6 gap-y-4">
          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="name" className="font-medium">
                Nome
              </label>
              <input
                id="name"
                type="text"
                autoComplete="off"
                required
                value={values.name}
                readOnly={isPending}
                onChange={(event) => change({ name: event.target.value })}
                {...getErrorProps('name')}
                className={INPUT_CLASSES}
              />
              {renderError('name')}
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="description" className="font-medium">
                Descrição
              </label>
              <textarea
                id="description"
                rows={9}
                required
                value={values.description}
                readOnly={isPending}
                onChange={(event) =>
                  change({ description: event.target.value })
                }
                {...getErrorProps('description')}
                className={`${CONTROL_CLASSES} block resize-y rounded-3xl px-[18px] py-3 leading-[1.4]`}
              />
              {renderError('description')}
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="categoryId" className="font-medium">
                Categoria
              </label>
              <select
                id="categoryId"
                required
                value={values.categoryId}
                aria-disabled={isPending}
                onChange={(event) => change({ categoryId: event.target.value })}
                {...getErrorProps('categoryId')}
                className={`${INPUT_CLASSES} cursor-pointer`}
              >
                <option value="">Escolha uma categoria</option>
                {categories.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
              {renderError('categoryId')}
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="price" className="font-medium">
                Preço (R$)
              </label>
              <input
                id="price"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0,00"
                required
                value={values.price && formatAmount(Number(values.price))}
                readOnly={isPending}
                onChange={handlePriceChange}
                {...getErrorProps('price')}
                className={INPUT_CLASSES}
              />
              {renderError('price')}
            </div>
            <fieldset className="@container min-w-0">
              <legend className="mb-1.5 font-medium">
                Estoque por tamanho
              </legend>
              <div className="grid grid-cols-2 gap-2.5 @min-[410px]:grid-cols-4">
                {SIZES.map((size) => (
                  <div key={size} className="relative">
                    <label
                      htmlFor={getStockId(size)}
                      className="pointer-events-none absolute top-3 left-3.5 font-semibold"
                    >
                      {size}
                    </label>
                    <input
                      id={getStockId(size)}
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="0"
                      value={values.stocks[size]}
                      readOnly={isPending}
                      onChange={(event) =>
                        change({
                          stocks: {
                            ...values.stocks,
                            [size]: keepDigits(
                              event.target.value,
                              STOCK_DIGITS,
                            ),
                          },
                        })
                      }
                      {...getErrorProps('stocks')}
                      className={`${CONTROL_CLASSES} h-12 rounded-full pr-3 pl-10 text-right`}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-1.5 empty:hidden">{renderError('stocks')}</div>
            </fieldset>
          </div>
        </div>
        <div className="flex max-w-[420px] flex-col gap-2.5">
          <button
            type="submit"
            // `disabled` tiraria o foco do botão durante o envio
            aria-disabled={isPending}
            className="bg-accent text-accent-foreground h-14 rounded-full px-[26px] font-semibold aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
          >
            {isPending ? 'Cadastrando...' : 'Cadastrar produto'}
          </button>
          <p role="status" className="text-danger font-medium">
            {failure}
          </p>
        </div>
      </form>
      <ProductPreview name={values.name} price={Number(values.price)} />
    </div>
  );
}
