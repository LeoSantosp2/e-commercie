'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { LogoutButton } from './logout-button';

const MENU_ID = 'account-menu';

const OPTION_CLASSES =
  'hover:bg-background flex h-[46px] w-full items-center gap-3 rounded-[11px] px-3.5 font-medium hover:no-underline';

const ICON_PROPS = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

function UserIcon({ size }: { size: number }) {
  return (
    <svg {...ICON_PROPS} width={size} height={size}>
      <circle cx="12" cy="8.2" r="3.8" />
      <path d="M4.5 20c.8-4.2 3.7-6.3 7.5-6.3s6.7 2.1 7.5 6.3" />
    </svg>
  );
}

export function AccountMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown({ target }: PointerEvent) {
      if (!menuRef.current?.contains(target as Node)) setIsOpen(false);
    }

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  return (
    <div
      ref={menuRef}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !isOpen) return;

        setIsOpen(false);
        // A opção focada some com o menu
        buttonRef.current?.focus();
      }}
      onBlur={({ relatedTarget, currentTarget }) => {
        // Sem destino, o foco não foi para outra parte da página
        if (relatedTarget && !currentTarget.contains(relatedTarget)) {
          setIsOpen(false);
        }
      }}
      className="relative ml-1.5"
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label="Minha conta"
        aria-expanded={isOpen}
        aria-controls={MENU_ID}
        onClick={() => setIsOpen(!isOpen)}
        className="bg-accent text-accent-foreground grid size-11 place-items-center rounded-full"
      >
        <UserIcon size={24} />
      </button>
      {isOpen && (
        <div
          id={MENU_ID}
          // Acima dos avisos (9999), como o exibido logo após o login
          className="bg-field border-muted absolute top-[52px] right-0 z-[10000] w-[190px] rounded-2xl border p-1.5"
        >
          <Link
            href="/perfil"
            onClick={() => setIsOpen(false)}
            className={OPTION_CLASSES}
          >
            <UserIcon size={20} />
            Perfil
          </Link>
          <LogoutButton className={OPTION_CLASSES}>
            <svg {...ICON_PROPS} width="20" height="20">
              <path d="M14 4H6v16h8M10.5 12H20M16.5 8.5L20 12l-3.5 3.5" />
            </svg>
            Sair
          </LogoutButton>
        </div>
      )}
    </div>
  );
}
