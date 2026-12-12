import { Routes } from '@angular/router';

// Cada tela é carregada sob demanda (lazy loading), deixando o carregamento inicial mais leve.
export const routes: Routes = [
  { path: '', redirectTo: 'produtos', pathMatch: 'full' },
  {
    path: 'produtos',
    title: 'Produtos | Vendas Web',
    loadComponent: () => import('./pages/produtos/produtos').then((m) => m.Produtos),
  },
  {
    path: 'vendas',
    title: 'Vendas | Vendas Web',
    loadComponent: () => import('./pages/vendas/vendas').then((m) => m.Vendas),
  },
  { path: '**', redirectTo: 'produtos' },
];
