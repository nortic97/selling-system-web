import { Component, effect, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TitleCasePipe } from '@angular/common';
import {
  DocumentTypeEnum,
  RestModelEmployeeResponseDTO,
  RestModelUpdateEmployeeRequestDTO
} from '../../../../core/models/employee.model';
import { EmployeeService } from '../../../../core/services/employee.service';
import { ConfirmService } from '../../../../core/services/confirm.service';
import { LoaderService } from '../../../../core/services/loader.service';
import { MessageService } from '../../../../core/services/message.service';
import {
  extractApiErrorMessage,
  extractErrorPayload
} from '../../../../core/utils/api-error.util';
import { titleCase } from '../../../../core/utils/text.util';
import { RestModelFieldErrorDetailDTO } from '../../../../core/models/auth.model';

export type SensitiveField = 'username' | 'email' | 'phone';

@Component({
  selector: 'app-employee-detail-modal',
  imports: [ReactiveFormsModule, TitleCasePipe],
  templateUrl: './employee-detail-modal.html',
  styleUrl: './employee-detail-modal.scss',
  host: {
    '(document:keydown.escape)': 'onEscapePress()'
  }
})
export class EmployeeDetailModal {
  readonly employee = input.required<RestModelEmployeeResponseDTO>();

  readonly close = output<void>();
  readonly changed = output<void>();
  readonly deleted = output<void>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly employeeService = inject(EmployeeService);
  private readonly confirmService = inject(ConfirmService);
  private readonly loaderService = inject(LoaderService);
  private readonly messageService = inject(MessageService);

  readonly documentTypeOptions = Object.values(DocumentTypeEnum);

  readonly isSaving = signal(false);
  readonly isTogglingStatus = signal(false);
  readonly isDeleting = signal(false);
  readonly isSavingSensitive = signal(false);
  readonly editingSensitiveField = signal<SensitiveField | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly fieldErrorDetails = signal<RestModelFieldErrorDetailDTO[]>([]);

  readonly editForm = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    documentType: [DocumentTypeEnum.CC, [Validators.required]],
    documentNumber: ['', [Validators.required, Validators.maxLength(100)]],
    address: ['', [Validators.maxLength(255)]],
    dateOfBirth: ['']
  });

  // Campos sensibles: siempre bloqueados hasta que el usuario los desbloquee
  readonly sensitiveForm = this.fb.group({
    username: [{ value: '', disabled: true }, [Validators.required, Validators.minLength(4), Validators.maxLength(100)]],
    email: [{ value: '', disabled: true }, [Validators.required, Validators.email, Validators.maxLength(255)]],
    phone: [{ value: '', disabled: true }, [Validators.required, Validators.maxLength(20)]]
  });

  constructor() {
    // Carga los datos del empleado en el formulario al abrir el modal
    effect(() => {
      const emp = this.employee();
      this.editForm.patchValue({
        firstName: emp.firstName ?? '',
        lastName: emp.lastName ?? '',
        documentType: emp.documentType ?? DocumentTypeEnum.CC,
        documentNumber: emp.documentNumber ?? '',
        address: emp.address ?? '',
        dateOfBirth: emp.dateOfBirth ? emp.dateOfBirth.slice(0, 10) : ''
      });
      this.sensitiveForm.patchValue({
        username: emp.username ?? '',
        email: emp.email ?? '',
        phone: emp.phone ?? ''
      });
      this.errorMessage.set(null);
      this.fieldErrorDetails.set([]);
    });
  }

  get controls() {
    return this.editForm.controls;
  }

  isFieldInvalid(fieldName: keyof typeof this.editForm.controls): boolean {
    const control = this.editForm.controls[fieldName];
    return !!(control && control.invalid && (control.touched || control.dirty));
  }

  employeeInitials(): string {
    const emp = this.employee();
    const first = emp.firstName?.trim().charAt(0) ?? '';
    const last = emp.lastName?.trim().charAt(0) ?? '';
    return (first + last).toUpperCase() || 'E';
  }

  employeeFullName(): string {
    const emp = this.employee();
    const fullName = `${emp.firstName ?? ''} ${emp.lastName ?? ''}`.trim();
    return titleCase(fullName) || 'Sin nombre';
  }

  isSensitiveFieldInvalid(field: SensitiveField): boolean {
    const control = this.sensitiveForm.controls[field];
    return !!(control && control.enabled && control.invalid && (control.touched || control.dirty));
  }

  sensitiveFieldError(field: SensitiveField): string | null {
    const control = this.sensitiveForm.controls[field];
    if (!control?.enabled || !control.invalid || !(control.touched || control.dirty)) return null;

    if (field === 'username') {
      if (control.errors?.['required']) return 'El nombre de usuario es requerido.';
      if (control.errors?.['minlength']) return 'Mínimo 4 caracteres.';
      if (control.errors?.['maxlength']) return 'Máximo 100 caracteres.';
    }
    if (field === 'email') {
      if (control.errors?.['required']) return 'El correo es requerido.';
      if (control.errors?.['email']) return 'Ingrese un correo electrónico válido.';
      if (control.errors?.['maxlength']) return 'Máximo 255 caracteres.';
    }
    if (field === 'phone') {
      if (control.errors?.['required']) return 'El teléfono es requerido.';
      if (control.errors?.['maxlength']) return 'Máximo 20 caracteres.';
    }
    return null;
  }

  /**
   * Desbloquea un campo sensible. Al activarse, bloquea el resto del formulario
   * (editForm y los demás campos sensibles) hasta guardar o cancelar.
   */
  unlockSensitiveField(field: SensitiveField): void {
    if (this.isSaving() || this.isTogglingStatus() || this.isDeleting() || this.isSavingSensitive()) return;

    this.editingSensitiveField.set(field);
    this.errorMessage.set(null);
    this.fieldErrorDetails.set([]);

    // Bloquea el formulario principal y los demás campos sensibles
    this.editForm.disable();
    (Object.keys(this.sensitiveForm.controls) as SensitiveField[]).forEach((key) => {
      const control = this.sensitiveForm.controls[key];
      if (key === field) {
        control.enable();
        control.markAsPristine();
        control.markAsUntouched();
      } else {
        control.disable();
      }
    });
  }

  /** Cancela la edición del campo sensible y rehabilita el resto del formulario. */
  cancelSensitiveEdit(): void {
    const field = this.editingSensitiveField();
    if (field) {
      this.sensitiveForm.controls[field].reset(this.employee()[field] ?? '');
      this.sensitiveForm.controls[field].disable();
    }
    this.editingSensitiveField.set(null);
    this.editForm.enable();
    this.errorMessage.set(null);
    this.fieldErrorDetails.set([]);
  }

  /** Guarda el campo sensible usando su endpoint PATCH dedicado. */
  onSaveSensitiveField(): void {
    const field = this.editingSensitiveField();
    const id = this.employee().id;
    if (!field || !id || this.isSavingSensitive()) return;

    const control = this.sensitiveForm.controls[field];
    control.markAsTouched();
    if (control.invalid) return;

    this.isSavingSensitive.set(true);
    this.loaderService.show('Actualizando dato sensible...');

    const value = (control.value ?? '').trim();
    const normalized = field === 'email' ? value : value.toLowerCase();

    const request$ =
      field === 'username'
        ? this.employeeService.changeUsername(id, normalized)
        : field === 'email'
          ? this.employeeService.changeEmail(id, normalized)
          : this.employeeService.changePhone(id, normalized);

    request$.subscribe({
      next: () => {
        this.isSavingSensitive.set(false);
        this.loaderService.hide();
        this.messageService.success('Dato actualizado exitosamente');
        this.changed.emit();
        this.close.emit();
      },
      error: (err: unknown) => {
        this.isSavingSensitive.set(false);
        this.loaderService.hide();
        const errorPayload = extractErrorPayload(err);
        if (Array.isArray(errorPayload?.details)) {
          this.fieldErrorDetails.set(errorPayload.details);
        }
        const labels: Record<SensitiveField, string> = {
          username: 'nombre de usuario',
          email: 'correo electrónico',
          phone: 'teléfono'
        };
        const message = extractApiErrorMessage(err, `Error al actualizar el ${labels[field]}`);
        this.errorMessage.set(message);
        this.messageService.error(message);
      }
    });
  }

  hasPhoto(): boolean {
    return !!this.employee().photoUrl?.trim();
  }

  onBackdropClick(): void {
    if (
      !this.isSaving() &&
      !this.isTogglingStatus() &&
      !this.isDeleting() &&
      !this.isSavingSensitive() &&
      this.editingSensitiveField() === null
    ) {
      this.close.emit();
    }
  }

  onEscapePress(): void {
    this.onBackdropClick();
  }

  async onSave(): Promise<void> {
    this.errorMessage.set(null);
    this.fieldErrorDetails.set([]);

    if (this.editingSensitiveField()) return;

    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    const id = this.employee().id;
    if (!id) return;

    this.isSaving.set(true);
    this.loaderService.show('Actualizando empleado...');
    const raw = this.editForm.getRawValue();

    const payload: RestModelUpdateEmployeeRequestDTO = {
      firstName: raw.firstName.trim().toLowerCase(),
      lastName: raw.lastName.trim().toLowerCase(),
      documentType: raw.documentType,
      documentNumber: raw.documentNumber.trim()
    };

    if (raw.address?.trim()) {
      payload.address = raw.address.trim();
    }

    if (raw.dateOfBirth) {
      payload.dateOfBirth = raw.dateOfBirth;
    }

    this.employeeService.updateEmployee(id, payload).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.loaderService.hide();
        this.messageService.success('Empleado actualizado exitosamente');
        this.changed.emit();
        this.close.emit();
      },
      error: (err: unknown) => {
        this.isSaving.set(false);
        this.loaderService.hide();
        const errorPayload = extractErrorPayload(err);
        if (Array.isArray(errorPayload?.details)) {
          this.fieldErrorDetails.set(errorPayload.details);
        }
        const message = extractApiErrorMessage(err, 'Error al actualizar el empleado');
        this.errorMessage.set(message);
        this.messageService.error(message);
      }
    });
  }

  async onToggleStatus(): Promise<void> {
    const id = this.employee().id;
    if (!id || this.isTogglingStatus() || this.editingSensitiveField()) return;

    const willActivate = !this.employee().isActive;
    const action = willActivate ? 'activar' : 'desactivar';

    const confirmed = await this.confirmService.confirm({
      title: `${willActivate ? 'Activar' : 'Desactivar'} empleado`,
      message: `¿Está seguro de ${action} a ${this.employeeFullName()}?`,
      variant: 'warning',
      confirmText: willActivate ? 'Activar' : 'Desactivar'
    });

    if (!confirmed) return;

    this.isTogglingStatus.set(true);
    this.loaderService.show(`${willActivate ? 'Activando' : 'Desactivando'} empleado...`);

    this.employeeService.changeStatus(id, willActivate).subscribe({
      next: () => {
        this.isTogglingStatus.set(false);
        this.loaderService.hide();
        this.messageService.success(
          `Empleado ${willActivate ? 'activado' : 'desactivado'} exitosamente`
        );
        this.changed.emit();
        this.close.emit();
      },
      error: (err: unknown) => {
        this.isTogglingStatus.set(false);
        this.loaderService.hide();
        const message = extractApiErrorMessage(
          err,
          `Error al ${action} el empleado`
        );
        this.errorMessage.set(message);
        this.messageService.error(message);
      }
    });
  }

  async onDelete(): Promise<void> {
    const id = this.employee().id;
    if (!id || this.isDeleting() || this.editingSensitiveField()) return;

    const confirmed = await this.confirmService.confirm({
      title: 'Eliminar empleado',
      message: `¿Está seguro de eliminar a ${this.employeeFullName()}? Esta acción es lógica y el empleado dejará de estar disponible.`,
      variant: 'danger',
      confirmText: 'Eliminar'
    });

    if (!confirmed) return;

    this.isDeleting.set(true);
    this.loaderService.show('Eliminando empleado...');

    this.employeeService.deleteEmployee(id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.loaderService.hide();
        this.messageService.success('Empleado eliminado exitosamente');
        this.deleted.emit();
        this.close.emit();
      },
      error: (err: unknown) => {
        this.isDeleting.set(false);
        this.loaderService.hide();
        const message = extractApiErrorMessage(err, 'Error al eliminar el empleado');
        this.errorMessage.set(message);
        this.messageService.error(message);
      }
    });
  }
}
