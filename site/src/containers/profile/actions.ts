'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import {
  createAddress,
  deleteAddress,
  updateAddress,
} from '@/services/addresses';
import { ApiError } from '@/services/api';
import { updateCustomer } from '@/services/customers';
import type { NewAddress } from '@/types/customer';
import {
  getFormErrors,
  hasErrors,
  type FormFailure,
  type FormResult,
} from '@/utils/form-fields';
import { isUuid } from '@/utils/is-uuid';
import {
  buildAccessPath,
  toLoginDestination,
  type LoginDestination,
} from '@/utils/login-destination';
import { endSession } from '@/utils/session';
import { toFormFailure } from '@/utils/to-form-failure';
import { requireUser } from '@/utils/user-access';

import { ADDRESS_FIELDS, toNewAddress } from './address';
import { PERSONAL_DATA_FIELDS, toCustomerChanges } from './personal-data';
import { readValues } from './profile-fields';

export type ProfileResult =
  | FormResult
  /** Excluído em outra aba ou aparelho. */
  | { status: 'not-found'; message: string };

type User = Awaited<ReturnType<typeof requireUser>>;

/**
 * Qualquer pessoa pode chamar uma Server Action, então nada roda antes de
 * confirmar que há um usuário. A API confirma o resto: que ele é cliente e dono
 * dos dados. As falhas dela viram um resultado, para a tela continuar como
 * estava. `operation` devolve a falha da validação, se houver. `destination` é a
 * página aberta depois do login, se ele for necessário.
 */
async function runAsUser(
  operation: (user: User) => Promise<FormFailure | void>,
  fields: Parameters<typeof toFormFailure>[1],
  failure: string,
  destination?: LoginDestination,
): Promise<ProfileResult> {
  try {
    const invalid = await operation(await requireUser(destination));
    if (invalid) return invalid;

    revalidatePath('/perfil');
    return { status: 'success' };
  } catch (error) {
    if (error instanceof ApiError) {
      // Com os cookies de uma sessão recusada, o proxy não abriria o login
      if (error.status === 401) {
        await endSession();
        redirect(buildAccessPath('/login', destination));
      }

      // A tela está desatualizada: o endereço ou o cadastro não existe mais
      if ([403, 404].includes(error.status)) revalidatePath('/perfil');
      if (error.status === 404) {
        return { status: 'not-found', message: error.message };
      }
    }

    return toFormFailure(error, fields, failure);
  }
}

export async function savePersonalData(input: unknown): Promise<ProfileResult> {
  return runAsUser(
    async ({ id, accessToken }) => {
      const values = readValues(PERSONAL_DATA_FIELDS, input);
      const errors = getFormErrors(PERSONAL_DATA_FIELDS, values);
      if (hasErrors(errors)) return { status: 'invalid', errors };

      try {
        await updateCustomer(id, toCustomerChanges(values), accessToken);
      } catch (error) {
        // O email não é enviado: o único conflito possível é o CPF
        if (error instanceof ApiError && error.status === 409) {
          return { status: 'invalid', errors: { cpf: error.message } };
        }

        throw error;
      }
    },
    PERSONAL_DATA_FIELDS,
    'Falha ao salvar os dados do cliente',
  );
}

function saveAddress(
  input: unknown,
  save: (user: User, address: NewAddress) => Promise<void>,
  failure: string,
  destination?: LoginDestination,
) {
  return runAsUser(
    async (user) => {
      const values = readValues(ADDRESS_FIELDS, input);
      const errors = getFormErrors(ADDRESS_FIELDS, values);
      if (hasErrors(errors)) return { status: 'invalid', errors };

      await save(user, toNewAddress(values));
    },
    ADDRESS_FIELDS,
    failure,
    destination,
  );
}

function assertAddressId(id: unknown): asserts id is string {
  if (!isUuid(id)) throw new ApiError(404, 'Endereço não encontrado');
}

export async function addAddress(
  input: unknown,
  destination?: unknown,
): Promise<ProfileResult> {
  return saveAddress(
    input,
    (user, address) => createAddress(user.id, address, user.accessToken),
    'Falha ao cadastrar o endereço',
    toLoginDestination(destination),
  );
}

export async function editAddress(
  id: unknown,
  input: unknown,
): Promise<ProfileResult> {
  return saveAddress(
    input,
    async (user, address) => {
      assertAddressId(id);
      await updateAddress(user.id, id, address, user.accessToken);
    },
    'Falha ao atualizar o endereço',
  );
}

export async function removeAddress(id: unknown): Promise<ProfileResult> {
  return runAsUser(
    async (user) => {
      assertAddressId(id);
      await deleteAddress(user.id, id, user.accessToken);
    },
    [],
    'Falha ao excluir o endereço',
  );
}
