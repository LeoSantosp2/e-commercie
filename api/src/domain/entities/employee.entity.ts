export interface Employee {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmployeeRepository {
  listAll: () => Promise<Employee[]>;
}
