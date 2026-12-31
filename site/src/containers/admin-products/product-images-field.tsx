'use client';

import { useRef } from 'react';

import { ProductPhoto } from '@/components/product-photo';
import type { ProductImage } from '@/types/image';

import { IMAGE_TYPES, MAX_IMAGES, type NewImage } from './product-images';

interface ProductImagesFieldProps {
  id: string;
  /** As que o produto já tem. */
  images: ProductImage[];
  /** Das que o produto já tem, as que saem ao salvar. */
  removedIds: string[];
  newImages: NewImage[];
  /** `id` ou `url` da que aparece na lista e nas prateleiras da loja. */
  mainKey?: string;
  errors: string[];
  isLocked: boolean;
  onAdd: (files: File[]) => void;
  onDiscard: (url: string) => void;
  onToggleRemoval: (id: string) => void;
}

export function ProductImagesField({
  id,
  images,
  removedIds,
  newImages,
  mainKey,
  errors,
  isLocked,
  onAdd,
  onDiscard,
  onToggleRemoval,
}: ProductImagesFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 font-medium">Fotos</legend>
      <div className="flex flex-col items-start gap-2.5">
        {images.length + newImages.length > 0 && (
          <ul className="flex flex-wrap gap-3">
            {images.map((image, index) => {
              const isRemoved = removedIds.includes(image.id);

              return (
                <Thumbnail
                  key={image.id}
                  image={image}
                  isRemoved={isRemoved}
                  note={getNote(image.id === mainKey, isRemoved && 'Vai sair')}
                  action={isRemoved ? 'Manter' : 'Remover'}
                  position={index + 1}
                  isLocked={isLocked}
                  onAction={() => onToggleRemoval(image.id)}
                />
              );
            })}
            {newImages.map(({ url, isSent }, index) => (
              <Thumbnail
                key={url}
                fileUrl={url}
                note={getNote(url === mainKey, isSent && 'Enviada')}
                action={isSent ? undefined : 'Remover'}
                position={images.length + index + 1}
                isLocked={isLocked}
                onAction={() => {
                  onDiscard(url);
                  // O botão usado some junto com a foto
                  inputRef.current?.focus();
                }}
              />
            ))}
          </ul>
        )}
        <label
          htmlFor={id}
          className="border-muted bg-field has-focus-visible:outline-accent has-disabled:cursor-not-allowed has-disabled:opacity-70 inline-flex h-12 cursor-pointer items-center rounded-full border px-[22px] font-medium has-focus-visible:outline-3 has-focus-visible:outline-offset-3"
        >
          Adicionar fotos
          <input
            ref={inputRef}
            id={id}
            type="file"
            multiple
            accept={IMAGE_TYPES.join(',')}
            disabled={isLocked}
            onChange={(event) => {
              onAdd(Array.from(event.target.files ?? []));
              // Permite escolher de novo um arquivo que foi removido
              event.target.value = '';
            }}
            aria-describedby={`${id}-hint ${id}-error`}
            className="sr-only"
          />
        </label>
        <p id={`${id}-hint`} className="text-muted text-sm leading-[1.4]">
          JPEG, PNG ou WebP, com até 5 MB cada e no máximo {MAX_IMAGES} por vez.
        </p>
        <div
          id={`${id}-error`}
          aria-live="polite"
          className="text-danger text-sm leading-[1.4] wrap-anywhere empty:sr-only"
        >
          {errors.map((error, index) => (
            <p key={index}>{error}</p>
          ))}
        </div>
      </div>
    </fieldset>
  );
}

function getNote(isMain: boolean, state: string | false) {
  return [isMain && 'Principal', state].filter(Boolean).join(', ');
}

interface ThumbnailProps {
  image?: ProductImage;
  fileUrl?: string;
  isRemoved?: boolean;
  note: string;
  /** Sem ela, a foto não tem botão. */
  action?: string;
  position: number;
  isLocked: boolean;
  onAction: () => void;
}

function Thumbnail({
  image,
  fileUrl,
  isRemoved,
  note,
  action,
  position,
  isLocked,
  onAction,
}: ThumbnailProps) {
  return (
    <li className="flex w-[92px] flex-col items-center">
      <div
        className={`bg-field w-full rounded-[14px] p-1.5 ${isRemoved ? 'opacity-35' : ''}`}
      >
        <ProductPhoto
          image={image}
          fileUrl={fileUrl}
          className="w-full"
          sizes="80px"
        />
      </div>
      <span className="sr-only">Foto {position}</span>
      <span className="text-caption min-h-5 text-center">{note}</span>
      {action && (
        <button
          type="button"
          aria-label={`${action} foto ${position}`}
          aria-disabled={isLocked}
          onClick={() => {
            if (!isLocked) onAction();
          }}
          className="h-11 px-2 text-sm font-medium underline underline-offset-4 aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
        >
          {action}
        </button>
      )}
    </li>
  );
}
