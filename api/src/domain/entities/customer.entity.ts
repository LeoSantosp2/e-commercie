import { Address } from '@/domain/entities/address.entity';

export interface Customer {
  id: string;
  name: string;
  email: string;
  cpf: string | null;
  phoneNumber: string | null;
  dateOfBirth: Date | null;
  addresses: Address[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerData {
  name: string;
  email: string;
  password: string;
  cpf?: string;
  phoneNumber?: string;
  dateOfBirth?: Date;
}

export type CreateCustomerData = Omit<CustomerData, 'password'> & {
  passwordHash: string;
};

export type UpdateCustomerData = Omit<CustomerData, 'email' | 'password'>;

export interface CustomerRepository {
  listAll: () => Promise<Customer[]>;
  listOne: (id: string) => Promise<Customer | null>;
  existsById: (id: string) => Promise<boolean>;
  existsByEmail: (email: string) => Promise<boolean>;
  existsByCpf: (cpf: string, ignoreCustomerId?: string) => Promise<boolean>;
  create: (newCustomer: CreateCustomerData) => Promise<void>;
  update: (id: string, customer: UpdateCustomerData) => Promise<void>;
  delete: (id: string) => Promise<void>;
}
