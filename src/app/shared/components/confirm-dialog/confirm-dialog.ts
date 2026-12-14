import { Component, inject } from '@angular/core';
import { ConfirmService, ConfirmVariant } from '../../../core/services/confirm.service';

@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
  host: {
    '(document:keydown.escape)': 'onEscape()'
  }
})
export class ConfirmDialog {
  readonly confirmService = inject(ConfirmService);

  iconClass(variant: ConfirmVariant | undefined): string {
    switch (variant) {
      case 'danger':
        return 'bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400';
      case 'info':
        return 'bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400';
      case 'warning':
      default:
        return 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400';
    }
  }

  confirmButtonClass(variant: ConfirmVariant | undefined): string {
    switch (variant) {
      case 'danger':
        return 'bg-red-600 hover:bg-red-700 focus:ring-red-500';
      case 'info':
        return 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500';
      case 'warning':
      default:
        return 'bg-amber-600 hover:bg-amber-700 focus:ring-amber-500';
    }
  }

  onConfirm(): void {
    this.confirmService.settle(true);
  }

  onCancel(): void {
    this.confirmService.settle(false);
  }

  onBackdropClick(): void {
    this.onCancel();
  }

  onEscape(): void {
    if (this.confirmService.isOpen()) {
      this.onCancel();
    }
  }
}
