import { AdminHeader } from '@/components/admin-header';
import { getWallColors } from '@/utils/wall-colors';

import { Categories } from './categories';
import { getCategories } from './get-categories';

export async function AdminCategoriesContainer() {
  // Se falhar, `app/admin/error.tsx` permite tentar de novo
  const categories = await getCategories();

  return (
    <div className="flex min-h-dvh flex-col">
      <AdminHeader />
      <main
        className={`px-gutter flex-1 overflow-hidden pt-[clamp(20px,2.5vw,36px)] pb-14 ${getWallColors(2)}`}
      >
        <Categories categories={categories} />
      </main>
    </div>
  );
}
