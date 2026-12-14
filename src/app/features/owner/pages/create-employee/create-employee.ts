import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  RestModelFieldErrorDetailDTO
} from '../../../../core/models/auth.model';
import {
  DocumentTypeEnum,
  RestModelCreateEmployeeRequestDTO
} from '../../../../core/models/employee.model';
import { EmployeeService } from '../../../../core/services/employee.service';
import { StoreService } from '../../../../core/services/store.service';
import { MessageService } from '../../../../core/services/message.service';
import {
  extractApiErrorMessage,
  extractErrorPayload
} from '../../../../core/utils/api-error.util';

@Component({
  selector: 'app-create-employee',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './create-employee.html',
  styleUrl: './create-employee.scss'
})
export class CreateEmployee {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly employeeService = inject(EmployeeService);
  private readonly storeService = inject(StoreService);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);

  readonly documentTypeOptions = Object.values(DocumentTypeEnum);
  readonly phoneCountryCodeOptions = ['+57', '+52', '+1'];
  readonly emailDomainOptions = ['@gmail.com', '@hotmail.com', '@yahoo.com', '@outlook.com'];

  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly fieldErrorDetails = signal<RestModelFieldErrorDetailDTO[]>([]);
  readonly selectedPhoto = signal<File | null>(null);

  readonly currentStore = this.storeService.currentStore;

  readonly createEmployeeForm = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    documentType: [DocumentTypeEnum.CC, [Validators.required]],
    documentNumber: ['', [Validators.required, Validators.maxLength(100)]],
    username: ['', [Validators.required, Validators.maxLength(100)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(255)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    phoneCountryCode: ['+57', [Validators.required]],
    phone: ['', [Validators.required, Validators.maxLength(20)]],
    address: ['', [Validators.maxLength(255)]],
    dateOfBirth: [''],
    photoFile: this.fb.control<File | null>(null)
  });

  get controls() {
    return this.createEmployeeForm.controls;
  }

  isFieldInvalid(fieldName: keyof typeof this.createEmployeeForm.controls): boolean {
    const control = this.createEmployeeForm.controls[fieldName];
    return !!(control && control.invalid && (control.touched || control.dirty));
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedPhoto.set(input.files?.[0] ?? null);
  }

  onSubmit(): void {
    this.errorMessage.set(null);
    this.fieldErrorDetails.set([]);

    if (this.createEmployeeForm.invalid) {
      this.createEmployeeForm.markAllAsTouched();
      return;
    }

    const store = this.currentStore();
    if (!store || !store.id) {
      this.errorMessage.set('No hay una tienda seleccionada');
      this.messageService.error(this.errorMessage() || 'Error al crear el empleado');
      return;
    }

    this.isLoading.set(true);
    const raw = this.createEmployeeForm.getRawValue();

    let phoneWithCode = raw.phone.trim();
    if (raw.phoneCountryCode) {
      phoneWithCode = `(${raw.phoneCountryCode}) ${raw.phone.trim()}`;
    }

    const payload: RestModelCreateEmployeeRequestDTO = {
      storeId: store.id,
      firstName: raw.firstName.trim().toLowerCase(),
      lastName: raw.lastName.trim().toLowerCase(),
      documentType: raw.documentType,
      documentNumber: raw.documentNumber.trim(),
      username: raw.username.trim().toLowerCase(),
      password: raw.password,
      email: raw.email.trim(),
      phone: phoneWithCode,
      photoUrl: ''
    };

    if (raw.address?.trim()) {
      payload.address = raw.address.trim();
    }

    if (raw.dateOfBirth) {
      payload.dateOfBirth = raw.dateOfBirth;
    }

    this.employeeService.createEmployee(payload).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.messageService.success('Empleado creado exitosamente');
        this.router.navigate(['/owner/dashboard']);
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        const errorPayload = extractErrorPayload(err);
        if (Array.isArray(errorPayload?.details)) {
          this.fieldErrorDetails.set(errorPayload.details);
        }

        const message = extractApiErrorMessage(err, 'Error al crear el empleado');
        this.errorMessage.set(message);
        this.messageService.error(message);
      }
    });
  }
}
