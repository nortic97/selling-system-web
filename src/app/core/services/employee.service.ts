import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  RestModelChangeEmailRequest,
  RestModelChangeEmployeeStatusRequest,
  RestModelChangePhoneRequest,
  RestModelChangeUsernameRequest,
  RestModelCreateEmployeeRequestDTO,
  RestModelEmployeeResponseDTO,
  RestModelPaginatedEmployeeResponseDTO,
  RestModelUpdateEmployeeRequestDTO
} from '../models/employee.model';
import { TokenService } from './token.service';

@Injectable({
  providedIn: 'root'
})
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly tokenService = inject(TokenService);

  /**
   * Listar empleados paginados de una tienda (GET /api/v1/es/employee).
   * Requiere header Store-Id.
   */
  getAllEmployees(
    storeId: string,
    page: number = 1,
    size: number = 10,
    sort?: string[]
  ): Observable<RestModelPaginatedEmployeeResponseDTO> {
    const { basePath, getAllEmployees } = environment.services.esEmployee;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const url = `${cleanBasePath}${getAllEmployees || ''}`;

    let headers = this.createDefaultHeaders().set('Store-Id', storeId);

    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (sort && sort.length > 0) {
      sort.forEach((s) => {
        params = params.append('sort', s);
      });
    }

    return this.http.get<RestModelPaginatedEmployeeResponseDTO>(url, { headers, params });
  }

  /**
   * Crear un nuevo empleado (POST /api/v1/es/employee)
   */
  createEmployee(
    request: RestModelCreateEmployeeRequestDTO
  ): Observable<RestModelEmployeeResponseDTO> {
    const { basePath, createEmployee } = environment.services.esEmployee;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const url = `${cleanBasePath}${createEmployee || ''}`;

    const headers = this.createDefaultHeaders();
    return this.http.post<RestModelEmployeeResponseDTO>(url, request, { headers });
  }

  /**
   * Obtener un empleado por ID (GET /api/v1/es/employee/{id})
   */
  getEmployeeById(id: string): Observable<RestModelEmployeeResponseDTO> {
    const { basePath, getEmployeeById } = environment.services.esEmployee;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (getEmployeeById || '/:id').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    return this.http.get<RestModelEmployeeResponseDTO>(url, { headers });
  }

  /**
   * Actualizar un empleado existente (PUT /api/v1/es/employee/{id})
   */
  updateEmployee(
    id: string,
    request: RestModelUpdateEmployeeRequestDTO
  ): Observable<RestModelEmployeeResponseDTO> {
    const { basePath, updateEmployee } = environment.services.esEmployee;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (updateEmployee || '/:id').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    return this.http.put<RestModelEmployeeResponseDTO>(url, request, { headers });
  }

  /**
   * Eliminar un empleado (soft delete) (DELETE /api/v1/es/employee/{id})
   */
  deleteEmployee(id: string): Observable<void> {
    const { basePath, deleteEmployee } = environment.services.esEmployee;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (deleteEmployee || '/:id').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    return this.http.delete<void>(url, { headers });
  }

  /**
   * Activar o desactivar un empleado (PATCH /api/v1/es/employee/{id}/status)
   */
  changeStatus(id: string, active: boolean): Observable<RestModelEmployeeResponseDTO> {
    const { basePath, changeStatus } = environment.services.esEmployee;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (changeStatus || '/:id/status').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    const body: RestModelChangeEmployeeStatusRequest = { active };
    return this.http.patch<RestModelEmployeeResponseDTO>(url, body, { headers });
  }

  /**
   * Cambiar nombre de usuario (PATCH /api/v1/es/employee/{id}/username)
   */
  changeUsername(id: string, username: string): Observable<RestModelEmployeeResponseDTO> {
    const { basePath, changeUsername } = environment.services.esEmployee;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (changeUsername || '/:id/username').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    const body: RestModelChangeUsernameRequest = { username };
    return this.http.patch<RestModelEmployeeResponseDTO>(url, body, { headers });
  }

  /**
   * Cambiar email del empleado (PATCH /api/v1/es/employee/{id}/email)
   */
  changeEmail(id: string, email: string): Observable<RestModelEmployeeResponseDTO> {
    const { basePath, changeEmail } = environment.services.esEmployee;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (changeEmail || '/:id/email').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    const body: RestModelChangeEmailRequest = { email };
    return this.http.patch<RestModelEmployeeResponseDTO>(url, body, { headers });
  }

  /**
   * Cambiar teléfono del empleado (PATCH /api/v1/es/employee/{id}/phone)
   */
  changePhone(id: string, phone: string): Observable<RestModelEmployeeResponseDTO> {
    const { basePath, changePhone } = environment.services.esEmployee;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (changePhone || '/:id/phone').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    const body: RestModelChangePhoneRequest = { phone };
    return this.http.patch<RestModelEmployeeResponseDTO>(url, body, { headers });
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
