import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, finalize, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { APP_MESSAGES } from '../constants/app-messages.constants';
import {
  AuthUser,
  AuthenticateRequest,
  CompanyInfo,
  EmployeeLoginCredentials,
  LoginCredentials,
  RestModelLoginRequestDTO,
  RestModelEmployeeLoginRequestDTO,
  RestModelTokenExchangeRequestDTO,
  RestModelLoginResponseDTO,
  RestModelRegisterUserRequestDTO,
  RestModelUserResponseDTO,
  UserResponseDTO,
  LoginResponseDTO
} from '../models/auth.model';
import { CompanyStore, StoreSummary } from '../models/company-store.model';
import { LoaderService } from './loader.service';
import { TokenService } from './token.service';
import { MenuService } from './menu.service';
import { CookieService } from './cookie.service';
import { EmployeeService } from './employee.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  readonly tokenService = inject(TokenService);
  private readonly menuService = inject(MenuService);
  private readonly loaderService = inject(LoaderService);
  private readonly cookieService = inject(CookieService);
  private readonly employeeService = inject(EmployeeService);

  private readonly USER_COOKIE_KEY = 'ss_user_data';
  private readonly STORE_COOKIE_KEY = 'selected_company_store';

  // Signal state para usuario autenticado
  private readonly _currentUser = signal<AuthUser | null>(this.getInitialUser());
  readonly currentUser = this._currentUser.asReadonly();

  // Signal para indicar si se está cargando el usuario desde la API
  private readonly _isUserLoading = signal<boolean>(false);
  readonly isUserLoading = this._isUserLoading.asReadonly();

  // Estado de autenticación derivado del TokenService
  readonly isAuthenticated = computed(() => {
    return this.tokenService.isAuthenticated();
  });

  // Permisos disponibles
  readonly userPermissions = computed<string[]>(() => {
    return this.tokenService.permissions();
  });

  // Signal state para empresa verificada en el flujo multitenant
  private readonly _selectedCompany = signal<CompanyInfo | null>(null);
  readonly selectedCompany = this._selectedCompany.asReadonly();

  /**
   * Actualiza la empresa seleccionada directamente desde la respuesta de esStore.
   */
  setSelectedCompanyFromStore(company: CompanyInfo): void {
    this._selectedCompany.set(company);
  }

  /**
   * Limpia la empresa actualmente seleccionada en memoria.
   */
  clearCompany(): void {
    this._selectedCompany.set(null);
  }

  /**
   * Registra un nuevo usuario en el sistema (POST /api/v1/ms/auth/register).
   * No requiere token previo y retorna el usuario creado (UserResponseDTO).
   */
  registerUser(request: RestModelRegisterUserRequestDTO): Observable<RestModelUserResponseDTO> {
    const { basePath, registerUser } = environment.services.msAuth;
    const url = `${basePath}${registerUser || '/register'}`;

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Correlation-Id': this.generateUuid(),
      'Consumer-Id': 'selling-system-web'
    });

    this.loaderService.show(APP_MESSAGES.auth.REGISTER_LOADING);

    return this.http.post<RestModelUserResponseDTO>(url, request, { headers }).pipe(
      finalize(() => {
        this.loaderService.hide();
      })
    );
  }

  /**
   * Endpoint oficial para inicio de sesión de usuario normal / propietario.
   * Conecta con la URL configurada en environment (msAuth) y envía Correlation-Id y Consumer-Id.
   */
  authenticateUser(
    request: RestModelLoginRequestDTO,
    rememberMe: boolean = false
  ): Observable<RestModelLoginResponseDTO> {
    const { basePath, loginUser } = environment.services.msAuth;
    const url = `${basePath}${loginUser}`;

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Correlation-Id': this.generateUuid(),
      'Consumer-Id': 'selling-system-web'
    });

    return this.http.post<RestModelLoginResponseDTO>(url, request, { headers }).pipe(
      tap((res) => {
        this.tokenService.saveSession(res, rememberMe);
        this.syncUserFromToken(request.username, 'owner');
        this.fetchAndSaveUserToCookie();
      })
    );
  }

  /**
   * Endpoint oficial para inicio de sesión de empleado / cajero con storeId UUID.
   */
  authenticateEmployee(
    request: RestModelEmployeeLoginRequestDTO,
    rememberMe: boolean = false
  ): Observable<RestModelLoginResponseDTO> {
    const { basePath, loginEmployee } = environment.services.msAuth;
    const url = `${basePath}${loginEmployee}`;

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Correlation-Id': this.generateUuid(),
      'Consumer-Id': 'selling-system-web'
    });

    return this.http.post<RestModelLoginResponseDTO>(url, request, { headers }).pipe(
      tap((res) => {
        this.tokenService.saveSession(res, rememberMe);
        this.syncUserFromToken(request.username, 'staff', request.storeId);
        this.fetchEmployeeProfile();
      })
    );
  }

  /**
   * Endpoint oficial para intercambiar y enriquecer un token con un roleId específico.
   * Requiere header Authorization: Bearer <token>.
   */
  exchangeToken(roleId: string): Observable<RestModelLoginResponseDTO> {
    const { basePath, tokenExchange } = environment.services.msAuth;
    const url = `${basePath}${tokenExchange}`;
    const token = this.tokenService.getToken() ?? '';

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Correlation-Id': this.generateUuid(),
      'Consumer-Id': 'selling-system-web',
      Authorization: `Bearer ${token}`
    });

    const body: RestModelTokenExchangeRequestDTO = {
      token,
      roleId
    };

    return this.http.post<RestModelLoginResponseDTO>(url, body, { headers }).pipe(
      tap((res) => {
        this.tokenService.saveSession(res);
      })
    );
  }

  /**
   * Flujo de inicio de sesión de usuario / propietario (compatibilidad con vistas existentes).
   */
  login(credentials: LoginCredentials): Observable<LoginResponseDTO> {
    const request: RestModelLoginRequestDTO = {
      username: credentials.username,
      password: credentials.password,
      accessType: 'SYSTEM'
    };

    return this.authenticateUser(request, credentials.rememberMe ?? false).pipe(
      tap(() => {
        const payload = this.tokenService.payload();
        const firstName = payload?.firstName || '';
        const lastName = payload?.lastName || '';
        const fullName = firstName && lastName ? `${firstName} ${lastName}` : credentials.username;

        this._currentUser.set({
          id: this.tokenService.userId() ?? '',
          username: credentials.username,
          name: fullName,
          firstName,
          lastName,
          role: 'owner',
          companyNit: credentials.companyNit ?? this._selectedCompany()?.nit
        });
      })
    );
  }

  /**
   * Flujo de inicio de sesión de empleado (compatibilidad con vistas existentes).
   * Obtiene el storeId de la tienda persistida en localStorage o asignada en el flujo previo.
   */
  loginEmployee(credentials: EmployeeLoginCredentials): Observable<LoginResponseDTO> {
    const storedStore = this.getStoredStore();
    const candidateStoreId = credentials.companyNit;

    let storeId = '';
    if (candidateStoreId && this.isValidUuid(candidateStoreId)) {
      storeId = candidateStoreId;
    } else if (storedStore?.id && this.isValidUuid(storedStore.id)) {
      storeId = storedStore.id;
    }

    const request: RestModelEmployeeLoginRequestDTO = {
      storeId,
      username: credentials.cashierCode,
      password: credentials.pin,
      accessType: 'POS'
    };

    return this.authenticateEmployee(request, credentials.rememberMe ?? false).pipe(
      tap(() => {
        const payload = this.tokenService.payload();
        const firstName = payload?.firstName || '';
        const lastName = payload?.lastName || '';
        const fullName = firstName && lastName ? `${firstName} ${lastName}` : credentials.cashierCode;

        this._currentUser.set({
          id: this.tokenService.userId() ?? '',
          username: credentials.cashierCode,
          name: fullName,
          firstName,
          lastName,
          role: 'staff',
          companyNit: storeId || undefined
        });
      })
    );
  }

  /**
   * Cierra la sesión activa revocando cookies y menús.
   * La tienda del empleado se mantiene persistida en cookie según requerimiento.
   */
  logout(): void {
    this.tokenService.clearSession();
    this.menuService.revokeMenu();
    this._currentUser.set(null);
    this._selectedCompany.set(null);
    this.clearUserCookie();
    // Limpiar cookie de tienda
    this.cookieService.delete(this.STORE_COOKIE_KEY, '/');
    try {
      localStorage.removeItem('auth_token');
      sessionStorage.removeItem('auth_token');
    } catch {
      // Ignorar
    }
  }

  /**
   * Sincroniza los datos del usuario a partir del payload decodificado del JWT en cookie.
   */
  private syncUserFromToken(
    usernameFallback?: string,
    roleFallback: 'owner' | 'staff' = 'owner',
    storeFallback?: string
  ): void {
    const payload = this.tokenService.payload();
    if (payload) {
      const firstName = payload.firstName || '';
      const lastName = payload.lastName || '';
      const fullName = firstName && lastName ? `${firstName} ${lastName}` : (usernameFallback ?? '');

      this._currentUser.set({
        id: payload.sub,
        username: usernameFallback ?? '',
        name: fullName,
        firstName,
        lastName,
        role: roleFallback,
        companyNit: storeFallback ?? this._selectedCompany()?.nit
      });
    }
  }

  private getInitialUser(): AuthUser | null {
    if (this.tokenService.hasValidSession()) {
      const userFromCookie = this.getUserFromCookie();
      if (userFromCookie) {
        const fullName = userFromCookie.firstName && userFromCookie.lastName
          ? `${userFromCookie.firstName} ${userFromCookie.lastName}`
          : userFromCookie.username;
        return {
          id: userFromCookie.id,
          username: userFromCookie.username,
          name: fullName,
          firstName: userFromCookie.firstName,
          lastName: userFromCookie.lastName,
          role: 'owner'
        };
      }

      const payload = this.tokenService.payload();
      if (payload) {
        const fullName = payload.firstName && payload.lastName
          ? `${payload.firstName} ${payload.lastName}`
          : '';
        return {
          id: payload.sub,
          username: '',
          name: fullName,
          firstName: payload.firstName,
          lastName: payload.lastName,
          role: 'owner'
        };
      }
    }
    return null;
  }

  private getStoredStore(): CompanyStore | StoreSummary | null {
    try {
      // Intentar leer desde cookie primero
      const stored = this.cookieService.getObject<CompanyStore | StoreSummary>(this.STORE_COOKIE_KEY);
      if (stored) {
        return stored;
      }
      // Fallback a localStorage para migración
      const legacyStore =
        localStorage.getItem('selected_company_store') ||
        localStorage.getItem('employee_selected_company');
      if (legacyStore) {
        const store = JSON.parse(legacyStore) as CompanyStore | StoreSummary;
        // Migrar a cookie
        this.cookieService.setObject(this.STORE_COOKIE_KEY, store, {
          expires: 30 * 24 * 60 * 60, // 30 días
          path: '/',
          secure: true,
          sameSite: 'Lax'
        });
        // Limpiar localStorage
        localStorage.removeItem('selected_company_store');
        localStorage.removeItem('employee_selected_company');
        return store;
      }
    } catch {
      return null;
    }
    return null;
  }

  private isValidUuid(value: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(value);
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

  /**
   * Guarda el objeto user completo en base64 en una cookie con la misma expiración del JWT.
   */
  private saveUserToCookie(user: UserResponseDTO, tokenExpiresAt: Date): void {
    try {
      const userJson = JSON.stringify(user);
      const userBase64 = btoa(userJson);
      this.cookieService.set(this.USER_COOKIE_KEY, userBase64, {
        expires: tokenExpiresAt,
        path: '/',
        sameSite: 'Lax'
      });
    } catch {
      // Ignorar error al guardar cookie
    }
  }

  /**
   * Obtiene el objeto user desde la cookie en base64.
   */
  private getUserFromCookie(): UserResponseDTO | null {
    try {
      const userBase64 = this.cookieService.get(this.USER_COOKIE_KEY);
      if (!userBase64) {
        return null;
      }
      const userJson = atob(userBase64);
      return JSON.parse(userJson) as UserResponseDTO;
    } catch {
      return null;
    }
  }

  /**
   * Limpia la cookie del usuario.
   */
  private clearUserCookie(): void {
    this.cookieService.delete(this.USER_COOKIE_KEY, '/');
  }

  /**
   * Consulta el usuario por ID desde el servicio es-user.
   */
  getUserById(userId: string): Observable<UserResponseDTO> {
    const { basePath, getUserById } = environment.services.esUser;
    const url = `${basePath}${getUserById.replace(':id', userId)}`;

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Correlation-Id': this.generateUuid(),
      'Consumer-Id': 'selling-system-web',
      Authorization: `Bearer ${this.tokenService.getToken() ?? ''}`
    });

    return this.http.get<UserResponseDTO>(url, { headers });
  }

  /**
   * Autentica usuario usando el endpoint /authenticate de es-user.
   */
  authenticateUserFromEsUser(request: AuthenticateRequest): Observable<UserResponseDTO> {
    const { basePath, authenticate } = environment.services.esUser;
    const url = `${basePath}${authenticate}`;

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Correlation-Id': this.generateUuid(),
      'Consumer-Id': 'selling-system-web'
    });

    return this.http.post<UserResponseDTO>(url, request, { headers });
  }

  /**
   * Verifica si existe un usuario en cookie. Si no existe pero el JWT es válido,
   * consulta el usuario desde la API y lo guarda en cookie con la misma expiración del JWT.
   */
  async ensureUserInCookie(): Promise<void> {
    const userFromCookie = this.getUserFromCookie();

    if (userFromCookie) {
      return;
    }

    const token = this.tokenService.getToken();
    if (!token || this.tokenService.isExpired()) {
      return;
    }

    const userId = this.tokenService.userId();
    if (!userId) {
      return;
    }

    try {
      const user = await new Promise<UserResponseDTO>((resolve, reject) => {
        this.getUserById(userId).subscribe({
          next: resolve,
          error: reject
        });
      });

      const payload = this.tokenService.payload();
      if (payload?.exp) {
        const tokenExpiresAt = new Date(payload.exp * 1000);
        this.saveUserToCookie(user, tokenExpiresAt);
      }
    } catch {
      // Ignorar error al consultar usuario
    }
  }

  /**
   * Consulta el perfil del empleado desde es-employee para completar
   * nombre y apellidos en el estado del usuario autenticado.
   */
  private fetchEmployeeProfile(): void {
    const employeeId = this.tokenService.userId();
    if (!employeeId) {
      return;
    }

    this.employeeService.getEmployeeById(employeeId).subscribe({
      next: (emp) => {
        const fullName =
          emp.firstName && emp.lastName
            ? `${emp.firstName} ${emp.lastName}`
            : emp.username ?? '';

        this._currentUser.update((current) =>
          current
            ? {
                ...current,
                name: fullName || current.name,
                firstName: emp.firstName ?? current.firstName,
                lastName: emp.lastName ?? current.lastName,
                username: emp.username ?? current.username
              }
            : current
        );
      }
    });
  }

  /**
   * Consulta el usuario desde la API y lo guarda en cookie con la expiración del JWT.
   * Se usa después de iniciar sesión.
   */
  private fetchAndSaveUserToCookie(): void {
    const userId = this.tokenService.userId();
    if (!userId) {
      return;
    }

    this._isUserLoading.set(true);

    this.getUserById(userId).subscribe({
      next: (user) => {
        const payload = this.tokenService.payload();
        if (payload?.exp) {
          const tokenExpiresAt = new Date(payload.exp * 1000);
          this.saveUserToCookie(user, tokenExpiresAt);

          const fullName = user.firstName && user.lastName
            ? `${user.firstName} ${user.lastName}`
            : user.username;
          this._currentUser.set({
            id: user.id,
            username: user.username,
            name: fullName,
            firstName: user.firstName,
            lastName: user.lastName,
            role: 'owner'
          });
        }
        this._isUserLoading.set(false);
      },
      error: () => {
        this._isUserLoading.set(false);
      }
    });
  }
}
