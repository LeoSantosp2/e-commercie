import { ProductPhoto } from '@/components/product-photo';
import type { ProductImage } from '@/types/image';
import { formatPrice } from '@/utils/format-price';

interface ProductPreviewProps {
  name: string;
  /** Em centavos. */
  price: number;
  /** A foto principal, já enviada ou ainda não. Sem ela, o cabide fica vazio. */
  image?: ProductImage;
  fileUrl?: string;
  titleId: string;
}

/** O produto na arara, como nas prateleiras da loja. */
export function ProductPreview({
  name,
  price,
  image,
  fileUrl,
  titleId,
}: ProductPreviewProps) {
  return (
    <section
      aria-labelledby={titleId}
      className="flex max-w-[360px] min-w-0 flex-[1_1_260px] flex-col gap-2.5"
    >
      <h2 id={titleId} className="font-medium">
        Como aparece na loja
      </h2>
      <div className="bg-background flex flex-1 flex-col justify-center overflow-hidden rounded-[20px] py-6">
        <div className="h-2 bg-(--rail)" />
        <ProductPhoto
          image={image}
          fileUrl={fileUrl}
          className="w-[90%] max-w-[250px]"
        />
        <div className="h-3.5 bg-(--rail)" />
        <div className="flex flex-col gap-0.5 px-4 pt-4 text-center wrap-anywhere">
          <p className="leading-[1.35] font-medium">
            {name.trim() || 'Nome do produto'}
          </p>
          <p className="text-price-lg font-bold">{formatPrice(price)}</p>
        </div>
      </div>
    </section>
  );
}
