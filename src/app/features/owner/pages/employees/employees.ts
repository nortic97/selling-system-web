import { Component, computed, effect, inject, signal } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { B2bShell } from '../../../../shared/components/layout/b2b-shell/b2b-shell';
import { StoreSelectionModal } from '../../components/store-selection-modal/store-selection-modal';
import { EmployeeDetailModal } from '../../components/employee-detail-modal/employee-detail-modal';
import { APP_MESSAGES } from '../../../../core/constants/app-messages.constants';
import { StoreService } from '../../../../core/services/store.service';
import { EmployeeService } from '../../../../core/services/employee.service';
import { ConfirmService } from '../../../../core/services/confirm.service';
import { LoaderService } from '../../../../core/services/loader.service';
import { MessageService } from '../../../../core/services/message.service';
import { StoreSummary } from '../../../../core/models/store-page.model';
import {
  RestModelEmployeeResponseDTO,
  RestModelPaginatedEmployeeResponseDTO
} from '../../../../core/models/employee.model';
import { extractApiErrorMessage } from '../../../../core/utils/api-error.util';
import { titleCase } from '../../../../core/utils/text.util';

@Component({
  selector: 'app-owner-employees',
  imports: [B2bShell, StoreSelectionModal, EmployeeDetailModal, RouterLink, TitleCasePipe],
  templateUrl: './employees.html',
  styleUrl: './employees.scss'
})
export class Employees {
  readonly storeService = inject(StoreService);
  private readonly employeeService = inject(EmployeeService);
  private readonly confirmService = inject(ConfirmService);
  private readonly loaderService = inject(LoaderService);
  private readonly messageService = inject(MessageService);

  readonly messages = APP_MESSAGES;

  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly employeePage = signal<RestModelPaginatedEmployeeResponseDTO | null>(null);
  readonly page = signal(1);
  readonly size = signal(10);
  readonly searchQuery = signal('');
  readonly selectedEmployee = signal<RestModelEmployeeResponseDTO | null>(null);

  readonly currentStore = computed(() => this.storeService.currentStore());
  readonly hasSelectedStore = computed(() => this.storeService.hasStore());

  readonly filteredEmployees = computed<RestModelEmployeeResponseDTO[]>(() => {
    const data = this.employeePage();
    if (!data?.content) return [];
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return data.content;

    return data.content.filter((emp) => {
      const fullName = `${emp.firstName ?? ''} ${emp.lastName ?? ''}`.toLowerCase();
      return (
        fullName.includes(query) ||
        (emp.username ?? '').toLowerCase().includes(query) ||
        (emp.email ?? '').toLowerCase().includes(query) ||
        (emp.documentNumber ?? '').toLowerCase().includes(query)
      );
    });
  });

  constructor() {
    // Recarga la lista cuando cambia la tienda seleccionada
    effect(() => {
      const store = this.storeService.currentStore();
      if (store?.id) {
        this.page.set(1);
        this.loadEmployees();
      } else {
        this.employeePage.set(null);
      }
    });

    if (!this.storeService.currentStore()) {
      this.storeService.openStoreModal();
    }
  }

  loadEmployees(): void {
    const store = this.storeService.currentStore();
    if (!store?.id) return;

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.loaderService.show('Consultando empleados...');

    this.employeeService
      .getAllEmployees(store.id, this.page(), this.size(), ['firstName,asc'])
      .subscribe({
        next: (response) => {
          this.employeePage.set(response);
          this.isLoading.set(false);
          this.loaderService.hide();
        },
        error: (err: unknown) => {
          this.isLoading.set(false);
          this.employeePage.set(null);
          this.loaderService.hide();
          this.errorMessage.set(
            extractApiErrorMessage(err, 'Error al cargar los empleados.')
          );
        }
      });
  }

  onSearchChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
  }

  onNextPage(): void {
    const data = this.employeePage();
    if (data && !data.last) {
      this.page.update((p) => p + 1);
      this.loadEmployees();
    }
  }

  onPrevPage(): void {
    if (this.page() > 1 && !this.isLoading()) {
      this.page.update((p) => p - 1);
      this.loadEmployees();
    }
  }

  onStoreSelected(_store: StoreSummary): void {
    this.storeService.closeStoreModal();
  }

  onCreateStore(): void {
    this.storeService.closeStoreModal();
  }

  openEmployeeModal(emp: RestModelEmployeeResponseDTO, event?: Event): void {
    event?.stopPropagation();
    this.selectedEmployee.set(emp);
  }

  closeEmployeeModal(): void {
    this.selectedEmployee.set(null);
  }

  onEmployeeChanged(): void {
    this.loadEmployees();
  }

  async onToggleStatus(emp: RestModelEmployeeResponseDTO, event: Event): Promise<void> {
    event.stopPropagation();
    const id = emp.id;
    if (!id) return;

    const willActivate = !emp.isActive;
    const confirmed = await this.confirmService.confirm({
      title: `${willActivate ? 'Activar' : 'Desactivar'} empleado`,
      message: `¿Está seguro de ${willActivate ? 'activar' : 'desactivar'} a ${this.employeeFullName(emp)}?`,
      variant: 'warning',
      confirmText: willActivate ? 'Activar' : 'Desactivar'
    });

    if (!confirmed) return;

    this.loaderService.show(`${willActivate ? 'Activando' : 'Desactivando'} empleado...`);
    this.employeeService.changeStatus(id, willActivate).subscribe({
      next: () => {
        this.loaderService.hide();
        this.messageService.success(
          `Empleado ${willActivate ? 'activado' : 'desactivado'} exitosamente`
        );
        this.loadEmployees();
      },
      error: (err: unknown) => {
        this.loaderService.hide();
        const message = extractApiErrorMessage(
          err,
          `Error al ${willActivate ? 'activar' : 'desactivar'} el empleado`
        );
        this.messageService.error(message);
      }
    });
  }

  employeeInitials(emp: RestModelEmployeeResponseDTO): string {
    const first = emp.firstName?.trim().charAt(0) ?? '';
    const last = emp.lastName?.trim().charAt(0) ?? '';
    return (first + last).toUpperCase() || 'E';
  }

  employeePhotoUrl(emp: RestModelEmployeeResponseDTO): string | null {
    const url = emp.photoUrl?.trim();
    return url ? url : null;
  }

  employeeFullName(emp: RestModelEmployeeResponseDTO): string {
    const fullName = `${emp.firstName ?? ''} ${emp.lastName ?? ''}`.trim();
    return titleCase(fullName) || 'Sin nombre';
  }

  employeeStatusLabel(emp: RestModelEmployeeResponseDTO): string {
    return emp.isActive ? 'Activo' : 'Inactivo';
  }
}
