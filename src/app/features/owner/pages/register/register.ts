import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { APP_MESSAGES } from '../../../../core/constants/app-messages.constants';
import {
  DocumentType,
  DocumentTypeEnum,
  RestModelFieldErrorDetailDTO,
  RestModelRegisterUserRequestDTO
} from '../../../../core/models/auth.model';
import { AuthService } from '../../../../core/services/auth.service';
import { MessageService } from '../../../../core/services/message.service';
import {
  extractApiErrorMessage,
  extractErrorPayload
} from '../../../../core/utils/api-error.util';

function passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value as string | undefined;
  const confirmPassword = group.get('confirmPassword')?.value as string | undefined;

  if (!password || !confirmPassword) {
    return null;
  }

  return password === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.scss'
})
export class Register {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);

  readonly documentTypeOptions = Object.values(DocumentTypeEnum);
  readonly maxBirthDate = new Date().toISOString().split('T')[0];

  readonly isLoading = signal(false);
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly fieldErrorDetails = signal<RestModelFieldErrorDetailDTO[]>([]);

  readonly registerForm = this.fb.group(
    {
      firstName: ['', [Validators.required, Validators.maxLength(100)]],
      lastName: ['', [Validators.required, Validators.maxLength(100)]],
      documentType: [DocumentTypeEnum.CC as DocumentType, [Validators.required]],
      documentNumber: ['', [Validators.required, Validators.maxLength(100)]],
      username: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
      phone: ['', [Validators.required, Validators.maxLength(20)]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(255)]],
      confirmPassword: ['', [Validators.required]],
      address: ['', [Validators.maxLength(255)]],
      dateOfBirth: [''],
      photoUrl: ['']
    },
    { validators: passwordsMatchValidator }
  );

  get controls() {
    return this.registerForm.controls;
  }

  isFieldInvalid(fieldName: keyof typeof this.registerForm.controls): boolean {
    const control = this.registerForm.controls[fieldName];
    if (fieldName === 'confirmPassword' && this.registerForm.hasError('passwordMismatch')) {
      return !!(control.touched || control.dirty);
    }
    return !!(control && control.invalid && (control.touched || control.dirty));
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword.update((visible) => !visible);
  }

  onSubmit(): void {
    this.errorMessage.set(null);
    this.fieldErrorDetails.set([]);

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    const raw = this.registerForm.getRawValue();

    const payload: RestModelRegisterUserRequestDTO = {
      firstName: raw.firstName.trim(),
      lastName: raw.lastName.trim(),
      documentType: raw.documentType,
      documentNumber: raw.documentNumber.trim(),
      username: raw.username.trim(),
      password: raw.password,
      email: raw.email.trim(),
      phone: raw.phone.trim(),
      photoUrl: raw.photoUrl.trim()
    };

    const trimmedAddress = raw.address.trim();
    if (trimmedAddress) {
      payload.address = trimmedAddress;
    }

    const trimmedBirthDate = raw.dateOfBirth.trim();
    if (trimmedBirthDate) {
      payload.dateOfBirth = trimmedBirthDate;
    }

    this.authService.registerUser(payload).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.messageService.success(APP_MESSAGES.auth.REGISTER_SUCCESS);
        this.router.navigate(['/owner/login']);
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        const errorPayload = extractErrorPayload(err);
        if (Array.isArray(errorPayload?.details)) {
          this.fieldErrorDetails.set(errorPayload.details);
        }

        const message = extractApiErrorMessage(err, APP_MESSAGES.auth.REGISTER_ERROR);
        this.errorMessage.set(message);
        this.messageService.error(message);
      }
    });
  }
}
