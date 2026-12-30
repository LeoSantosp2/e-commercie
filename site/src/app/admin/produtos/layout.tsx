import { AdminProductsContainer } from '@/containers/admin-products';
import { requireEmployee } from '@/utils/employee-access';

/**
 * O cadastro fica no layout para manter o que foi digitado enquanto a lista, na
 * página, busca, pagina ou falha. A página também chama `requireEmployee`, já
 * que o layout não é renderizado a cada navegação.
 */
export default async function AdminProductsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireEmployee();

  return <AdminProductsContainer>{children}</AdminProductsContainer>;
}
