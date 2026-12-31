import { AccountLayout } from '@/components/account-layout';
import { AdminHeader } from '@/components/admin-header';

import { EmployeeForm } from './employee-form';

export function AdminEmployeesContainer() {
  return (
    <AccountLayout
      header={<AdminHeader />}
      title="Novo funcionário"
      className="min-h-[max(930px,100dvh)]"
      wallIndex={2}
    >
      <EmployeeForm />
    </AccountLayout>
  );
}
