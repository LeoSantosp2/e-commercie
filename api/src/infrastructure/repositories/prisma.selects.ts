// Seleções e mapeamentos do Prisma compartilhados entre os repositórios

export const selectAddress = {
  id: true,
  address: true,
  number: true,
  complement: true,
  neighborhood: true,
  zipCode: true,
  city: true,
  state: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const selectUser = {
  select: { name: true, email: true },
} as const;

interface WithUser {
  userId: string;
  user: { name: string; email: string };
}

// Achata o registro de cliente/funcionário, trazendo id, nome e e-mail do usuário para o primeiro nível
export const flattenUser = <T extends WithUser>({
  userId,
  user,
  ...rest
}: T) => ({
  id: userId,
  name: user.name,
  email: user.email,
  ...rest,
});
