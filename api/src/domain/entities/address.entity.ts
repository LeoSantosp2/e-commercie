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
  create: (customerId: string, newAddress: AddressData) => Promise<void>;
}
