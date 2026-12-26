import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';
import { JwtAccessTokenProvider } from '@/infrastructure/security/jwt.access.token.provider';

import { ensureAuthenticated } from '@/presentation/middlewares/ensure.authenticated';
import { ensureEmployee } from '@/presentation/middlewares/ensure.employee';

// Cadeia de middlewares das rotas restritas a funcionários autenticados
export const employeeOnly = [
  ensureAuthenticated(new JwtAccessTokenProvider()),
  ensureEmployee(new PrismaEmployeeRepository()),
];
