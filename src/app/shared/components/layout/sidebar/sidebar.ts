import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { APP_MESSAGES } from '../../../../core/constants/app-messages.constants';
import { MenuService } from '../../../../core/services/menu.service';
import { TokenService } from '../../../../core/services/token.service';
import { MenuGroup } from '../../../../core/models/menu-item.model';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
  host: {
    class: 'block h-full flex-shrink-0'
  }
})
export class Sidebar {
  readonly variant = input<'owner' | 'employee'>('owner');
  readonly isOpen = input<boolean>(false);
  readonly collapsed = input<boolean>(false);

  readonly closeSidebar = output<void>();
  readonly toggleCollapse = output<void>();

  private readonly menuService = inject(MenuService);
  private readonly tokenService = inject(TokenService);

  readonly emptyMenuMessage = APP_MESSAGES.menu.EMPTY_SIDEBAR;

  readonly menuGroups = computed<MenuGroup[]>(() => {
    const isEmployee = this.variant() === 'employee';
    const groups = isEmployee ? this.menuService.employeeMenu() : this.menuService.ownerMenu();

    // Filtra items según permisos si el usuario ya tiene token decodificado
    return groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (!item.requiredPermission) return true;
          return this.tokenService.hasPermission(item.requiredPermission);
        })
      }))
      .filter((group) => group.items.length > 0);
  });

  onLinkClick(): void {
    // Al hacer click en móvil, cierra el drawer
    this.closeSidebar.emit();
  }

  onBackdropClick(): void {
    this.closeSidebar.emit();
  }
}
