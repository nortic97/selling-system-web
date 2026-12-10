import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { TokenService } from '../services/token.service';
import { MessageService } from '../services/message.service';

/**
 * Guard para validar autenticación y permisos específicos requeridos en route.data.
 */
export const roleGuard: CanActivateFn = (route, state) => {
  const tokenService = inject(TokenService);
  const router = inject(Router);
  const messageService = inject(MessageService);

  if (!tokenService.hasValidSession()) {
    messageService.warning('Debe iniciar sesión para acceder a esta sección.');
    return router.createUrlTree([
      state.url.includes('/employee') ? '/employee/login' : '/owner/login'
    ]);
  }

  const requiredPermission = route.data?.['permission'] as string | undefined;
  if (!requiredPermission || tokenService.hasPermission(requiredPermission)) {
    return true;
  }

  messageService.error('No tiene permisos suficientes para acceder a esta sección.');
  return router.createUrlTree(['/']);
};
