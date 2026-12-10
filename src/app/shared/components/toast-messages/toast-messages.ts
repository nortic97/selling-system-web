import { Component, inject } from '@angular/core';
import { MessageService } from '../../../core/services/message.service';

@Component({
  selector: 'app-toast-messages',
  templateUrl: './toast-messages.html',
  styleUrl: './toast-messages.scss'
})
export class ToastMessages {
  readonly messageService = inject(MessageService);

  dismiss(id: number): void {
    this.messageService.dismiss(id);
  }
}
