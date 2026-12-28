import { Header } from '@/components/header';
import { getWallColors } from '@/utils/wall-colors';

import { Cart } from './cart';

export function CartContainer() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className={`flex-1 overflow-hidden ${getWallColors(1)}`}>
        <Cart />
      </main>
    </div>
  );
}
