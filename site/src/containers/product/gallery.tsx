'use client';

import Image from 'next/image';
import { useState } from 'react';

import type { ProductImage } from '@/types/image';

interface GalleryProps {
  /** Pelo menos uma, na ordem de exibição. */
  images: ProductImage[];
  productName: string;
}

export function Gallery({ images, productName }: GalleryProps) {
  const [selected, setSelected] = useState(0);
  const image = images[selected];

  return (
    <>
      <div className="relative mx-auto aspect-[200/180] max-w-[720px]">
        <Image
          // Sem a chave, a foto anterior ficaria visível até a nova carregar
          key={image.id}
          src={`/uploads/${image.storageKey}`}
          alt={
            images.length > 1
              ? `${productName}, foto ${selected + 1} de ${images.length}`
              : productName
          }
          fill
          preload={selected === 0}
          sizes="(min-width: 760px) 720px, 100vw"
          className="object-contain object-top"
        />
      </div>
      {images.length > 1 && (
        <div
          role="group"
          aria-label="Fotos da peça"
          className="flex flex-wrap justify-center gap-3 pt-5"
        >
          {images.map(({ id, storageKey }, index) => (
            <button
              key={id}
              type="button"
              aria-label={`Ver foto ${index + 1}`}
              aria-pressed={index === selected}
              onClick={() => setSelected(index)}
              className="bg-field aria-pressed:border-foreground w-[84px] rounded-[14px] border-2 border-transparent p-1"
            >
              <span className="relative block aspect-[110/95] overflow-hidden rounded-[8px]">
                <Image
                  src={`/uploads/${storageKey}`}
                  alt=""
                  fill
                  sizes="72px"
                  className="object-contain"
                />
              </span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
