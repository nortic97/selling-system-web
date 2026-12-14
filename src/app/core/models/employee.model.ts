export enum DocumentTypeEnum {
  CC = 'CC',
  TI = 'TI',
  DNI = 'DNI',
  NIT = 'NIT',
  PEP = 'PEP'
}

export interface RestModelCreateEmployeeRequestDTO {
  storeId: string;
  firstName: string;
  lastName: string;
  documentType: DocumentTypeEnum;
  documentNumber: string;
  username: string;
  password: string;
  email: string;
  phone: string;
  address?: string;
  dateOfBirth?: string;
  photoUrl?: string;
}

export type CreateEmployeeRequestDTO = RestModelCreateEmployeeRequestDTO;

export interface RestModelUpdateEmployeeRequestDTO {
  firstName: string;
  lastName: string;
  documentType: DocumentTypeEnum;
  documentNumber: string;
  address?: string;
  dateOfBirth?: string;
  photoUrl?: string;
}

export type UpdateEmployeeRequestDTO = RestModelUpdateEmployeeRequestDTO;

export interface RestModelEmployeeResponseDTO {
  id: string | null;
  storeId: string | null;
  firstName: string | null;
  lastName: string | null;
  documentType: DocumentTypeEnum | null;
  documentNumber: string | null;
  username: string | null;
  email: string | null;
  password?: string | null;
  phone?: string | null;
  isActive: boolean | null;
  address?: string | null;
  dateOfBirth?: string | null;
  photoUrl?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  deletedAt?: string | null;
}

export type EmployeeResponseDTO = RestModelEmployeeResponseDTO;

export interface RestModelPaginatedEmployeeResponseDTO {
  content: RestModelEmployeeResponseDTO[];
  totalElements?: number | null;
  totalPages?: number | null;
  size?: number | null;
  number?: number | null;
  first?: boolean | null;
  last?: boolean | null;
}

export type PaginatedEmployeeResponseDTO = RestModelPaginatedEmployeeResponseDTO;

export interface RestModelEmployeeQueryRequestDTO {
  query?: string;
  page?: number;
  size?: number;
  sort?: string[];
}

export type EmployeeQueryRequestDTO = RestModelEmployeeQueryRequestDTO;

export interface RestModelEmployeeSearchRequestDTO {
  firstName?: string;
  lastName?: string;
  documentType?: DocumentTypeEnum;
  documentNumber?: string;
  username?: string;
  email?: string;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  isActive?: boolean;
  page?: number;
  size?: number;
  sort?: string[];
}

export type EmployeeSearchRequestDTO = RestModelEmployeeSearchRequestDTO;

export interface RestModelChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export type ChangePasswordRequestDTO = RestModelChangePasswordRequest;

export interface RestModelChangeUsernameRequest {
  username: string;
}

export type ChangeUsernameRequestDTO = RestModelChangeUsernameRequest;

export interface RestModelChangeEmailRequest {
  email: string;
}

export type ChangeEmailRequestDTO = RestModelChangeEmailRequest;

export interface RestModelChangePhoneRequest {
  phone: string;
}

export type ChangePhoneRequestDTO = RestModelChangePhoneRequest;

export interface RestModelChangeEmployeeStatusRequest {
  active: boolean;
}

export type ChangeEmployeeStatusRequestDTO = RestModelChangeEmployeeStatusRequest;

export interface RestModelAuthenticateRequest {
  storeId: string;
  username: string;
  password: string;
}

export type AuthenticateEmployeeRequestDTO = RestModelAuthenticateRequest;
