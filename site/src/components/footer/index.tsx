import Link from 'next/link';

export function Footer() {
  return (
    <footer className="px-gutter text-muted flex flex-wrap items-center justify-between gap-x-6 py-4 text-sm">
      <span>© {new Date().getFullYear()} PayCommercie</span>
      <Link href="/admin" className="inline-flex min-h-11 items-center">
        Área do funcionário
      </Link>
    </footer>
  );
}
