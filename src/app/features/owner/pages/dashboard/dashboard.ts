import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { B2bShell } from '../../../../shared/components/layout/b2b-shell/b2b-shell';
import { APP_MESSAGES } from '../../../../core/constants/app-messages.constants';
import { AuthService } from '../../../../core/services/auth.service';
import { StoreService } from '../../../../core/services/store.service';
import { TokenService } from '../../../../core/services/token.service';
import { StoreSelectionModal } from '../../components/store-selection-modal/store-selection-modal';
import { StoreSummary } from '../../../../core/models/store-page.model';

export interface BranchPerformance {
  id: string;
  name: string;
  nit: string;
  manager: string;
  todaySales: number;
  goalTarget: number;
  activeStaff: number;
  status: 'OPERATIVA' | 'MANTENIMIENTO' | 'CERRADA';
}

export interface OwnerGlobalMetrics {
  totalRevenueToday: number | null;
  activeBranchesCount: number;
  totalBranchesCount: number;
  activeEmployees: number;
  averageTicket: number | null;
}

@Component({
  selector: 'app-owner-dashboard',
  imports: [B2bShell, CurrencyPipe, DecimalPipe, StoreSelectionModal, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class Dashboard {
  private readonly authService = inject(AuthService);
  readonly storeService = inject(StoreService);
  readonly tokenService = inject(TokenService);
  private readonly router = inject(Router);

  readonly messages = APP_MESSAGES;

  readonly currentStore = computed(() => {
    return this.storeService.currentStore() ?? this.authService.selectedCompany();
  });

  readonly hasSelectedStore = computed(() => {
    return this.storeService.hasStore();
  });

  readonly currentUser = computed(() => {
    return this.authService.currentUser();
  });

  constructor() {
    // Al arrancar, si el owner no tiene tienda seleccionada, se abre el modal automáticamente
    if (!this.storeService.currentStore()) {
      this.storeService.openStoreModal();
    }
  }

  onStoreSelected(_store: StoreSummary): void {
    this.storeService.closeStoreModal();
  }

  onCreateStore(): void {
    this.storeService.closeStoreModal();
    this.router.navigate(['/owner/create-store']);
  }

  onCreateBranch(): void {
    this.storeService.closeStoreModal();
    this.router.navigate(['/owner/create-branch']);
  }

  // KPIs iniciales sin datos ficticios
  readonly globalMetrics = signal<OwnerGlobalMetrics>({
    totalRevenueToday: null,
    activeBranchesCount: 0,
    totalBranchesCount: 0,
    activeEmployees: 0,
    averageTicket: null
  });

  // Lista de sucursales (vacía hasta consultar el backend real)
  readonly branches = signal<BranchPerformance[]>([]);
}
