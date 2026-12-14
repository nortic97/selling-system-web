import { Injectable, computed, inject, signal } from '@angular/core';
import { CookieService } from './cookie.service';
import { AuthTokenPayload } from '../models/auth-token-payload.model';
import { AuthResponse } from '../models/auth-response.model';

@Injectable({
  providedIn: 'root'
})
export class TokenService {
  private readonly cookieService = inject(CookieService);

  private readonly TOKEN_COOKIE_KEY = 'ss_auth_token';
  private readonly REFRESH_COOKIE_KEY = 'ss_refresh_token';
  private readonly REMEMBER_COOKIE_KEY = 'ss_remember_me';
  private readonly TAB_SESSION_STORAGE_KEY = 'ss_tab_session';

  // Signals para estado reactivo del token, refresh token y preferencia de recordar sesión
  private readonly _token = signal<string | null>(null);
  readonly token = this._token.asReadonly();

  private readonly _refreshToken = signal<string | null>(null);
  readonly refreshToken = this._refreshToken.asReadonly();

  private readonly _rememberMe = signal<boolean>(false);
  readonly rememberMe = this._rememberMe.asReadonly();

  // Payload computado decodificado del JWT
  readonly payload = computed<AuthTokenPayload | null>(() => {
    const currentToken = this._token();
    if (!currentToken) return null;
    return this.decodeJwtPayload(currentToken);
  });

  // Permisos computados desde el token
  readonly permissions = computed<string[]>(() => {
    return this.payload()?.permissions ?? [];
  });

  // Identificador de usuario (sub)
  readonly userId = computed<string | null>(() => {
    return this.payload()?.sub ?? null;
  });

  // Estado de expiración
  readonly isExpired = computed<boolean>(() => {
    const payload = this.payload();
    return this.isPayloadExpired(payload);
  });

  // Estado de autenticación activo y válido
  readonly isAuthenticated = computed<boolean>(() => {
    return !!this._token() && !this.isExpired();
  });

  constructor() {
    this.restoreSessionFromCookies();
  }

  /**
   * Almacena la respuesta real de autenticación (token y refreshToken) en cookies.
   * - Si rememberMe está activo: guarda las cookies hasta la expiración (`exp`) de cada JWT.
   * - Si rememberMe está inactivo: guarda cookies de sesión (sin `expires`) vinculadas a la pestaña
   *   actual para eliminar los tokens al cerrar la pestaña o salir del navegador.
   */
  saveSession(authResponse: AuthResponse, rememberMe?: boolean): void {
    const { token, refreshToken } = authResponse;
    const shouldRemember = rememberMe ?? this._rememberMe();
    const payload = this.decodeJwtPayload(token);
    const refreshPayload = refreshToken ? this.decodeJwtPayload(refreshToken) : null;

    if (shouldRemember) {
      const tokenExpires = payload?.exp ? new Date(payload.exp * 1000) : 86400;
      const refreshExpires = refreshPayload?.exp
        ? new Date(refreshPayload.exp * 1000)
        : 86400 * 7;

      this.cookieService.set(this.TOKEN_COOKIE_KEY, token, {
        expires: tokenExpires,
        path: '/',
        sameSite: 'Lax'
      });

      if (refreshToken) {
        this.cookieService.set(this.REFRESH_COOKIE_KEY, refreshToken, {
          expires: refreshExpires,
          path: '/',
          sameSite: 'Lax'
        });
      } else {
        this.cookieService.delete(this.REFRESH_COOKIE_KEY, '/');
      }

      this.cookieService.set(this.REMEMBER_COOKIE_KEY, 'true', {
        expires: refreshExpires,
        path: '/',
        sameSite: 'Lax'
      });

      this.removeTabSessionMarker();
    } else {
      // Cookie de sesión (sin expires) para borrar al cerrar la pestaña o salir
      this.cookieService.set(this.TOKEN_COOKIE_KEY, token, {
        path: '/',
        sameSite: 'Lax'
      });

      if (refreshToken) {
        this.cookieService.set(this.REFRESH_COOKIE_KEY, refreshToken, {
          path: '/',
          sameSite: 'Lax'
        });
      } else {
        this.cookieService.delete(this.REFRESH_COOKIE_KEY, '/');
      }

      this.cookieService.delete(this.REMEMBER_COOKIE_KEY, '/');

      this.setTabSessionMarker();
    }

    this._token.set(token);
    this._refreshToken.set(refreshToken || null);
    this._rememberMe.set(shouldRemember);
  }

  /**
   * Valida en tiempo real si existe una sesión vigente (token presente, no expirado y política de pestaña válida).
   */
  hasValidSession(): boolean {
    const token = this.getToken();
    if (!token) {
      return false;
    }

    if (!this.isRememberMeEnabled() && !this.hasTabSessionMarker()) {
      this.clearSession();
      return false;
    }

    const payload = this.decodeJwtPayload(token);
    if (this.isPayloadExpired(payload)) {
      this.cookieService.delete(this.TOKEN_COOKIE_KEY, '/');
      this._token.set(null);
      return false;
    }

    return true;
  }

  /**
   * Retorna el token JWT en memoria o cookie.
   */
  getToken(): string | null {
    return this._token() ?? this.cookieService.get(this.TOKEN_COOKIE_KEY);
  }

  /**
   * Retorna el refresh token desde memoria o cookie.
   */
  getRefreshToken(): string | null {
    return this._refreshToken() ?? this.cookieService.get(this.REFRESH_COOKIE_KEY);
  }

  /**
   * Indica si la sesión actual mantiene activa la preferencia de recordar cuenta.
   */
  isRememberMeEnabled(): boolean {
    return this._rememberMe() || this.cookieService.get(this.REMEMBER_COOKIE_KEY) === 'true';
  }

  /**
   * Verifica si el usuario posee un permiso específico.
   */
  hasPermission(permission: string): boolean {
    const perms = this.permissions();
    return perms.includes(permission) || perms.includes('system.all');
  }

  /**
   * Verifica si el usuario posee al menos uno de los permisos requeridos.
   */
  hasAnyPermission(requiredPermissions: string[]): boolean {
    const perms = this.permissions();
    if (perms.includes('system.all')) return true;
    return requiredPermissions.some((perm) => perms.includes(perm));
  }

  /**
   * Elimina las cookies de sesión y limpia el estado.
   */
  clearSession(): void {
    this.cookieService.delete(this.TOKEN_COOKIE_KEY, '/');
    this.cookieService.delete(this.REFRESH_COOKIE_KEY, '/');
    this.cookieService.delete(this.REMEMBER_COOKIE_KEY, '/');
    this.removeTabSessionMarker();
    this._token.set(null);
    this._refreshToken.set(null);
    this._rememberMe.set(false);
  }

  /**
   * Decodifica de manera segura el payload de un token JWT.
   */
  decodeJwtPayload(token: string): AuthTokenPayload | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return null;
      }

      let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      while (base64.length % 4 !== 0) {
        base64 += '=';
      }

      const decodedStr = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );

      return JSON.parse(decodedStr) as AuthTokenPayload;
    } catch {
      return null;
    }
  }

  private restoreSessionFromCookies(): void {
    const cookieToken = this.cookieService.get(this.TOKEN_COOKIE_KEY);
    const cookieRefresh = this.cookieService.get(this.REFRESH_COOKIE_KEY);
    const rememberMe = this.cookieService.get(this.REMEMBER_COOKIE_KEY) === 'true';

    if (!cookieToken && !cookieRefresh) {
      return;
    }

    // Si no eligió recordar cuenta y se cerró la pestaña/sesión, limpia las cookies residuales
    if (!rememberMe && !this.hasTabSessionMarker()) {
      this.clearSession();
      return;
    }

    this._rememberMe.set(rememberMe);

    if (cookieToken && !this.isPayloadExpired(this.decodeJwtPayload(cookieToken))) {
      this._token.set(cookieToken);
    } else if (cookieToken) {
      this.cookieService.delete(this.TOKEN_COOKIE_KEY, '/');
    }

    if (cookieRefresh) {
      const refreshPayload = this.decodeJwtPayload(cookieRefresh);
      if (refreshPayload && this.isPayloadExpired(refreshPayload)) {
        this.cookieService.delete(this.REFRESH_COOKIE_KEY, '/');
      } else {
        this._refreshToken.set(cookieRefresh);
      }
    }
  }

  private isPayloadExpired(payload: AuthTokenPayload | null): boolean {
    if (!payload || !payload.exp) {
      return true;
    }
    const nowInSeconds = Math.floor(Date.now() / 1000);
    return payload.exp <= nowInSeconds;
  }

  private setTabSessionMarker(): void {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(this.TAB_SESSION_STORAGE_KEY, '1');
      }
    } catch {
      // Ignorar en entornos restringidos
    }
  }

  private removeTabSessionMarker(): void {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(this.TAB_SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignorar en entornos restringidos
    }
  }

  private hasTabSessionMarker(): boolean {
    try {
      return (
        typeof sessionStorage !== 'undefined' &&
        sessionStorage.getItem(this.TAB_SESSION_STORAGE_KEY) === '1'
      );
    } catch {
      return false;
    }
  }
}
