import { Injectable, signal } from '@angular/core';

export type ConfirmVariant = 'warning' | 'danger' | 'info';

export interface ConfirmDialogOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmVariant;
}

interface ConfirmRequest extends ConfirmDialogOptions {
  resolve: (confirmed: boolean) => void;
}

/**
 * Servicio global de confirmación. Permite mostrar un diálogo modal de
 * confirmación desde cualquier componente y esperar la decisión del usuario
 * como una Promise<boolean>.
 *
 * Uso:
 *   const confirmed = await this.confirmService.confirm({
 *     title: 'Eliminar empleado',
 *     message: '¿Está seguro de eliminar este empleado?',
 *     variant: 'danger',
 *     confirmText: 'Eliminar'
 *   });
 *   if (confirmed) { ... }
 */
@Injectable({
  providedIn: 'root'
})
export class ConfirmService {
  private readonly _request = signal<ConfirmRequest | null>(null);
  readonly request = this._request.asReadonly();

  readonly isOpen = () => this._request() !== null;

  confirm(options: ConfirmDialogOptions): Promise<boolean> {
    // Si ya hay un diálogo abierto, lo rechaza antes de abrir el nuevo
    this._request()?.resolve(false);

    return new Promise<boolean>((resolve) => {
      this._request.set({ ...options, resolve });
    });
  }

  /** Llamado por el componente de diálogo al confirmar o cancelar. */
  settle(confirmed: boolean): void {
    const request = this._request();
    if (!request) return;
    this._request.set(null);
    request.resolve(confirmed);
  }
}
