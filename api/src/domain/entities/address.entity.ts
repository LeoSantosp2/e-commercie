export interface Address {
  id: string;
  address: string | null;
  number: number | null;
  complement: string | null;
  neighborhood: string | null;
  zipCode: string | null;
  city: string | null;
  state: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AddressData {
  address: string;
  number: number;
  complement?: string;
  neighborhood: string;
  zipCode: string;
  city: string;
  state: string;
}

export interface AddressRepository {
  listAll: (customerId: string) => Promise<Address[]>;
  listOne: (customerId: string, id: string) => Promise<Address | null>;
  create: (customerId: string, newAddress: AddressData) => Promise<void>;
  update: (id: string, address: AddressData) => Promise<void>;
  delete: (id: string) => Promise<void>;
}
