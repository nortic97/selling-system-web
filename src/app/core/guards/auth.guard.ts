import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { TokenService } from '../services/token.service';
import { MessageService } from '../services/message.service';

/**
 * Guard de autenticación para proteger rutas privadas (Dashboard, POS, configuración, etc.).
 * Redirige al login correspondiente cuando no existe una sesión válida.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const tokenService = inject(TokenService);
  const router = inject(Router);
  const messageService = inject(MessageService);

  const hasSession = tokenService.hasValidSession();

  if (hasSession) {
    return true;
  }

  messageService.warning('Debe iniciar sesión para acceder a esta sección.');

  if (state.url.includes('/employee')) {
    return router.createUrlTree(['/employee/login']);
  }

  return router.createUrlTree(['/owner/login']);
};
