import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { Card } from 'primeng/card';
import { Dialog } from 'primeng/dialog';
import { InputNumber } from 'primeng/inputnumber';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { Tooltip } from 'primeng/tooltip';
import { finalize } from 'rxjs';

import { Produto } from '../../models/produto';
import { ItemCarrinho, ItemVenda, Venda } from '../../models/venda';
import { mensagemDeErro } from '../../services/erro-http';
import { ProductService } from '../../services/product.service';
import { VendaService } from '../../services/venda.service';

type Severidade = 'success' | 'info' | 'warn' | 'danger' | 'secondary';

@Component({
  selector: 'app-vendas',
  imports: [
    CurrencyPipe,
    DatePipe,
    FormsModule,
    Button,
    Card,
    Dialog,
    InputNumber,
    Select,
    TableModule,
    Tag,
    Tooltip,
  ],
  templateUrl: './vendas.html',
  styleUrl: './vendas.css',
})
export class Vendas implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly vendaService = inject(VendaService);
  private readonly messages = inject(MessageService);

  // ----- Dados vindos da API -----
  protected readonly produtos = signal<Produto[]>([]);
  protected readonly vendas = signal<Venda[]>([]);
  protected readonly carregandoProdutos = signal(false);
  protected readonly carregandoVendas = signal(false);

  /** Só produtos ativos e com estoque podem ser vendidos. */
  protected readonly produtosDisponiveis = computed(() =>
    this.produtos()
      .filter((p) => p.ativo && p.estoque > 0)
      .sort((a, b) => a.nome.localeCompare(b.nome)),
  );

  // ----- Nova venda (carrinho) -----
  protected readonly produtoSelecionado = signal<Produto | null>(null);
  protected readonly quantidade = signal<number | null>(1);
  protected readonly carrinho = signal<ItemCarrinho[]>([]);
  protected readonly finalizando = signal(false);

  protected readonly total = computed(() =>
    this.carrinho().reduce((soma, item) => soma + this.subtotal(item), 0),
  );
  protected readonly totalUnidades = computed(() =>
    this.carrinho().reduce((soma, item) => soma + (item.quantidade ?? 0), 0),
  );
  /** Quanto ainda dá para adicionar do produto escolhido (estoque − o que já está no carrinho). */
  protected readonly maximoDisponivel = computed(() => {
    const produto = this.produtoSelecionado();
    if (!produto) {
      return 1;
    }
    const noCarrinho = this.carrinho().find((i) => i.produto.id === produto.id)?.quantidade ?? 0;
    return Math.max(produto.estoque - noCarrinho, 0);
  });
  protected readonly carrinhoValido = computed(
    () =>
      this.carrinho().length > 0 &&
      this.carrinho().every((i) => i.quantidade >= 1 && i.quantidade <= i.produto.estoque),
  );

  // ----- Detalhes de uma venda do histórico -----
  protected readonly vendaDetalhe = signal<Venda | null>(null);
  protected readonly dialogDetalhe = signal(false);

  ngOnInit(): void {
    this.carregarProdutos();
    this.carregarVendas();
  }

  carregarProdutos(): void {
    this.carregandoProdutos.set(true);
    this.productService
      .listar()
      .pipe(finalize(() => this.carregandoProdutos.set(false)))
      .subscribe({
        next: (lista) => this.produtos.set(lista),
        error: (erro) => this.erro(mensagemDeErro(erro, 'Não foi possível carregar os produtos.')),
      });
  }

  carregarVendas(): void {
    this.carregandoVendas.set(true);
    this.vendaService
      .listar()
      .pipe(finalize(() => this.carregandoVendas.set(false)))
      .subscribe({
        next: (lista) => this.vendas.set([...lista].sort((a, b) => (b.id ?? 0) - (a.id ?? 0))),
        error: (erro) =>
          this.erro(mensagemDeErro(erro, 'Não foi possível carregar o histórico de vendas.')),
      });
  }

  // ----- Carrinho -----

  selecionarProduto(produto: Produto | null): void {
    this.produtoSelecionado.set(produto);
    this.quantidade.set(1);
  }

  adicionarAoCarrinho(): void {
    const produto = this.produtoSelecionado();
    const quantidade = this.quantidade() ?? 0;

    if (!produto) {
      this.aviso('Selecione um produto.');
      return;
    }
    if (quantidade < 1) {
      this.aviso('A quantidade deve ser no mínimo 1.');
      return;
    }
    if (quantidade > this.maximoDisponivel()) {
      this.aviso(
        `Estoque insuficiente: só há ${this.maximoDisponivel()} unidade(s) disponível(is) de "${produto.nome}".`,
      );
      return;
    }

    const existente = this.carrinho().find((i) => i.produto.id === produto.id);
    if (existente) {
      this.carrinho.update((itens) =>
        itens.map((i) =>
          i.produto.id === produto.id ? { ...i, quantidade: i.quantidade + quantidade } : i,
        ),
      );
    } else {
      this.carrinho.update((itens) => [...itens, { produto, quantidade }]);
    }

    this.produtoSelecionado.set(null);
    this.quantidade.set(1);
  }

  alterarQuantidade(item: ItemCarrinho, quantidade: number | null): void {
    this.carrinho.update((itens) =>
      itens.map((i) =>
        i.produto.id === item.produto.id ? { ...i, quantidade: quantidade ?? 0 } : i,
      ),
    );
  }

  removerDoCarrinho(item: ItemCarrinho): void {
    this.carrinho.update((itens) => itens.filter((i) => i.produto.id !== item.produto.id));
  }

  limparCarrinho(): void {
    this.carrinho.set([]);
    this.produtoSelecionado.set(null);
    this.quantidade.set(1);
  }

  subtotal(item: ItemCarrinho): number {
    return item.produto.preco * (item.quantidade ?? 0);
  }

  finalizarVenda(): void {
    if (!this.carrinhoValido()) {
      this.aviso('Confira as quantidades: cada item precisa ter entre 1 e o estoque disponível.');
      return;
    }

    const venda: Venda = {
      status: 'FINALIZADA',
      itens: this.carrinho().map((item) => ({
        produto: { id: item.produto.id! },
        quantidade: item.quantidade,
        precoUnitario: item.produto.preco,
      })),
    };

    this.finalizando.set(true);
    this.vendaService
      .criar(venda)
      .pipe(finalize(() => this.finalizando.set(false)))
      .subscribe({
        next: (salva) => {
          const valor = new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
          }).format(salva.valorTotal ?? this.total());
          this.messages.add({
            severity: 'success',
            summary: 'Venda registrada',
            detail: `Venda #${salva.id} finalizada no valor de ${valor}.`,
          });
          this.limparCarrinho();
          this.carregarVendas();
          this.carregarProdutos();
        },
        error: (erro) => this.erro(mensagemDeErro(erro, 'Não foi possível registrar a venda.')),
      });
  }

  // ----- Histórico -----

  verDetalhes(venda: Venda): void {
    this.vendaDetalhe.set(venda);
    this.dialogDetalhe.set(true);
  }

  quantidadeItens(venda: Venda): number {
    return (venda.itens ?? []).reduce((soma, item) => soma + item.quantidade, 0);
  }

  nomeProduto(item: ItemVenda): string {
    return (item.produto as Produto).nome ?? `Produto #${item.produto.id}`;
  }

  subtotalItem(item: ItemVenda): number {
    return item.precoUnitario * item.quantidade;
  }

  severidadeStatus(status: string): Severidade {
    switch (status?.toUpperCase()) {
      case 'FINALIZADA':
        return 'success';
      case 'ABERTA':
        return 'info';
      case 'CANCELADA':
        return 'danger';
      default:
        return 'secondary';
    }
  }

  private aviso(texto: string): void {
    this.messages.add({ severity: 'warn', summary: 'Atenção', detail: texto });
  }

  private erro(texto: string): void {
    this.messages.add({ severity: 'error', summary: 'Erro', detail: texto, life: 6000 });
  }
}
