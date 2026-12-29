'use server';

import { endSession } from '@/utils/session';

export async function logoutCustomer() {
  await endSession();
}
