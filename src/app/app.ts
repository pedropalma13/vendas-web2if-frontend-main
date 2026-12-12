import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { Menubar } from 'primeng/menubar';
import { Toast } from 'primeng/toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Menubar, Toast, ConfirmDialog],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly menu: MenuItem[] = [
    { label: 'Produtos', icon: 'pi pi-box', routerLink: '/produtos' },
    { label: 'Vendas', icon: 'pi pi-shopping-cart', routerLink: '/vendas' },
  ];
}
