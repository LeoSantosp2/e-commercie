'use server';

import { redirect, RedirectType } from 'next/navigation';

import { endSession } from '@/utils/session';

export async function logoutEmployee() {
  await endSession();
  // `replace`: o botão voltar do navegador não retorna à administração
  redirect('/admin/login', RedirectType.replace);
}
