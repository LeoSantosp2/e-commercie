'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { flushSync } from 'react-dom';
import { toast } from 'react-toastify';

import type { Category } from '@/types/category';
import type { ProductImage } from '@/types/image';
import type { Product, Size } from '@/types/product';
import { getFormErrors, hasErrors, type FormErrors } from '@/utils/form-fields';
import { formatAmount } from '@/utils/format-price';
import { sendAction } from '@/utils/send-action';
import { SIZES } from '@/utils/sizes';

import {
  addProduct,
  editProduct,
  refreshProducts,
  removeImage,
  uploadImage,
} from './actions';
import { LIST_PATH } from './list-params';
import { useProductActions } from './product-actions-context';
import {
  EMPTY_PRODUCT,
  PRICE_DIGITS,
  PRODUCT_FIELDS,
  STOCK_DIGITS,
  toProductValues,
  type ProductValues,
} from './product-fields';
import {
  COUNT_ERROR,
  getImageError,
  MAX_IMAGES,
  type NewImage,
} from './product-images';
import { ProductImagesField } from './product-images-field';
import { ProductPreview } from './product-preview';

type FieldName = keyof ProductValues;

const CONTROL_CLASSES =
  'border-muted bg-field placeholder:text-muted aria-invalid:border-danger w-full border placeholder:opacity-100';
const INPUT_CLASSES = `${CONTROL_CLASSES} h-12 rounded-full px-[18px]`;

const CATEGORY_ERROR = 'Essa categoria não existe mais. Escolha outra.';

interface ProductFormProps {
  categories: Category[];
  /** O produto a editar. Sem ele, o formulário cadastra um novo. */
  product?: Product;
  /** As que o produto já tem. */
  images?: ProductImage[];
  /** Fecha a edição. `hasListChanged` diz se a lista foi buscada de novo. */
  onClose?: (hasListChanged: boolean) => void;
  /** O produto em edição foi excluído. */
  onNotFound?: () => void;
}

function keepDigits(text: string, maxLength: number) {
  return text.replace(/\D/g, '').slice(0, maxLength);
}

/** Cadastra ou edita um produto e mostra ao lado como ele aparece na loja. */
export function ProductForm({
  categories,
  product,
  images: initialImages = [],
  onClose,
  onNotFound,
}: ProductFormProps) {
  const [values, setValues] = useState(
    product ? toProductValues(product) : EMPTY_PRODUCT,
  );
  /** Cadastrado aqui, mas ainda com fotos por enviar. */
  const [createdId, setCreatedId] = useState<string>();
  const [images, setImages] = useState(initialImages);
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<NewImage[]>([]);
  const [imageErrors, setImageErrors] = useState<string[]>([]);
  /** Fotos mudaram na API, mas a lista ainda não foi buscada de novo. */
  const [hasUnlistedImages, setHasUnlistedImages] = useState(false);
  const [progress, setProgress] = useState<string>();
  const [wasSubmitted, setWasSubmitted] = useState(false);
  /** Recusas do servidor, que valem até o campo mudar. */
  const [refusals, setRefusals] = useState<FormErrors>({});
  const [failure, setFailure] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { setIsSaving } = useProductActions();
  const formRef = useRef<HTMLFormElement>(null);
  /** Endereços locais das fotos, que ocupam memória até serem liberados. */
  const urlsRef = useRef(new Set<string>());

  useEffect(() => {
    const urls = urlsRef.current;

    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const productId = product?.id ?? createdId;
  /** Os dois formulários ficam na página durante uma edição. */
  const idPrefix = product ? 'edit-' : '';
  const titleId = `${idPrefix}product-form-title`;

  const keptImages = images.filter(({ id }) => !removedIds.includes(id));
  // Como na API: sem a principal, a próxima toma o lugar dela
  const mainImage =
    keptImages.find(({ isPrimary }) => isPrimary) ?? keptImages[0];
  const mainFileUrl = mainImage ? undefined : newImages[0]?.url;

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

  function getId(name: string) {
    return `${idPrefix}${name}`;
  }

  function getStockId(size: Size) {
    return getId(`stock-${size}`);
  }

  function addImages(files: File[]) {
    if (isPending) return;

    const accepted = files.filter((file) => !getImageError(file));
    const pendingCount = newImages.filter(({ isSent }) => !isSent).length;
    // Fotos já enviadas voltam a ficar pendentes se o produto for excluído, e o
    // total pode passar do limite
    const room = Math.max(MAX_IMAGES - pendingCount, 0);
    const errors = files.flatMap((file) => getImageError(file) ?? []);
    if (accepted.length > room) errors.push(COUNT_ERROR);

    const added = accepted.slice(0, room).map((file) => {
      const url = URL.createObjectURL(file);
      urlsRef.current.add(url);

      return { url, file, isSent: false };
    });

    setNewImages([...newImages, ...added]);
    setImageErrors(errors);
    setFailure(undefined);
  }

  function releaseUrl(url: string) {
    URL.revokeObjectURL(url);
    urlsRef.current.delete(url);
  }

  function discardImage(url: string) {
    releaseUrl(url);
    setNewImages(newImages.filter((image) => image.url !== url));
    setImageErrors([]);
    setFailure(undefined);
  }

  function toggleRemoval(id: string) {
    setRemovedIds(
      removedIds.includes(id)
        ? removedIds.filter((removedId) => removedId !== id)
        : [...removedIds, id],
    );
    setFailure(undefined);
  }

  /** Volta ao cadastro vazio. */
  function reset() {
    newImages.forEach(({ url }) => releaseUrl(url));
    setValues(EMPTY_PRODUCT);
    setCreatedId(undefined);
    setNewImages([]);
    setImageErrors([]);
    setHasUnlistedImages(false);
    setFailure(undefined);
    setRefusals({});
    setWasSubmitted(false);
    focusField('name');
  }

  function focusField(name?: FieldName) {
    if (!name) return;

    const id = name === 'stocks' ? getStockId(SIZES[0]) : getId(name);
    formRef.current?.querySelector<HTMLElement>(`#${id}`)?.focus();
  }

  function focusFirstInvalid(errors: FormErrors) {
    focusField(PRODUCT_FIELDS.find(({ name }) => errors[name])?.name);
  }

  function refuse(errors: FormErrors) {
    setRefusals(errors);
    focusFirstInvalid(errors);
  }

  /**
   * Envia as fotos novas e depois remove as marcadas: se algo falhar, o produto
   * não fica sem foto. Para na primeira falha e a devolve. O que deu certo é
   * marcado na hora, para não se repetir em outra tentativa.
   */
  async function saveImages(id: string) {
    const pending = newImages.filter(({ isSent }) => !isSent);

    for (const [index, { url, file }] of pending.entries()) {
      setProgress(`Enviando foto ${index + 1} de ${pending.length}...`);
      const data = new FormData();
      data.append('image', file);

      const result = await sendAction(uploadImage(id, data));
      if (result.status !== 'success') return result;

      setHasUnlistedImages(true);
      setNewImages((current) =>
        current.map((image) =>
          image.url === url ? { ...image, isSent: true } : image,
        ),
      );
    }

    for (const removedId of removedIds) {
      setProgress('Removendo fotos...');

      const result = await sendAction(removeImage(removedId));
      if (result.status !== 'success') return result;

      setHasUnlistedImages(true);
      setImages((current) => current.filter((image) => image.id !== removedId));
      setRemovedIds((current) => current.filter((item) => item !== removedId));
    }

    // Só no fim: após uma falha, a página também falharia
    if (pending.length > 0 || removedIds.length > 0 || hasUnlistedImages) {
      await sendAction(refreshProducts());
    }
  }

  /** O produto foi excluído por outro funcionário. */
  function handleProductNotFound() {
    if (product) return onNotFound?.();

    setCreatedId(undefined);
    setHasUnlistedImages(false);
    setNewImages((current) =>
      current.map((image) => ({ ...image, isSent: false })),
    );
    setFailure(
      `${values.name.trim()} foi excluído da loja. Envie de novo para cadastrar outra vez.`,
    );
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isPending) return;

    setWasSubmitted(true);
    setRefusals({});
    setFailure(undefined);
    if (hasErrors(invalid)) return focusFirstInvalid(invalid);

    setIsSaving(true);

    startTransition(async () => {
      const result = await sendAction(
        productId ? editProduct(productId, values) : addProduct(values),
      );
      const newId =
        'id' in result && typeof result.id === 'string' ? result.id : undefined;
      const savedId = productId ?? newId;
      const imagesResult =
        result.status === 'success' && savedId
          ? await saveImages(savedId)
          : undefined;

      setProgress(undefined);

      // Em uma transição, a tela muda junto com a página atualizada
      startTransition(() => {
        setIsSaving(false);

        if (result.status === 'failed') return setFailure(result.message);
        if (result.status === 'invalid') return refuse(result.errors);
        if (result.status === 'not-found' && productId) {
          return handleProductNotFound();
        }
        // No cadastro, só a categoria pode não existir
        if (result.status !== 'success') {
          setValues({ ...values, categoryId: '' });
          return refuse({ categoryId: CATEGORY_ERROR });
        }
        if (imagesResult?.status === 'not-found') {
          return handleProductNotFound();
        }

        const name = values.name.trim();

        if (imagesResult) {
          if (!product) setCreatedId(savedId);
          return setFailure(
            `${name} foi ${product ? 'salvo' : 'cadastrado'}, mas nem todas as mudanças nas fotos deram certo. Envie de novo: só o que falta nas fotos será repetido, sem duplicar o produto. ${'message' in imagesResult ? `Motivo: ${imagesResult.message}` : ''}`,
          );
        }

        if (product) {
          onClose?.(true);
          toast.success(`${name} foi atualizado.`);
          return;
        }

        reset();
        // O produto novo aparece no início da lista, sem busca. Durante o envio,
        // outra página pode ter sido aberta
        const { pathname, search } = window.location;
        if (pathname === LIST_PATH && search) {
          router.push(LIST_PATH, { scroll: false });
        }
        toast.success(`${name} foi cadastrado.`);
      });
    });
  }

  /** Desiste da edição, ou das fotos que faltam em um produto já cadastrado. */
  function handleLeave() {
    if (isPending) return;

    startTransition(async () => {
      if (hasUnlistedImages) await sendAction(refreshProducts());

      startTransition(() => {
        if (product) onClose?.(hasUnlistedImages);
        else reset();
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
      'aria-describedby': error ? `${getId(name)}-error` : undefined,
    };
  }

  function renderError(name: FieldName) {
    const error = getError(name);

    return (
      error && (
        <p
          id={`${getId(name)}-error`}
          className="text-danger text-sm leading-[1.4]"
        >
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
        aria-labelledby={titleId}
        onSubmit={handleSubmit}
        className="flex min-w-0 flex-[3_1_340px] flex-col gap-[18px]"
      >
        <h1 id={titleId} className="text-title-md font-semibold">
          {productId ? 'Editar produto' : 'Novo produto'}
        </h1>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] items-start gap-x-6 gap-y-4">
          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={getId('name')} className="font-medium">
                Nome
              </label>
              <input
                id={getId('name')}
                // Só ao editar, para levar da lista até aqui
                autoFocus={!!product}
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
              <label htmlFor={getId('description')} className="font-medium">
                Descrição
              </label>
              <textarea
                id={getId('description')}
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
              <label htmlFor={getId('categoryId')} className="font-medium">
                Categoria
              </label>
              <select
                id={getId('categoryId')}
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
              <label htmlFor={getId('price')} className="font-medium">
                Preço (R$)
              </label>
              <input
                id={getId('price')}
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
            <ProductImagesField
              id={getId('images')}
              images={images}
              removedIds={removedIds}
              newImages={newImages}
              mainKey={mainImage?.id ?? mainFileUrl}
              errors={imageErrors}
              isLocked={isPending}
              onAdd={addImages}
              onDiscard={discardImage}
              onToggleRemoval={toggleRemoval}
            />
          </div>
        </div>
        <div className="flex max-w-[420px] flex-col gap-2.5">
          <button
            type="submit"
            // `disabled` tiraria o foco do botão durante o envio
            aria-disabled={isPending}
            className="bg-accent text-accent-foreground h-14 rounded-full px-[26px] font-semibold aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
          >
            {isPending
              ? (progress ?? (productId ? 'Salvando...' : 'Cadastrando...'))
              : productId
                ? 'Salvar alterações'
                : 'Cadastrar produto'}
          </button>
          {productId && (
            <button
              type="button"
              aria-disabled={isPending}
              onClick={handleLeave}
              className="h-11 self-center px-3 font-medium underline underline-offset-4 aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
            >
              {product ? 'Cancelar' : 'Concluir sem as fotos que faltam'}
            </button>
          )}
          <p role="status" className="text-danger font-medium">
            {failure}
          </p>
        </div>
      </form>
      <ProductPreview
        name={values.name}
        price={Number(values.price)}
        image={mainImage}
        fileUrl={mainFileUrl}
        titleId={getId('preview-title')}
      />
    </div>
  );
}
