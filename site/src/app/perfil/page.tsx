import type { Metadata } from 'next';

import { ProfileContainer } from '@/containers/profile';

export const metadata: Metadata = { title: 'Meu perfil' };

export default function ProfilePage() {
  return <ProfileContainer />;
}
