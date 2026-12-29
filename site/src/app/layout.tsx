import type { Metadata } from 'next';
import { Inter } from 'next/font/google';

import { ThemeScript } from '@/components/theme-toggle/theme-script';
import { Toaster } from '@/components/toaster';

import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: { default: 'PayCommercie', template: '%s | PayCommercie' },
  description: 'PayCommercie, sua loja de roupas online.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // O ThemeScript altera o `data-theme` antes da hidratação
    <html lang="pt-BR" className={inter.variable} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
