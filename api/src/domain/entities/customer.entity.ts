export interface Address {
  id: string;
  address: string | null;
  number: number | null;
  city: string | null;
  state: string | null;
  createdAt: Date;
  updatedAt: Date;
}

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
  existsByEmail: (email: string) => Promise<boolean>;
  existsByCpf: (cpf: string, ignoreCustomerId?: string) => Promise<boolean>;
  create: (newCustomer: CreateCustomerData) => Promise<void>;
  update: (id: string, customer: UpdateCustomerData) => Promise<void>;
}
