import { useEffect, useState, useTransition } from 'react';
import { toast } from 'react-toastify';

import { addAddress } from '@/containers/profile/actions';
import { getAddressTitle, toAddressValues } from '@/containers/profile/address';
import { AddressForm } from '@/containers/profile/address-form';
import type { Address } from '@/types/customer';
import { formatPrice } from '@/utils/format-price';

import { RADIO_GROUP_CLASSES, RadioOption } from './radio-option';
import { SHIPPING_OPTIONS, type ShippingOption } from './shipping';

interface DeliveryProps {
  addresses: Address[];
  selectedAddress?: Address;
  isFormOpen: boolean;
  shipping: ShippingOption;
  onSelectAddress: (id: string) => void;
  onOpenForm: () => void;
  onCloseForm: () => void;
  /** Chamada quando o endereço novo já está no fim da lista. */
  onAddAddress: () => void;
  onSelectShipping: (shipping: ShippingOption) => void;
}

export const ADDRESS_FORM_ID = 'new-address';
const SELECTED_ADDRESS_ID = 'selected-address';
const OPEN_FORM_ID = 'open-address-form';

export function Delivery({
  addresses,
  selectedAddress,
  isFormOpen,
  shipping,
  onSelectAddress,
  onOpenForm,
  onCloseForm,
  onAddAddress,
  onSelectShipping,
}: DeliveryProps) {
  const transition = useTransition();
  /** Elemento que recebe o foco quando o formulário some da tela. */
  const [nextFocus, setNextFocus] = useState<{ id: string }>();

  useEffect(() => {
    if (nextFocus && document.activeElement === document.body) {
      document.getElementById(nextFocus.id)?.focus();
    }
  }, [nextFocus]);

  return (
    <>
      <h2 className="text-3xl font-semibold">Entrega</h2>
      {addresses.length > 0 && (
        <div
          role="radiogroup"
          aria-label="Endereço de entrega"
          className={RADIO_GROUP_CLASSES}
        >
          {addresses.map((address) => {
            const values = toAddressValues(address);
            const isSelected = address === selectedAddress;
            const lines = [
              values.complement,
              values.neighborhood,
              [values.city, values.state, values.zipCode]
                .filter(Boolean)
                .join(', '),
            ].filter(Boolean);

            return (
              <RadioOption
                key={address.id}
                id={isSelected ? SELECTED_ADDRESS_ID : undefined}
                name="address"
                title={getAddressTitle(values)}
                isSelected={isSelected}
                onSelect={() => onSelectAddress(address.id)}
              >
                {lines.map((line, index) => (
                  <span key={index} className="block">
                    {line}
                  </span>
                ))}
              </RadioOption>
            );
          })}
        </div>
      )}
      {isFormOpen ? (
        <div id={ADDRESS_FORM_ID}>
          <AddressForm
            transition={transition}
            add={(values) => addAddress(values, '/finalizar-compra')}
            onSave={(values) => {
              onAddAddress();
              setNextFocus({ id: SELECTED_ADDRESS_ID });
              toast.success(`${getAddressTitle(values)} foi adicionado.`);
            }}
            onCancel={
              addresses.length > 0
                ? () => {
                    onCloseForm();
                    setNextFocus({ id: OPEN_FORM_ID });
                  }
                : undefined
            }
          />
        </div>
      ) : (
        <button
          type="button"
          id={OPEN_FORM_ID}
          onClick={onOpenForm}
          className="h-11 self-start font-medium underline underline-offset-4"
        >
          Entregar em outro endereço
        </button>
      )}
      <div className="border-t-2">
        <div
          role="radiogroup"
          aria-label="Tipo de entrega"
          className={RADIO_GROUP_CLASSES}
        >
          {SHIPPING_OPTIONS.map((option) => (
            <RadioOption
              key={option.name}
              name="shipping"
              title={option.name}
              aside={formatPrice(option.price)}
              isSelected={option === shipping}
              onSelect={() => onSelectShipping(option)}
            >
              Até {option.days} dias úteis
            </RadioOption>
          ))}
        </div>
      </div>
    </>
  );
}
