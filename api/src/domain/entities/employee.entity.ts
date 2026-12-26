export interface Employee {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmployeeData {
  name: string;
  email: string;
  password: string;
}

export type CreateEmployeeData = Omit<EmployeeData, 'password'> & {
  passwordHash: string;
};

export interface EmployeeRepository {
  listAll: () => Promise<Employee[]>;
  listOne: (id: string) => Promise<Employee | null>;
  existsByEmail: (email: string) => Promise<boolean>;
  create: (newEmployee: CreateEmployeeData) => Promise<void>;
}
