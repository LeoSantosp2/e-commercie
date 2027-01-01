/** A API aceita só endereços completos, mas documenta que podem faltar dados. */
export interface Address {
  id: string;
  address: string | null;
  number: number | null;
  complement: string | null;
  neighborhood: string | null;
  /** Só com dígitos. */
  zipCode: string | null;
  city: string | null;
  /** Sigla com 2 letras. */
  state: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NewAddress {
  address: string;
  number: number;
  complement?: string;
  neighborhood: string;
  zipCode: string;
  city: string;
  state: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  /** Só com dígitos. */
  cpf: string | null;
  /** Só com dígitos, com DDD. */
  phoneNumber: string | null;
  /** Data e hora em UTC: só o dia importa. */
  dateOfBirth: string | null;
  addresses: Address[];
  createdAt: string;
  updatedAt: string;
}

export interface CustomerChanges {
  name: string;
  cpf?: string;
  phoneNumber?: string;
  /** No formato AAAA-MM-DD. */
  dateOfBirth?: string;
}
