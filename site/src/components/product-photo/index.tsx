import Image from 'next/image';

import type { ProductImage } from '@/types/image';

interface ProductPhotoProps {
  /** Sem imagem, a arara mostra um cabide vazio. */
  image?: Pick<ProductImage, 'storageKey'>;
  /** Endereço local de um arquivo ainda não enviado, no lugar de `image`. */
  fileUrl?: string;
  /** Classes com a largura. */
  className: string;
  /** Largura exibida, para o navegador baixar a imagem no tamanho certo. */
  sizes?: string;
}

/** O nome do produto deve aparecer ao lado: a foto é decorativa. */
export function ProductPhoto({
  image,
  fileUrl,
  className,
  sizes = '290px',
}: ProductPhotoProps) {
  const src = fileUrl ?? (image && `/uploads/${image.storageKey}`);

  return (
    <div className={`relative mx-auto aspect-[200/180] ${className}`}>
      {src ? (
        <Image
          // Sem a chave, a foto anterior ficaria visível até a nova carregar
          key={src}
          src={src}
          alt=""
          fill
          sizes={sizes}
          className="object-contain object-top"
        />
      ) : (
        <svg
          viewBox="0 0 200 180"
          fill="none"
          strokeWidth="5"
          strokeLinejoin="round"
          aria-hidden="true"
          className="stroke-hanger size-full"
        >
          <path d="M100 0v36M36 84l64-48 64 48z" />
        </svg>
      )}
    </div>
  );
}
