/** De todo campo sublinhado, inclusive `<select>`. */
export const CONTROL_CLASSES =
  'border-muted text-input placeholder:text-muted focus-visible:border-accent focus-visible:shadow-accent aria-invalid:not-focus-visible:border-danger h-11 w-full border-b-2 placeholder:opacity-100 focus-visible:shadow-[0_2px_0] focus-visible:outline-hidden';

interface FieldFrameProps {
  id: string;
  label: React.ReactNode;
  error?: string;
  /** O campo, com as propriedades de `getErrorProps`. */
  children: React.ReactNode;
}

const getErrorId = (id: string) => `${id}-error`;

export function getErrorProps(id: string, error?: string) {
  return {
    'aria-invalid': !!error,
    'aria-describedby': error ? getErrorId(id) : undefined,
  };
}

/** O rótulo e o erro em volta de um campo. */
export function FieldFrame({ id, label, error, children }: FieldFrameProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children}
      {error && (
        <p id={getErrorId(id)} className="text-danger text-sm leading-[1.4]">
          {error}
        </p>
      )}
    </div>
  );
}

interface AccountFieldProps extends React.ComponentProps<'input'> {
  id: string;
  label: React.ReactNode;
  error?: string;
  isPasswordVisible?: boolean;
  /** Com isto, o campo ganha o botão de mostrar a senha. */
  onTogglePassword?: () => void;
}

/** Campo com rótulo e erro das telas de acesso e do perfil. */
export function AccountField({
  id,
  label,
  type,
  error,
  isPasswordVisible = false,
  onTogglePassword,
  ...props
}: AccountFieldProps) {
  return (
    <FieldFrame id={id} label={label} error={error}>
      <div className="relative">
        <input
          {...props}
          id={id}
          type={type === 'password' && isPasswordVisible ? 'text' : type}
          {...getErrorProps(id, error)}
          className={`${CONTROL_CLASSES} ${onTogglePassword ? 'pr-24' : ''}`}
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
    </FieldFrame>
  );
}
