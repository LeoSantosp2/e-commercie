import {
  AccountField,
  CONTROL_CLASSES,
  FieldFrame,
  getErrorProps,
} from '@/components/account-form/account-field';

import type { ProfileField } from './profile-fields';

interface ProfileFieldControlProps<Name extends string> {
  /** Único na página. */
  id: string;
  field: ProfileField<Name>;
  value: string;
  error?: string;
  isPending: boolean;
  autoFocus?: boolean;
  onChange: (
    field: ProfileField<Name>,
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => void;
}

export function ProfileFieldControl<Name extends string>({
  id,
  field,
  value,
  error,
  isPending,
  autoFocus,
  onChange,
}: ProfileFieldControlProps<Name>) {
  const { name, autoComplete, options } = field;
  const controlProps = { id, name, value, autoComplete, autoFocus };

  if (options) {
    return (
      <FieldFrame id={id} label={field.label} error={error}>
        <select
          {...controlProps}
          required={!field.isOptional}
          aria-disabled={isPending}
          onChange={(event) => onChange(field, event)}
          {...getErrorProps(id, error)}
          className={`${CONTROL_CLASSES} cursor-pointer`}
        >
          <option value="" className="bg-field">
            {options.emptyLabel}
          </option>
          {options.values.map((option) => (
            <option key={option} value={option} className="bg-field">
              {option}
            </option>
          ))}
        </select>
      </FieldFrame>
    );
  }

  return (
    <AccountField
      {...controlProps}
      label={
        field.isOptional ? (
          <>
            {field.label}{' '}
            <span className="text-muted font-normal">(opcional)</span>
          </>
        ) : (
          field.label
        )
      }
      error={error}
      type={field.type ?? 'text'}
      inputMode={field.inputMode}
      placeholder={field.placeholder}
      required={!field.isOptional}
      readOnly={isPending}
      onChange={(event) => onChange(field, event)}
    />
  );
}
