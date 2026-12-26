export interface Address {
  id: string;
  address: string | null;
  number: number | null;
  city: string | null;
  state: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AddressData {
  address: string;
  number: number;
  city: string;
  state: string;
}

export interface AddressRepository {
  create: (customerId: string, newAddress: AddressData) => Promise<void>;
}
