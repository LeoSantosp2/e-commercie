'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const PAGES = [
  { href: '/admin/produtos', label: 'Produtos' },
  { href: '/admin/categorias', label: 'Categorias' },
  { href: '/admin/funcionarios', label: 'Funcionários' },
];

export function AdminMenu() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Administração"
      className="order-3 basis-full min-[761px]:order-none min-[761px]:flex-1"
    >
      <ul className="flex gap-6">
        {PAGES.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={href === pathname ? 'page' : undefined}
              className="aria-[current]:border-foreground inline-flex h-11 items-center border-b-3 border-transparent aria-[current]:font-semibold"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
