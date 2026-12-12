import { Categoria } from './categoria';

export interface Produto {
  id?: number;
  nome: string;
  descricao?: string | null;
  preco: number;
  estoque: number;
  ativo: boolean;
  dataCadastro?: string;
  categoria: Categoria | { id: number };
}
