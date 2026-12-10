import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { B2bShell } from '../../../../shared/components/layout/b2b-shell/b2b-shell';
import { APP_MESSAGES } from '../../../../core/constants/app-messages.constants';
import { AuthService } from '../../../../core/services/auth.service';
import { StoreService } from '../../../../core/services/store.service';
import { TokenService } from '../../../../core/services/token.service';
import { EmployeeWorkspaceService } from '../../../../core/services/employee-workspace.service';

export interface PosTransaction {
  id: string;
  invoiceNumber: string;
  timestamp: Date;
  customerName: string;
  paymentMethod: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA';
  itemsCount: number;
  total: number;
  status: 'COMPLETADA' | 'PENDIENTE' | 'ANULADA';
}

export interface EmployeeShiftStats {
  shiftTotal: number | null;
  transactionsCount: number;
  cashInDrawer: number | null;
  shiftStartTime: Date | null;
  shiftStatus: string;
}

@Component({
  selector: 'app-employee-dashboard',
  imports: [B2bShell, CurrencyPipe, DatePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class EmployeeDashboard {
  private readonly authService = inject(AuthService);
  private readonly storeService = inject(StoreService);
  readonly tokenService = inject(TokenService);
  readonly workspaceService = inject(EmployeeWorkspaceService);

  readonly messages = APP_MESSAGES;

  readonly currentStore = computed(() => {
    return this.storeService.currentStore() ?? this.authService.selectedCompany();
  });

  readonly currentUser = computed(() => {
    return this.authService.currentUser();
  });

  readonly workspaces = this.workspaceService.currentWorkspaces;
  readonly activeWorkspace = this.workspaceService.activeWorkspace;
  readonly workspaceError = signal<string | null>(null);

  // Métricas iniciales reales sin datos ficticios
  readonly shiftStats = signal<EmployeeShiftStats>({
    shiftTotal: null,
    transactionsCount: 0,
    cashInDrawer: null,
    shiftStartTime: null,
    shiftStatus: APP_MESSAGES.employeeShift.NO_ACTIVE_SHIFT
  });

  // Transacciones iniciales vacías
  readonly recentTransactions = signal<PosTransaction[]>([]);

  constructor() {
    const employeeId = this.tokenService.userId();
    if (employeeId) {
      this.workspaceService.getWorkspacesByEmployee(employeeId).subscribe({
        error: () => {
          this.workspaceError.set(this.messages.employeeWorkspace.NO_RECORDS);
        }
      });
    }
  }
}
