import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { APP_MESSAGES } from '../../../../core/constants/app-messages.constants';
import { AuthService } from '../../../../core/services/auth.service';
import { MessageService } from '../../../../core/services/message.service';
import { extractApiErrorMessage } from '../../../../core/utils/api-error.util';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login {
  private readonly fb = inject(NonNullableFormBuilder);
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);

  // Señales reactivas para estados de carga y visibilidad
  readonly isLoading = signal(false);
  readonly showPassword = signal(false);
  readonly errorMessage = signal<string | null>(null);

  // Formulario directo de Credenciales de Propietario (Email y Contraseña)
  readonly loginForm = this.fb.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    rememberMe: [false]
  });

  get emailControl() {
    return this.loginForm.controls.username;
  }

  get passwordControl() {
    return this.loginForm.controls.password;
  }

  isFieldInvalid(fieldName: 'username' | 'password'): boolean {
    const control = this.loginForm.get(fieldName);
    return !!(control && control.invalid && (control.touched || control.dirty));
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  onSubmit(): void {
    this.errorMessage.set(null);

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    const { username, password, rememberMe } = this.loginForm.getRawValue();

    this.authService.login({ username: username, password, rememberMe }).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.messageService.success(APP_MESSAGES.auth.LOGIN_SUCCESS);
        this.router.navigate(['/owner']);
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        const message = extractApiErrorMessage(err, APP_MESSAGES.auth.LOGIN_ERROR);
        this.errorMessage.set(message);
        this.messageService.error(message);
      }
    });
  }
}
