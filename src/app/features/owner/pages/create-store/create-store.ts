import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { APP_MESSAGES } from '../../../../core/constants/app-messages.constants';
import {
  RestModelFieldErrorDetailDTO
} from '../../../../core/models/auth.model';
import {
  CurrencyCodeEnum,
  RestModelStoreRequestDTO
} from '../../../../core/models/store.model';
import {
  TaxTypeEnum
} from '../../../../core/models/company-store.model';
import { StoreService } from '../../../../core/services/store.service';
import { MessageService } from '../../../../core/services/message.service';
import { TokenService } from '../../../../core/services/token.service';
import {
  extractApiErrorMessage,
  extractErrorPayload
} from '../../../../core/utils/api-error.util';

@Component({
  selector: 'app-create-store',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './create-store.html',
  styleUrl: './create-store.scss'
})
export class CreateStore {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly storeService = inject(StoreService);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);
  private readonly tokenService = inject(TokenService);

  readonly taxTypeOptions = Object.values(TaxTypeEnum);
  readonly currencyCodeOptions = Object.values(CurrencyCodeEnum);

  readonly countryOptions = ['Colombia', 'México'];
  readonly stateOptions = ['Antioquia', 'Cundinamarca'];
  readonly cityOptions = ['Medellín', 'Bogotá'];
  readonly phoneCountryCodeOptions = ['+57', '+52', '+1'];
  readonly emailDomainOptions = ['@gmail.com', '@hotmail.com', '@yahoo.com', '@outlook.com'];

  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly fieldErrorDetails = signal<RestModelFieldErrorDetailDTO[]>([]);

  readonly createStoreForm = this.fb.group({
    taxType: [TaxTypeEnum.NIT, [Validators.required]],
    taxId: ['', [Validators.required, Validators.maxLength(100)]],
    taxIdDv: ['', [Validators.maxLength(1)]],
    legalName: ['', [Validators.maxLength(255)]],
    name: ['', [Validators.required, Validators.minLength(1), Validators.maxLength(255)]],
    description: [''],
    slogan: ['', [Validators.maxLength(255)]],
    logoUrl: [''],
    address: ['', [Validators.maxLength(255)]],
    country: ['', [Validators.maxLength(100)]],
    stateProvince: ['', [Validators.maxLength(100)]],
    city: ['', [Validators.maxLength(100)]],
    phoneCountryCode: ['+57', [Validators.required]],
    phoneNumber: ['', [Validators.maxLength(20)]],
    contactEmail: ['', [Validators.email, Validators.maxLength(255)]],
    currencyCode: [CurrencyCodeEnum.COP, [Validators.required]]
  });

  get controls() {
    return this.createStoreForm.controls;
  }

  isFieldInvalid(fieldName: keyof typeof this.createStoreForm.controls): boolean {
    const control = this.createStoreForm.controls[fieldName];
    return !!(control && control.invalid && (control.touched || control.dirty));
  }

  onSubmit(): void {
    this.errorMessage.set(null);
    this.fieldErrorDetails.set([]);

    if (this.createStoreForm.invalid) {
      this.createStoreForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    const raw = this.createStoreForm.getRawValue();
    const ownerId = this.tokenService.userId();

    if (!ownerId) {
      this.isLoading.set(false);
      this.errorMessage.set('No se pudo obtener el ID del propietario');
      this.messageService.error(this.errorMessage() || 'Error al crear la tienda');
      return;
    }

    let taxIdWithDv = raw.taxId.trim();
    if (raw.taxIdDv?.trim()) {
      taxIdWithDv = `${raw.taxId.trim()}-${raw.taxIdDv.trim()}`;
    }

    let phoneNumberWithCode = raw.phoneNumber?.trim() || '';
    if (raw.phoneNumber?.trim() && raw.phoneCountryCode) {
      phoneNumberWithCode = `(${raw.phoneCountryCode}) ${raw.phoneNumber.trim()}`;
    }

    const payload: RestModelStoreRequestDTO = {
      ownerId,
      taxType: raw.taxType,
      taxId: taxIdWithDv,
      name: raw.name.trim(),
      currencyCode: raw.currencyCode
    };

    if (raw.legalName?.trim()) {
      payload.legalName = raw.legalName.trim();
    }

    if (raw.description?.trim()) {
      payload.description = raw.description.trim();
    }

    if (raw.slogan?.trim()) {
      payload.slogan = raw.slogan.trim();
    }

    if (raw.logoUrl?.trim()) {
      payload.logoUrl = raw.logoUrl.trim();
    }

    if (raw.address?.trim()) {
      payload.address = raw.address.trim();
    }

    if (raw.country?.trim()) {
      payload.country = raw.country.trim();
    }

    if (raw.stateProvince?.trim()) {
      payload.stateProvince = raw.stateProvince.trim();
    }

    if (raw.city?.trim()) {
      payload.city = raw.city.trim();
    }

    if (phoneNumberWithCode) {
      payload.phoneNumber = phoneNumberWithCode;
    }

    if (raw.contactEmail?.trim()) {
      payload.contactEmail = raw.contactEmail.trim();
    }

    this.storeService.createStore(payload).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.messageService.success('Tienda creada exitosamente');
        this.router.navigate(['/owner/dashboard']);
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        const errorPayload = extractErrorPayload(err);
        if (Array.isArray(errorPayload?.details)) {
          this.fieldErrorDetails.set(errorPayload.details);
        }

        const message = extractApiErrorMessage(err, 'Error al crear la tienda');
        this.errorMessage.set(message);
        this.messageService.error(message);
      }
    });
  }
}
