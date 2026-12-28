interface NoticeProps {
  message: string;
  children?: React.ReactNode;
}

/** Aviso centralizado para listas vazias e erros, com ações opcionais. */
export function Notice({ message, children }: NoticeProps) {
  return (
    <div className="flex flex-1 flex-col items-center gap-4 py-8 text-center">
      <p className="text-xl">{message}</p>
      {children}
    </div>
  );
}
