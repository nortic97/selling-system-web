import { Component, computed, inject, input, output } from '@angular/core';
import { Router } from '@angular/router';
import { APP_MESSAGES } from '../../../../core/constants/app-messages.constants';
import { AuthService } from '../../../../core/services/auth.service';
import { StoreService } from '../../../../core/services/store.service';
import { TokenService } from '../../../../core/services/token.service';
import { MessageService } from '../../../../core/services/message.service';
import { BranchService } from '../../../../core/services/branch.service';
import { TitleCasePipe } from '@angular/common';

@Component({
  selector: 'app-navbar',
  imports: [TitleCasePipe],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class Navbar {
  readonly title = input<string>('Selling System POS');
  readonly subtitle = input<string>('');
  readonly variant = input<'owner' | 'employee'>('owner');

  readonly toggleSidebar = output<void>();

  readonly authService = inject(AuthService);
  readonly storeService = inject(StoreService);
  readonly tokenService = inject(TokenService);
  readonly branchService = inject(BranchService);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);

  // Datos reactivos de la tienda y usuario
  readonly currentStore = computed(() => {
    return this.storeService.currentStore() ?? this.authService.selectedCompany();
  });

  readonly currentUser = computed(() => {
    return this.authService.currentUser();
  });

  readonly isUserLoading = computed(() => {
    return this.authService.isUserLoading();
  });

  readonly currentBranch = computed(() => {
    return this.branchService.currentBranch();
  });

  readonly userDisplayName = computed(() => {
    const user = this.currentUser();

    if (user?.firstName && user?.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    if (user?.name) return user.name;
    if (user?.username) return user.username;
    return this.variant() === 'owner' ? 'Propietario' : 'Colaborador';
  });

  readonly userRoleLabel = computed(() => {
    return this.variant() === 'owner' ? 'Propietario / Admin' : 'Cajero / Terminal';
  });

  readonly storeTaxIdentifier = computed(() => {
    const store = this.currentStore();
    if (!store) return '';
    if ('taxId' in store && store.taxId) return store.taxId;
    if ('nit' in store && store.nit) return store.nit;
    return '';
  });

  onToggle(): void {
    this.toggleSidebar.emit();
  }

  onLogout(): void {
    const isEmployee = this.variant() === 'employee';
    this.authService.logout();
    this.messageService.info(APP_MESSAGES.auth.LOGOUT_SUCCESS);
    if (isEmployee) {
      this.router.navigate(['/employee/login']);
    } else {
      this.router.navigate(['/owner/login']);
    }
  }

  onChangeStore(): void {
    this.storeService.openStoreModal();
  }

  onChangeBranch(): void {
    // Si hay tienda seleccionada, abrir directamente el selector de sucursales
    if (this.storeService.currentStore()) {
      this.storeService.openBranchModal();
    } else {
      // Si no hay tienda seleccionada, abrir el selector de tienda
      this.storeService.openStoreModal();
    }
  }
}
