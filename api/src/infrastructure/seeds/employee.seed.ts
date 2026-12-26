import 'dotenv/config';

import prisma from '@/infrastructure/config/prisma';

import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';
import { BcryptPasswordHasher } from '@/infrastructure/security/bcrypt.password.hasher';

import { CreateUseCase } from '@/application/use-case/employee/create.useCase';

import { ConflictError } from '@/domain/errors/app.error';

import { employeeSchema } from '@/presentation/validations/employee.validation';

import { logger } from '@/presentation/utils/logger';

// Cria o primeiro funcionário, que poderá cadastrar os demais pela API
const seedEmployee = async () => {
  const result = employeeSchema.safeParse({
    name: process.env.SEED_EMPLOYEE_NAME,
    email: process.env.SEED_EMPLOYEE_EMAIL,
    password: process.env.SEED_EMPLOYEE_PASSWORD,
  });

  if (!result.success) {
    const issues = result.error.issues
      .map(({ path, message }) => `${path.join('.')}: ${message}`)
      .join('; ');

    logger.error(`Variáveis SEED_EMPLOYEE_* inválidas no .env: ${issues}`);
    process.exitCode = 1;

    return;
  }

  const createUseCase = new CreateUseCase(
    new PrismaEmployeeRepository(),
    new BcryptPasswordHasher(),
  );

  try {
    await createUseCase.execute(result.data);

    logger.success(`Funcionário ${result.data.email} criado com sucesso`);
  } catch (error) {
    if (!(error instanceof ConflictError)) throw error;

    logger.warn(`E-mail ${result.data.email} já cadastrado. Nada foi alterado`);
  }
};

seedEmployee()
  .catch((error) => {
    logger.error('Falha ao executar o seed de funcionário', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
