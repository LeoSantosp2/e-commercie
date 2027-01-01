import Link from 'next/link';

interface AccountLinksProps {
  question: string;
  label: string;
  href: string;
  /** As telas de recuperar a senha não levam a si mesmas. */
  hasPasswordLink?: boolean;
}

/** Links para a outra tela de acesso e para recuperar a senha. */
export function AccountLinks({
  question,
  label,
  href,
  hasPasswordLink = true,
}: AccountLinksProps) {
  return (
    <div className="border-muted flex flex-col items-center border-t-2 border-dashed pt-3.5">
      <p className="flex items-center gap-1.5">
        {question}
        <Link
          href={href}
          className="text-accent inline-flex min-h-11 items-center font-semibold"
        >
          {label}
        </Link>
      </p>
      {hasPasswordLink && (
        <Link
          href="/esqueci-minha-senha"
          className="text-accent inline-flex min-h-11 items-center font-semibold"
        >
          Esqueci minha senha
        </Link>
      )}
    </div>
  );
}
