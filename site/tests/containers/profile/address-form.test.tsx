import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useTransition } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { addAddress, editAddress } from '@/containers/profile/actions';
import { AddressForm } from '@/containers/profile/address-form';

import { buildAddress } from '../../helpers/factories';

vi.mock('@/containers/profile/actions');

type Props = Omit<React.ComponentProps<typeof AddressForm>, 'transition'>;

function Screen(props: Props) {
  return <AddressForm {...props} transition={useTransition()} />;
}

const VALUES = {
  address: 'Rua Nova',
  number: '10',
  complement: '',
  neighborhood: 'Jardim',
  zipCode: '04001-001',
  city: 'Campinas',
  state: 'SP',
};

async function fillAndSave() {
  await userEvent.type(screen.getByLabelText('Endereço'), 'Rua Nova');
  await userEvent.type(screen.getByLabelText('Número'), '10');
  await userEvent.type(screen.getByLabelText('Bairro'), 'Jardim');
  await userEvent.type(screen.getByLabelText('CEP'), '04001001');
  await userEvent.type(screen.getByLabelText('Cidade'), 'Campinas');
  await userEvent.selectOptions(screen.getByLabelText('Estado'), 'SP');
  await userEvent.click(
    screen.getByRole('button', { name: 'Salvar endereço' }),
  );
}

// Dentro da página, o formulário é testado em profile.test.tsx
describe('AddressForm', () => {
  it('should not take the focus nor offer to cancel when it is always open', () => {
    render(<Screen onSave={vi.fn()} />);

    expect(document.body).toHaveFocus();
    expect(
      screen.queryByRole('button', { name: 'Cancelar' }),
    ).not.toBeInTheDocument();
  });

  it('should take the focus and cancel when it was opened by a button', async () => {
    const onCancel = vi.fn();
    render(<Screen onSave={vi.fn()} onCancel={onCancel} />);
    expect(screen.getByLabelText('Endereço')).toHaveFocus();

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('should save a new address, without a destination, by default', async () => {
    vi.mocked(addAddress).mockResolvedValue({ status: 'success' });
    const onSave = vi.fn();
    render(<Screen onSave={onSave} />);

    await fillAndSave();

    await waitFor(() => expect(onSave).toHaveBeenCalledExactlyOnceWith(VALUES));
    expect(addAddress).toHaveBeenCalledExactlyOnceWith(VALUES);
  });

  it('should save a new address with the function it receives', async () => {
    const add = vi.fn<typeof addAddress>(async () => ({ status: 'success' }));
    const onSave = vi.fn();
    render(<Screen add={add} onSave={onSave} />);

    await fillAndSave();

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(add).toHaveBeenCalledExactlyOnceWith(VALUES);
    expect(addAddress).not.toHaveBeenCalled();
  });

  it('should not use that function to edit', async () => {
    vi.mocked(editAddress).mockResolvedValue({ status: 'success' });
    const add = vi.fn<typeof addAddress>();
    const address = buildAddress();
    const onSave = vi.fn();
    render(<Screen address={address} add={add} onSave={onSave} />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Salvar endereço' }),
    );

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(editAddress).toHaveBeenCalledExactlyOnceWith(
      address.id,
      expect.objectContaining({ address: 'Rua das Flores' }),
    );
    expect(add).not.toHaveBeenCalled();
  });
});
