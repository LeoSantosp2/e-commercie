import {
  CONTROL_CLASSES,
  FieldFrame,
} from '@/components/account-form/account-field';
import { ProfileFieldControl } from '@/containers/profile/profile-field-control';
import { applyMask } from '@/containers/profile/use-profile-form';
import type { FormErrors } from '@/utils/form-fields';
import { formatPrice } from '@/utils/format-price';

import { CARD_FIELDS, MAX_INSTALLMENTS, type CardValues } from './card';
import { RADIO_GROUP_CLASSES, RadioOption } from './radio-option';

export type PaymentMethod = 'pix' | 'card' | 'boleto';

interface PaymentProps {
  method: PaymentMethod;
  card: CardValues;
  cardErrors: FormErrors;
  installments: number;
  /** Em centavos. `undefined` enquanto não for conhecido. */
  total?: number;
  onSelectMethod: (method: PaymentMethod) => void;
  onChangeCard: (card: CardValues) => void;
  onChangeInstallments: (installments: number) => void;
}

const INSTALLMENTS_ID = 'installments';

/** Em uma grade de duas colunas. */
const FIELD_CLASSES: Record<keyof CardValues, string> = {
  number: 'col-span-2',
  holder: 'col-span-2',
  expiry: '',
  cvv: '',
};

export function getCardFieldId(name: string) {
  return `card-${name}`;
}

function formatInstallments(count: number, total: number) {
  return count === 1
    ? `À vista, ${formatPrice(total)}`
    : `${count} x de ${formatPrice(total / count)} sem juros`;
}

/**
 * Os campos do cartão ficam fora de um `<form>` de propósito: o que for digitado
 * nunca sai desta página.
 */
export function Payment({
  method,
  card,
  cardErrors,
  installments,
  total,
  onSelectMethod,
  onChangeCard,
  onChangeInstallments,
}: PaymentProps) {
  function renderMethod(
    value: PaymentMethod,
    title: string,
    details: React.ReactNode,
  ) {
    const isSelected = value === method;

    return (
      <div>
        <RadioOption
          name="payment"
          title={title}
          isSelected={isSelected}
          onSelect={() => onSelectMethod(value)}
        />
        {isSelected && <div className="pb-5">{details}</div>}
      </div>
    );
  }

  return (
    <>
      <h2 className="text-3xl font-semibold">Pagamento</h2>
      <div
        role="radiogroup"
        aria-label="Forma de pagamento"
        className={RADIO_GROUP_CLASSES}
      >
        {renderMethod(
          'pix',
          'Pix',
          <p>
            O código aparece depois que você confirmar. O pagamento cai na hora.
          </p>,
        )}
        {renderMethod(
          'card',
          'Cartão de crédito',
          <div className="grid grid-cols-2 items-start gap-x-3.5 gap-y-4">
            {CARD_FIELDS.map((field) => (
              <div key={field.name} className={FIELD_CLASSES[field.name]}>
                <ProfileFieldControl
                  id={getCardFieldId(field.name)}
                  field={field}
                  value={card[field.name]}
                  error={cardErrors[field.name]}
                  isPending={false}
                  onChange={({ name, mask }, { target, nativeEvent }) => {
                    if (mask && target instanceof HTMLInputElement) {
                      const { inputType } = nativeEvent as InputEvent;
                      applyMask(target, mask, inputType);
                    }
                    onChangeCard({ ...card, [name]: target.value });
                  }}
                />
              </div>
            ))}
            {total !== undefined && (
              <div className="col-span-2">
                <FieldFrame id={INSTALLMENTS_ID} label="Parcelas">
                  <select
                    id={INSTALLMENTS_ID}
                    value={installments}
                    onChange={(event) =>
                      onChangeInstallments(Number(event.target.value))
                    }
                    className={`${CONTROL_CLASSES} cursor-pointer`}
                  >
                    {Array.from({ length: MAX_INSTALLMENTS }, (_, index) => (
                      <option
                        key={index}
                        value={index + 1}
                        className="bg-field"
                      >
                        {formatInstallments(index + 1, total)}
                      </option>
                    ))}
                  </select>
                </FieldFrame>
              </div>
            )}
          </div>,
        )}
        {renderMethod(
          'boleto',
          'Boleto',
          <p>
            O boleto vence em 3 dias úteis. O pagamento leva até 2 dias úteis
            para ser confirmado.
          </p>,
        )}
      </div>
    </>
  );
}
