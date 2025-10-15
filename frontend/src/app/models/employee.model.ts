import { UserRole } from './role.model';
import { Pagination } from './pagination.model';

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface EmployeeResponse {
  data: Employee[];
  pagination: Pagination;
}