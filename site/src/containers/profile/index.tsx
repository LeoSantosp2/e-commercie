import { redirect } from 'next/navigation';

import { Header } from '@/components/header';
import { LoadError } from '@/components/load-error';
import { Notice } from '@/components/notice';
import { ApiError } from '@/services/api';
import { findCustomer } from '@/services/customers';
import { loadOrNull } from '@/utils/load-or-null';
import { requireUser } from '@/utils/user-access';
import { getWallColors } from '@/utils/wall-colors';

import { Profile } from './profile';

/** `customer` é `null` para um funcionário que não é cliente. */
async function loadProfile() {
  const { id, accessToken } = await requireUser();

  try {
    return { customer: await findCustomer(id, accessToken) };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect('/login');

    throw error;
  }
}

export async function ProfileContainer() {
  const profile = await loadOrNull(loadProfile(), 'Falha ao carregar o perfil');

  if (!profile) {
    return (
      <LoadError message="Não foi possível carregar seu perfil agora. Tente novamente em instantes." />
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className={`flex-1 overflow-hidden ${getWallColors(1)}`}>
        {profile.customer ? (
          <Profile customer={profile.customer} />
        ) : (
          <div className="px-gutter pt-[clamp(20px,2.5vw,36px)]">
            <h1 className="text-title-xl font-semibold">Meu perfil</h1>
            <Notice message="Sua conta não tem um cadastro de cliente, então não há dados para mostrar aqui." />
          </div>
        )}
      </main>
    </div>
  );
}
