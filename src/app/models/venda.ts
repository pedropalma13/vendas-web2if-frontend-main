import { Produto } from './produto';

export interface ItemVenda {
  id?: number;
  produto: Produto | { id: number };
  quantidade: number;
  precoUnitario: number;
}

export interface Venda {
  id?: number;
  dataVenda?: string;
  valorTotal?: number;
  status: string;
  itens: ItemVenda[];
}

/** Item do carrinho na tela de nova venda (só existe no frontend). */
export interface ItemCarrinho {
  produto: Produto;
  quantidade: number;
}
