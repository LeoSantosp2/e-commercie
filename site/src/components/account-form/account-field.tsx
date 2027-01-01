interface AccountFieldProps extends React.ComponentProps<'input'> {
  id: string;
  label: string;
  error?: string;
  isPasswordVisible?: boolean;
  /** Com isto, o campo ganha o botão de mostrar a senha. */
  onTogglePassword?: () => void;
}

/** Campo com rótulo e erro das telas de acesso. */
export function AccountField({
  id,
  label,
  type,
  error,
  isPasswordVisible = false,
  onTogglePassword,
  ...props
}: AccountFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          {...props}
          id={id}
          type={type === 'password' && isPasswordVisible ? 'text' : type}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          className={`border-muted text-input focus-visible:border-accent focus-visible:shadow-accent aria-invalid:not-focus-visible:border-danger h-11 w-full border-b-2 focus-visible:shadow-[0_2px_0] focus-visible:outline-hidden ${onTogglePassword ? 'pr-24' : ''}`}
        />
        {onTogglePassword && (
          <button
            type="button"
            onClick={onTogglePassword}
            className="text-muted absolute top-0 right-2 h-11 px-3 text-sm font-semibold"
          >
            {isPasswordVisible ? 'Ocultar' : 'Mostrar'}
            <span className="sr-only"> senha</span>
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} className="text-danger text-sm leading-[1.4]">
          {error}
        </p>
      )}
    </div>
  );
}
