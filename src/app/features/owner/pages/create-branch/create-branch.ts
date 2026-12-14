import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { APP_MESSAGES } from '../../../../core/constants/app-messages.constants';
import {
  RestModelFieldErrorDetailDTO
} from '../../../../core/models/auth.model';
import {
  RestModelBranchRequestDTO,
  RestModelBranchResponseDTO
} from '../../../../core/models/branch.model';
import { BranchService } from '../../../../core/services/branch.service';
import { StoreService } from '../../../../core/services/store.service';
import { MessageService } from '../../../../core/services/message.service';
import {
  extractApiErrorMessage,
  extractErrorPayload
} from '../../../../core/utils/api-error.util';

@Component({
  selector: 'app-create-branch',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './create-branch.html',
  styleUrl: './create-branch.scss'
})
export class CreateBranch {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly branchService = inject(BranchService);
  private readonly storeService = inject(StoreService);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);

  readonly phoneCountryCodeOptions = ['+57', '+52', '+1'];
  readonly emailDomainOptions = ['@gmail.com', '@hotmail.com', '@yahoo.com', '@outlook.com'];

  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly fieldErrorDetails = signal<RestModelFieldErrorDetailDTO[]>([]);

  readonly currentStore = this.storeService.currentStore;

  readonly createBranchForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(255)]],
    address: ['', [Validators.maxLength(255)]],
    phoneCountryCode: ['+57', [Validators.required]],
    phoneNumber: ['', [Validators.maxLength(20)]],
    email: ['', [Validators.email, Validators.maxLength(255)]]
  });

  get controls() {
    return this.createBranchForm.controls;
  }

  isFieldInvalid(fieldName: keyof typeof this.createBranchForm.controls): boolean {
    const control = this.createBranchForm.controls[fieldName];
    return !!(control && control.invalid && (control.touched || control.dirty));
  }

  onSubmit(): void {
    this.errorMessage.set(null);
    this.fieldErrorDetails.set([]);

    if (this.createBranchForm.invalid) {
      this.createBranchForm.markAllAsTouched();
      return;
    }

    const store = this.currentStore();
    if (!store || !store.id) {
      this.errorMessage.set('No hay una tienda seleccionada');
      this.messageService.error(this.errorMessage() || 'Error al crear la sucursal');
      return;
    }

    this.isLoading.set(true);
    const raw = this.createBranchForm.getRawValue();

    const payload: RestModelBranchRequestDTO = {
      storeId: store.id,
      name: raw.name.trim()
    };

    let phoneNumberWithCode = raw.phoneNumber?.trim() || '';
    if (raw.phoneNumber?.trim() && raw.phoneCountryCode) {
      phoneNumberWithCode = `(${raw.phoneCountryCode}) ${raw.phoneNumber.trim()}`;
    }

    if (raw.address?.trim()) {
      payload.address = raw.address.trim();
    }

    if (phoneNumberWithCode) {
      payload.phoneNumber = phoneNumberWithCode;
    }

    if (raw.email?.trim()) {
      payload.email = raw.email.trim();
    }

    this.branchService.createBranch(payload).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.messageService.success('Sucursal creada exitosamente');
        this.router.navigate(['/owner/dashboard']);
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        const errorPayload = extractErrorPayload(err);
        if (Array.isArray(errorPayload?.details)) {
          this.fieldErrorDetails.set(errorPayload.details);
        }

        const message = extractApiErrorMessage(err, 'Error al crear la sucursal');
        this.errorMessage.set(message);
        this.messageService.error(message);
      }
    });
  }
}
