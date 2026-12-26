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

export interface CustomerRepository {
  listAll: () => Promise<Customer[]>;
  listOne: (id: string) => Promise<Customer | null>;
}
