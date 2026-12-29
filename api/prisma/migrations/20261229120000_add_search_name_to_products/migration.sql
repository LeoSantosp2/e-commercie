-- AlterTable
ALTER TABLE "products" ADD COLUMN "search_name" TEXT;

-- Preenche os produtos existentes com a mesma regra do removeAccents em product.entity.ts
UPDATE "products"
SET "search_name" = regexp_replace(normalize("name", NFD), '[\u0300-\u036f]', '', 'g');

-- AlterTable
ALTER TABLE "products" ALTER COLUMN "search_name" SET NOT NULL;
