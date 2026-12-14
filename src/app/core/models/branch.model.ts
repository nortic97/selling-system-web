export interface RestModelBranchRequestDTO {
  storeId: string;
  name: string;
  address?: string;
  phoneNumber?: string;
  email?: string;
}

export type BranchRequestDTO = RestModelBranchRequestDTO;

export interface RestModelUpdateBranchRequestDTO {
  name: string;
  address?: string;
  phoneNumber?: string;
  email?: string;
}

export type UpdateBranchRequestDTO = RestModelUpdateBranchRequestDTO;

export interface RestModelBranchResponseDTO {
  id: string | null;
  storeId: string | null;
  name: string | null;
  address?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  isActive: boolean | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  deletedAt?: string | null;
}

export type BranchResponseDTO = RestModelBranchResponseDTO;

export interface RestModelPaginatedBranchResponseDTO {
  content: RestModelBranchResponseDTO[];
  totalElements?: number | null;
  totalPages?: number | null;
  size?: number | null;
  number?: number | null;
  first?: boolean | null;
  last?: boolean | null;
}

export type PaginatedBranchResponseDTO = RestModelPaginatedBranchResponseDTO;

export interface RestModelStatusRequest {
  active: boolean;
}

export type StatusRequestDTO = RestModelStatusRequest;

export interface BranchPageResponse {
  content: BranchResponseDTO[];
  totalElements: number | null | undefined;
  totalPages: number | null | undefined;
  size: number | null | undefined;
  number: number | null | undefined;
  first: boolean | null | undefined;
  last: boolean | null | undefined;
}

export interface BranchSummary {
  id: string | null;
  storeId: string | null;
  name: string | null;
  address?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  isActive: boolean | null;
}
