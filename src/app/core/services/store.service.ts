import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, finalize, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { APP_MESSAGES } from '../constants/app-messages.constants';
import {
  CompanyStore,
  StorePageResponse,
  StoreSummary,
  TaxType,
  RestModelStoreResponseDTO,
  RestModelStoreRequestDTO,
  RestModelUpdateStoreRequestDTO,
  RestModelStatusRequest,
  RestModelPhoneRequestDTO,
  RestModelEmailRequestDTO,
  RestModelPaginatedStoreResponseDTO
} from '../models/company-store.model';
import { CookieService } from './cookie.service';
import { LoaderService } from './loader.service';
import { TokenService } from './token.service';

@Injectable({
  providedIn: 'root'
})
export class StoreService {
  private readonly http = inject(HttpClient);
  private readonly loaderService = inject(LoaderService);
  private readonly tokenService = inject(TokenService);
  private readonly cookieService = inject(CookieService);

  private readonly COOKIE_KEY = 'selected_company_store';
  private readonly LEGACY_STORAGE_KEY = 'employee_selected_company';

  private readonly COOKIE_OPTIONS = {
    expires: 30 * 24 * 60 * 60, // 30 días en segundos
    path: '/',
    secure: true,
    sameSite: 'Lax' as const
  };

  // Signal reactivo para la tienda / empresa actualmente seleccionada
  private readonly _currentStore = signal<CompanyStore | StoreSummary | null>(this.getStoredStore());
  readonly currentStore = this._currentStore.asReadonly();
  readonly hasStore = computed(() => this._currentStore() !== null);

  // Alias para interoperabilidad
  readonly selectedCompany = this.currentStore;
  readonly hasSelectedCompany = this.hasStore;

  // Estado del modal de selección de tienda para Owner
  readonly isStoreModalOpen = signal<boolean>(false);
  readonly openToBranchSelection = signal<boolean>(false);

  openStoreModal(): void {
    this.openToBranchSelection.set(false);
    this.isStoreModalOpen.set(true);
  }

  openBranchModal(): void {
    this.openToBranchSelection.set(true);
    this.isStoreModalOpen.set(true);
  }

  closeStoreModal(): void {
    this.isStoreModalOpen.set(false);
    this.openToBranchSelection.set(false);
  }

  /**
   * Consulta las tiendas asociadas al Owner autenticado en esStore con paginación y headers requeridos:
   * Headers: Owner-Id (desde sub del token), Consumer-Id, Correlation-Id.
   */
  getStoresByOwner(
    page: number = 1,
    size: number = 10,
    sort: string = 'name,asc'
  ): Observable<StorePageResponse> {
    return this.getAllStores(page, size, [sort]);
  }

  /**
   * Listar todas las tiendas del propietario (GET /api/v1/es/store)
   */
  getAllStores(
    page: number = 1,
    size: number = 10,
    sort?: string[]
  ): Observable<RestModelPaginatedStoreResponseDTO> {
    const ownerId = this.tokenService.userId();
    if (!ownerId) {
      return of({
        content: [],
        totalElements: 0,
        totalPages: 0,
        size,
        number: page,
        first: true,
        last: true
      });
    }

    const { basePath, getAllStores } = environment.services.esStore;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const url = `${cleanBasePath}${getAllStores || ''}`;

    let headers = new HttpHeaders({
      'Owner-Id': ownerId,
      'Consumer-Id': 'selling-system-web',
      'Correlation-Id': this.generateUuid()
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

    this.loaderService.show(APP_MESSAGES.store.LOADING_LIST);

    return this.http.get<RestModelPaginatedStoreResponseDTO>(url, { headers, params }).pipe(
      finalize(() => {
        this.loaderService.hide();
      })
    );
  }

  /**
   * Obtener una tienda por ID (GET /api/v1/es/store/{id})
   */
  getStoreById(id: string): Observable<RestModelStoreResponseDTO> {
    const { basePath, getStoreById } = environment.services.esStore;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (getStoreById || '/:id').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    return this.http.get<RestModelStoreResponseDTO>(url, { headers });
  }

  /**
   * Crear una nueva tienda (POST /api/v1/es/store)
   */
  createStore(request: RestModelStoreRequestDTO): Observable<RestModelStoreResponseDTO> {
    const { basePath, createStore } = environment.services.esStore;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const url = `${cleanBasePath}${createStore || ''}`;

    const headers = this.createDefaultHeaders();
    return this.http.post<RestModelStoreResponseDTO>(url, request, { headers });
  }

  /**
   * Actualizar una tienda (PUT /api/v1/es/store/{id})
   */
  updateStore(
    id: string,
    request: RestModelUpdateStoreRequestDTO
  ): Observable<RestModelStoreResponseDTO> {
    const { basePath, updateStore } = environment.services.esStore;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (updateStore || '/:id').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    return this.http.put<RestModelStoreResponseDTO>(url, request, { headers });
  }

  /**
   * Eliminar una tienda (soft delete) (DELETE /api/v1/es/store/{id})
   */
  deleteStore(id: string): Observable<void> {
    const { basePath, deleteStore } = environment.services.esStore;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (deleteStore || '/:id').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    return this.http.delete<void>(url, { headers });
  }

  /**
   * Actualizar estado de una tienda (PATCH /api/v1/es/store/{id}/status)
   */
  changeStatus(id: string, active: boolean): Observable<RestModelStoreResponseDTO> {
    const { basePath, changeStatus } = environment.services.esStore;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (changeStatus || '/:id/status').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    const body: RestModelStatusRequest = { active };
    return this.http.patch<RestModelStoreResponseDTO>(url, body, { headers });
  }

  /**
   * Restaurar una tienda eliminada (PATCH /api/v1/es/store/{id}/restore)
   */
  restoreStore(id: string): Observable<RestModelStoreResponseDTO> {
    const { basePath, restoreStore } = environment.services.esStore;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (restoreStore || '/:id/restore').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    return this.http.patch<RestModelStoreResponseDTO>(url, {}, { headers });
  }

  /**
   * Cambiar número de teléfono de una tienda (PATCH /api/v1/es/store/{id}/phone)
   */
  changePhone(id: string, phoneNumber: string): Observable<RestModelStoreResponseDTO> {
    const { basePath, changePhone } = environment.services.esStore;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (changePhone || '/:id/phone').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    const body: RestModelPhoneRequestDTO = { phoneNumber };
    return this.http.patch<RestModelStoreResponseDTO>(url, body, { headers });
  }

  /**
   * Cambiar correo electrónico de una tienda (PATCH /api/v1/es/store/{id}/email)
   */
  changeEmail(id: string, contactEmail: string): Observable<RestModelStoreResponseDTO> {
    const { basePath, changeEmail } = environment.services.esStore;
    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const path = (changeEmail || '/:id/email').replace(':id', encodeURIComponent(id));
    const url = `${cleanBasePath}${path.startsWith('/') ? path : `/${path}`}`;

    const headers = this.createDefaultHeaders();
    const body: RestModelEmailRequestDTO = { contactEmail };
    return this.http.patch<RestModelStoreResponseDTO>(url, body, { headers });
  }

  /**
   * Consulta los datos de la tienda/empresa en es-store por tipo e identificación fiscal.
   */
  getStoreByTax(taxType: TaxType | string, taxId: string): Observable<CompanyStore> {
    const cleanTaxType = taxType.trim().toUpperCase();
    const cleanTaxId = taxId.trim();

    const { basePath, getStoreByTaxIdAndTaxType } = environment.services.esStore;
    const pathTemplate = getStoreByTaxIdAndTaxType || '/tax-id/:taxType/:taxId';

    const resolvedPath = pathTemplate
      .replace(':taxType', encodeURIComponent(cleanTaxType))
      .replace(':taxId', encodeURIComponent(cleanTaxId));

    const cleanBasePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    const cleanPath = resolvedPath.startsWith('/') ? resolvedPath : `/${resolvedPath}`;
    const url = `${cleanBasePath}${cleanPath}`;

    const headers = new HttpHeaders({
      'Correlation-Id': this.generateUuid(),
      'Consumer-Id': 'selling-system-web'
    });

    this.loaderService.show(APP_MESSAGES.store.LOADING_BY_TAX);

    return this.http.get<CompanyStore>(url, { headers }).pipe(
      tap((store) => {
        this.setCurrentStore(store);
      }),
      finalize(() => {
        this.loaderService.hide();
      })
    );
  }

  /**
   * Alias de getStoreByTax según la operación del contrato.
   */
  getStoreByTaxIdAndTaxType(taxType: TaxType | string, taxId: string): Observable<CompanyStore> {
    return this.getStoreByTax(taxType, taxId);
  }

  /**
   * Asigna la tienda al Signal reactivo y persiste en cookie con base64.
   */
  setCurrentStore(store: CompanyStore | StoreSummary): void {
    this._currentStore.set(store);
    try {
      this.cookieService.setObject(this.COOKIE_KEY, store, this.COOKIE_OPTIONS);
      // Migrar desde localStorage si existe
      this.migrateFromLocalStorage();
    } catch {
      // Manejo silencioso en entornos restringidos
    }
  }

  setSelectedCompany(store: CompanyStore | StoreSummary): void {
    this.setCurrentStore(store);
  }

  /**
   * Limpia la tienda en memoria y elimina del almacenamiento persistente.
   */
  clearStore(): void {
    this._currentStore.set(null);
    try {
      this.cookieService.delete(this.COOKIE_KEY, '/');
      // Limpiar también localStorage por compatibilidad
      localStorage.removeItem(this.LEGACY_STORAGE_KEY);
    } catch {
      // Manejo silencioso
    }
  }

  clearCompany(): void {
    this.clearStore();
  }

  /**
   * Recupera la tienda persistida desde cookie si existe.
   * Si no existe en cookie, intenta migrar desde localStorage.
   */
  getStoredStore(): CompanyStore | StoreSummary | null {
    try {
      const stored = this.cookieService.getObject<CompanyStore | StoreSummary>(this.COOKIE_KEY);
      if (stored) {
        return stored;
      }
      // Intentar migrar desde localStorage
      return this.migrateFromLocalStorage();
    } catch {
      return null;
    }
  }

  /**
   * Migra los datos desde localStorage a cookie.
   */
  private migrateFromLocalStorage(): CompanyStore | StoreSummary | null {
    try {
      const legacyStore = localStorage.getItem(this.LEGACY_STORAGE_KEY);
      if (legacyStore) {
        const store = JSON.parse(legacyStore) as CompanyStore | StoreSummary;
        // Guardar en cookie
        this.cookieService.setObject(this.COOKIE_KEY, store, this.COOKIE_OPTIONS);
        // Limpiar localStorage
        localStorage.removeItem(this.LEGACY_STORAGE_KEY);
        return store;
      }
    } catch {
      // Manejo silencioso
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
