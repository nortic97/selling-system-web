import { Injectable, inject, signal } from '@angular/core';
import { CookieService } from './cookie.service';
import { TokenService } from './token.service';
import { MenuGroup } from '../models/menu-item.model';

@Injectable({
  providedIn: 'root'
})
export class MenuService {
  private readonly cookieService = inject(CookieService);
  private readonly tokenService = inject(TokenService);

  private readonly MENU_COOKIE_KEY = 'ss_app_menu';

  // Menú reactivo para la interfaz (sin datos de prueba; se carga dinámicamente)
  private readonly _ownerMenu = signal<MenuGroup[]>([]);
  readonly ownerMenu = this._ownerMenu.asReadonly();

  private readonly _employeeMenu = signal<MenuGroup[]>([]);
  readonly employeeMenu = this._employeeMenu.asReadonly();

  constructor() {
    this.restoreMenuFromCookie();
  }

  /**
   * Persiste el menú en cookie sincronizado con la expiración del token.
   */
  persistMenuInCookie(menuData: { owner?: MenuGroup[]; employee?: MenuGroup[] }): void {
    const payload = this.tokenService.payload();
    const expSeconds = payload?.exp ? new Date(payload.exp * 1000) : 86400;

    try {
      this.cookieService.set(this.MENU_COOKIE_KEY, JSON.stringify(menuData), {
        expires: expSeconds,
        path: '/',
        sameSite: 'Lax'
      });
    } catch {
      // Ignora en caso de exceder longitud o restricciones
    }

    if (menuData.owner) this._ownerMenu.set(menuData.owner);
    if (menuData.employee) this._employeeMenu.set(menuData.employee);
  }

  /**
   * Revoca y limpia los permisos y el menú almacenado al cerrar sesión o acceso no autorizado.
   */
  revokeMenu(): void {
    this.cookieService.delete(this.MENU_COOKIE_KEY, '/');
    this._ownerMenu.set([]);
    this._employeeMenu.set([]);
  }

  /**
   * Restaura el menú desde la cookie si existe.
   */
  private restoreMenuFromCookie(): void {
    const raw = this.cookieService.get(this.MENU_COOKIE_KEY);
    if (!raw) return;

    try {
      const parsed = JSON.parse(raw) as { owner?: MenuGroup[]; employee?: MenuGroup[] };
      if (Array.isArray(parsed.owner)) this._ownerMenu.set(parsed.owner);
      if (Array.isArray(parsed.employee)) this._employeeMenu.set(parsed.employee);
    } catch {
      this.cookieService.delete(this.MENU_COOKIE_KEY, '/');
    }
  }
}
