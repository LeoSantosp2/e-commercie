interface QuantityControlProps {
  quantity: number;
  stock: number;
  /** Nome e tamanho da peça. */
  label: string;
  onChange: (quantity: number) => void;
}

interface StepButtonProps {
  label: string;
  path: string;
  isDisabled: boolean;
  onClick: () => void;
}

/** `aria-disabled` em vez de `disabled`, que tiraria o foco ao chegar no limite. */
function StepButton({ label, path, isDisabled, onClick }: StepButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={isDisabled}
      onClick={isDisabled ? undefined : onClick}
      className="grid size-11 place-items-center rounded-full aria-disabled:cursor-not-allowed aria-disabled:opacity-35"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
    </button>
  );
}

export function QuantityControl({
  quantity,
  stock,
  label,
  onChange,
}: QuantityControlProps) {
  return (
    <div
      role="group"
      aria-label={`Quantidade de ${label}`}
      className="border-muted bg-field inline-flex items-center rounded-full border"
    >
      <StepButton
        label={`Diminuir quantidade de ${label}`}
        path="M5 12h14"
        isDisabled={quantity <= 1}
        onClick={() => onChange(quantity - 1)}
      />
      <span
        aria-live="polite"
        className="min-w-6 text-center font-semibold tabular-nums"
      >
        {quantity}
      </span>
      <StepButton
        label={`Aumentar quantidade de ${label}`}
        path="M5 12h14M12 5v14"
        isDisabled={quantity >= stock}
        onClick={() => onChange(quantity + 1)}
      />
    </div>
  );
}
