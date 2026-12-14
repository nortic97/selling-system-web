import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  BranchPageResponse,
  BranchSummary,
  RestModelBranchRequestDTO,
  RestModelBranchResponseDTO,
  RestModelUpdateBranchRequestDTO,
  RestModelStatusRequest,
  RestModelPaginatedBranchResponseDTO
} from '../models/branch.model';
import { TokenService } from './token.service';

@Injectable({
  providedIn: 'root'
})
export class BranchService {
  private readonly http = inject(HttpClient);
  private readonly tokenService = inject(TokenService);

  private readonly STORAGE_KEY = 'selected_branch';
  private readonly _currentBranch = signal<BranchSummary | null>(this.getStoredBranch());
  readonly currentBranch = this._currentBranch.asReadonly();
  readonly hasBranch = computed(() => this._currentBranch() !== null);

  /**
   * Consulta las sucursales de una tienda específica con paginación.
   * Requiere header Store-Id.
   */
  getBranchesByStore(
    storeId: string,
    page: number = 1,
    size: number = 10,
    sort: string = 'name,asc'
  ): Observable<RestModelPaginatedBranchResponseDTO> {
    return this.getAllBranches(storeId, page, size, [sort]);
  }

  /**
   * Listar todas las sucursales de una tienda (GET /api/v1/es/branch)
   */
  getAllBranches(
    storeId: string,
    page: number = 1,
    size: number = 10,
    sort?: string[]
  ): Observable<RestModelPaginatedBranchResponseDTO> {
    const { basePath, getAllBranches } = environment.services.esBranch;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const url = `${cleanBasePath}${getAllBranches || ''}`;

    let headers = new HttpHeaders({
      'Store-Id': storeId,
      'Correlation-Id': this.generateUuid(),
      'Consumer-Id': 'selling-system-web'
    });

    const token = this.tokenService.getToken();
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (sort && sort.length > 0) {
      sort.forEach((s) => {
        params = params.append('sort', s);
      });
    }

    return this.http.get<RestModelPaginatedBranchResponseDTO>(url, { headers, params });
  }

  /**
   * Obtener una sucursal por ID (GET /api/v1/es/branch/{id})
   */
  getBranchById(id: string): Observable<RestModelBranchResponseDTO> {
    const { basePath, getBranchById } = environment.services.esBranch;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (getBranchById || '/:id').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    return this.http.get<RestModelBranchResponseDTO>(url, { headers });
  }

  /**
   * Crear una nueva sucursal (POST /api/v1/es/branch)
   */
  createBranch(request: RestModelBranchRequestDTO): Observable<RestModelBranchResponseDTO> {
    const { basePath, createBranch } = environment.services.esBranch;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const url = `${cleanBasePath}${createBranch || ''}`;

    const headers = this.createDefaultHeaders();
    return this.http.post<RestModelBranchResponseDTO>(url, request, { headers });
  }

  /**
   * Actualizar una sucursal (PUT /api/v1/es/branch/{id})
   */
  updateBranch(
    id: string,
    request: RestModelUpdateBranchRequestDTO
  ): Observable<RestModelBranchResponseDTO> {
    const { basePath, updateBranch } = environment.services.esBranch;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (updateBranch || '/:id').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    return this.http.put<RestModelBranchResponseDTO>(url, request, { headers });
  }

  /**
   * Eliminar una sucursal (soft delete) (DELETE /api/v1/es/branch/{id})
   */
  deleteBranch(id: string): Observable<void> {
    const { basePath, deleteBranch } = environment.services.esBranch;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (deleteBranch || '/:id').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    return this.http.delete<void>(url, { headers });
  }

  /**
   * Actualizar estado de una sucursal (PATCH /api/v1/es/branch/{id}/status)
   */
  changeStatus(id: string, active: boolean): Observable<RestModelBranchResponseDTO> {
    const { basePath, changeStatus } = environment.services.esBranch;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (changeStatus || '/:id/status').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    const body: RestModelStatusRequest = { active };
    return this.http.patch<RestModelBranchResponseDTO>(url, body, { headers });
  }

  /**
   * Restaurar una sucursal eliminada (PATCH /api/v1/es/branch/{id}/restore)
   */
  restoreBranch(id: string): Observable<RestModelBranchResponseDTO> {
    const { basePath, restoreBranch } = environment.services.esBranch;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (restoreBranch || '/:id/restore').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    return this.http.patch<RestModelBranchResponseDTO>(url, {}, { headers });
  }

  /**
   * Asigna la sucursal al Signal reactivo y persiste en localStorage.
   */
  setCurrentBranch(branch: BranchSummary): void {
    this._currentBranch.set(branch);
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(branch));
    } catch {
      // Manejo silencioso en entornos restringidos
    }
  }

  /**
   * Limpia la sucursal en memoria y elimina del almacenamiento persistente.
   */
  clearBranch(): void {
    this._currentBranch.set(null);
    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch {
      // Manejo silencioso
    }
  }

  /**
   * Recupera la sucursal persistida desde localStorage si existe.
   */
  getStoredBranch(): BranchSummary | null {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored) as BranchSummary;
      }
    } catch {
      return null;
    }
    return null;
  }

  private createDefaultHeaders(): HttpHeaders {
    let headers = new HttpHeaders({
      'Correlation-Id': this.generateUuid(),
      'Consumer-Id': 'selling-system-web',
      'Content-Type': 'application/json'
    });

    const token = this.tokenService.getToken();
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    return headers;
  }

  private generateUuid(): string {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
}
