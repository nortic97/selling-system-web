import { Component, computed, inject, input, output, signal } from
 '@angular/core';
import { APP_MESSAGES } from '../../../../core/constants/app-messages.constants';
import { StoreService } from '../../../../core/services/store.service';
import { BranchService } from '../../../../core/services/branch.service';
import { StorePageResponse, StoreSummary } from '../../../../core/models/company-store.model';
import {
  BranchPageResponse,
  BranchSummary,
  RestModelBranchResponseDTO,
  RestModelPaginatedBranchResponseDTO,
} from '../../../../core/models/branch.model';
import { extractApiErrorMessage } from '../../../../core/utils/api-error.util';

@Component({
  selector: 'app-store-selection-modal',
  imports: [],
  templateUrl: './store-selection-modal.html',
  styleUrl: './store-selection-modal.scss',
  host: {
    '(document:keydown.escape)': 'onEscapePress()'
  }
})
export class StoreSelectionModal {
  readonly isOpen = input<boolean>(false);
  readonly allowClose = input<boolean>(true);
  readonly openToBranchSelection = input<boolean>(false);

  readonly storeSelected = output<StoreSummary>();
  readonly closeModal = output<void>();
  readonly createStore = output<void>();
  readonly createBranch = output<void>();

  private readonly storeService = inject(StoreService);
  private readonly branchService = inject(BranchService);

  readonly messages = APP_MESSAGES;

  readonly isLoading = signal(false);
  readonly page = signal(1);
  readonly size = signal(10);
  readonly sort = signal('name,asc');
  readonly storePage = signal<StorePageResponse | null>(null);
  readonly searchQuery = signal('');
  readonly errorMessage = signal<string | null>(null);

  // Estado para selección de sucursales
  readonly selectedStoreForBranch = signal<StoreSummary | null>(null);
  readonly isLoadingBranches = signal(false);
  readonly branchPage = signal<RestModelPaginatedBranchResponseDTO | null>(null);
  readonly branchSearchQuery = signal('');
  readonly branchErrorMessage = signal<string | null>(null);
  readonly showBranchSelection = signal(false);

  // Filtro reactivo en el contenido actual
  readonly filteredStores = computed<StoreSummary[]>(() => {
    const pageData = this.storePage();
    if (!pageData || !pageData.content) return [];
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return pageData.content;

    return pageData.content.filter((store) => {
      const nameMatch = store.name ? store.name.toLowerCase().includes(query) : false;
      const nitMatch = store.taxId ? store.taxId.toLowerCase().includes(query) : false;
      const cityMatch = store.city ? store.city.toLowerCase().includes(query) : false;
      return nameMatch || nitMatch || cityMatch;
    });
  });

  readonly emptyListMessage = computed(() => {
    const hasSearch = this.searchQuery().trim().length > 0;
    const totalCount = this.storePage()?.content?.length ?? 0;
    if (totalCount === 0) {
      return this.messages.store.NOT_CREATED;
    }
    return hasSearch ? this.messages.store.NO_RESULTS : this.messages.store.NOT_CREATED;
  });

  // Filtro reactivo para branches
  readonly filteredBranches = computed<RestModelBranchResponseDTO[]>(() => {
    const pageData = this.branchPage();
    if (!pageData || !pageData.content) return [];
    const query = this.branchSearchQuery().trim().toLowerCase();
    if (!query) return pageData.content;

    return pageData.content.filter((branch) => {
      const nameMatch = branch.name ? branch.name.toLowerCase().includes(query) : false;
      const addressMatch = branch.address ? branch.address.toLowerCase().includes(query) : false;
      return nameMatch || addressMatch;
    });
  });

  readonly selectedStoreId = computed(() => {
    return this.storeService.currentStore()?.id ?? null;
  });

  constructor() {
    this.loadStores();

    // Si se debe abrir directamente en modo de selección de sucursales y hay tienda seleccionada
    if (this.openToBranchSelection()) {
      const currentStore = this.storeService.currentStore();
      if (currentStore && currentStore.id) {
        // Usar directamente el currentStore como StoreSummary
        this.selectedStoreForBranch.set(currentStore as StoreSummary);
        this.showBranchSelection.set(true);
        this.loadBranches(currentStore.id);
      }
    }
  }

  loadStores(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.storeService
      .getStoresByOwner(this.page(), this.size(), this.sort())
      .subscribe({
        next: (response) => {
          this.storePage.set(response);
          this.isLoading.set(false);
        },
        error: (err: unknown) => {
          this.isLoading.set(false);
          this.storePage.set(null);
          this.errorMessage.set(
            extractApiErrorMessage(err, this.messages.store.LOAD_ERROR)
          );
        }
      });
  }

  onSelectStore(store: StoreSummary): void {
    this.storeService.setCurrentStore(store);
    this.selectedStoreForBranch.set(store);
    this.showBranchSelection.set(true);
    if (store.id) {
      this.loadBranches(store.id);
    }
  }

  onSelectBranch(branch: RestModelBranchResponseDTO): void {
    if (branch.id && branch.name && branch.storeId) {
      const branchSummary: BranchSummary = {
        id: branch.id,
        storeId: branch.storeId,
        name: branch.name,
        address: branch.address ?? undefined,
        phoneNumber: branch.phoneNumber ?? undefined,
        email: branch.email ?? undefined,
        isActive: branch.isActive ?? true
      };
      this.branchService.setCurrentBranch(branchSummary);
    }
    this.closeModal.emit();
  }

  onBackToStores(): void {
    this.showBranchSelection.set(false);
    this.selectedStoreForBranch.set(null);
    this.branchPage.set(null);
  }

  loadBranches(storeId: string): void {
    this.isLoadingBranches.set(true);
    this.branchErrorMessage.set(null);

    this.branchService
      .getBranchesByStore(storeId, 1, 10, 'name,asc')
      .subscribe({
        next: (response) => {
          this.branchPage.set(response);
          this.isLoadingBranches.set(false);
        },
        error: (err: unknown) => {
          this.isLoadingBranches.set(false);
          this.branchPage.set(null);
          this.branchErrorMessage.set(
            extractApiErrorMessage(err, 'Error al cargar las sucursales.')
          );
        }
      });
  }

  onBranchSearchChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.branchSearchQuery.set(target.value);
  }

  onNextPage(): void {
    const pageData = this.storePage();
    if (pageData && !pageData.last) {
      this.page.update((p) => p + 1);
      this.loadStores();
    }
  }

  onPrevPage(): void {
    const pageData = this.storePage();
    if (pageData && !pageData.first) {
      this.page.update((p) => Math.max(0, p - 1));
      this.loadStores();
    }
  }

  onSearchChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
  }

  onBackdropClick(): void {
    if (this.allowClose()) {
      this.closeModal.emit();
    }
  }

  onEscapePress(): void {
    if (this.isOpen() && this.allowClose()) {
      this.closeModal.emit();
    }
  }

  onCreateStore(): void {
    this.createStore.emit();
  }

  onCreateBranch(): void {
    this.createBranch.emit();
  }
}
