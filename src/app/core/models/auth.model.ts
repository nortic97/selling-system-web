export * from './auth-token-payload.model';
export * from './auth-response.model';
export * from './auth-request-user.model';
export * from './auth-request-employee.model';
export * from './menu-item.model';

export type AccessType = 'SYSTEM' | 'POS' | 'ADMIN';

export enum DocumentTypeEnum {
  CC = 'CC',
  TI = 'TI',
  DNI = 'DNI',
  NIT = 'NIT',
  PEP = 'PEP',
}

export type DocumentType = 'CC' | 'TI' | 'DNI' | 'NIT' | 'PEP';

export interface RestModelLoginRequestDTO {
  username: string; // minLength 4, maxLength 100
  password: string; // minLength 8, maxLength 255
  accessType: AccessType;
}

export type LoginRequestDTO = RestModelLoginRequestDTO;

export interface RestModelEmployeeLoginRequestDTO {
  storeId: string; // UUID v4
  username: string; // minLength 4, maxLength 100
  password: string; // minLength 8, maxLength 255
  accessType: AccessType;
}

export type EmployeeLoginRequestDTO = RestModelEmployeeLoginRequestDTO;

export interface RestModelTokenExchangeRequestDTO {
  token: string;
  roleId: string; // UUID v4
}

export type TokenExchangeRequestDTO = RestModelTokenExchangeRequestDTO;

export interface RestModelRegisterUserRequestDTO {
  firstName: string; // maxLength 100
  lastName: string; // maxLength 100
  documentType: DocumentType | string;
  documentNumber: string; // maxLength 100
  username: string; // minLength 4, maxLength 100
  password: string; // minLength 8, maxLength 255
  email: string; // format email, maxLength 255
  phone: string; // maxLength 20
  address?: string; // maxLength 255
  dateOfBirth?: string; // format date (YYYY-MM-DD)
  photoUrl?: string;
}

export type RegisterUserRequestDTO = RestModelRegisterUserRequestDTO;

export interface RestModelUserResponseDTO {
  id: string; // UUID v4
  firstName: string;
  lastName: string;
  documentType: DocumentType | string;
  documentNumber: string;
  username: string;
  email: string;
  password?: string | null;
  phone?: string | null;
  isActive: boolean;
  address?: string | null;
  dateOfBirth?: string | null;
  photoUrl?: string | null;
  createdAt: string; // format date-time
  updatedAt: string; // format date-time
  deletedAt?: string | null;
}

export interface RestModelLoginResponseDTO {
  token: string;
  refreshToken: string;
  tokenType: 'Bearer' | string;
}

export type LoginResponseDTO = RestModelLoginResponseDTO;

export interface RestModelFieldErrorDetailDTO {
  field: string;
  rejectedValue?: string | null;
  message: string;
}

export type FieldErrorDetailDTO = RestModelFieldErrorDetailDTO;

export interface RestModelErrorResponseDTO {
  code: string;
  message: string;
  timestamp: string;
  details?: RestModelFieldErrorDetailDTO[];
}

export type ErrorResponseDTO = RestModelErrorResponseDTO;

export interface CompanyInfo {
  nit: string;
  name: string;
  tradeName?: string | null;
  status: 'active' | 'inactive';
}

export interface LoginCredentials {
  companyNit?: string;
  username: string;
  password: string;
  rememberMe?: boolean;
}

export interface EmployeeLoginCredentials {
  companyNit?: string;
  cashierCode: string;
  pin: string;
  rememberMe?: boolean;
}

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  firstName?: string;
  lastName?: string;
  role: 'owner' | 'admin' | 'staff';
  companyNit?: string;
}

export interface UserResponseDTO {
  id: string;
  firstName: string;
  lastName: string;
  documentType: DocumentType | string;
  documentNumber: string;
  username: string;
  email: string;
  password?: string | null;
  phone?: string | null;
  isActive: boolean;
  address?: string | null;
  dateOfBirth?: string | null;
  photoUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface AuthenticateRequest {
  username: string;
  password: string;
}
