import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { Card } from 'primeng/card';
import { Dialog } from 'primeng/dialog';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { Textarea } from 'primeng/textarea';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { Tooltip } from 'primeng/tooltip';
import { finalize } from 'rxjs';

import { Categoria } from '../../models/categoria';
import { Produto } from '../../models/produto';
import { CategoriaService } from '../../services/categoria.service';
import { mensagemDeErro } from '../../services/erro-http';
import { ProductService } from '../../services/product.service';

/** Igual ao @NotBlank + @Size(min) do backend: ignora espaços nas pontas. */
function textoComTamanhoMinimo(minimo: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const texto = String(control.value ?? '').trim();
    if (!texto) {
      return { required: true };
    }
    return texto.length < minimo ? { minlength: { requiredLength: minimo } } : null;
  };
}

@Component({
  selector: 'app-produtos',
  imports: [
    CurrencyPipe,
    ReactiveFormsModule,
    Button,
    Card,
    Dialog,
    IconField,
    InputIcon,
    InputNumber,
    InputText,
    Select,
    TableModule,
    Tag,
    Textarea,
    ToggleSwitch,
    Tooltip,
  ],
  templateUrl: './produtos.html',
  styleUrl: './produtos.css',
})
export class Produtos implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly categoriaService = inject(CategoriaService);
  private readonly messages = inject(MessageService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly fb = inject(FormBuilder);

  protected readonly produtos = signal<Produto[]>([]);
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly carregando = signal(false);

  protected readonly dialogProduto = signal(false);
  protected readonly dialogCategoria = signal(false);
  protected readonly salvandoProduto = signal(false);
  protected readonly salvandoCategoria = signal(false);
  /** id do produto em edição; null = cadastro novo. */
  protected readonly editandoId = signal<number | null>(null);

  protected readonly formProduto = this.fb.group({
    nome: ['', [textoComTamanhoMinimo(2), Validators.maxLength(150)]],
    descricao: ['', Validators.maxLength(500)],
    preco: [null as number | null, [Validators.required, Validators.min(0.01)]],
    estoque: [0 as number | null, [Validators.required, Validators.min(0)]],
    categoriaId: [null as number | null, Validators.required],
    ativo: [true],
  });

  protected readonly formCategoria = this.fb.group({
    nome: ['', [textoComTamanhoMinimo(2), Validators.maxLength(100)]],
    descricao: ['', Validators.maxLength(255)],
  });

  ngOnInit(): void {
    this.carregarProdutos();
    this.carregarCategorias();
  }

  carregarProdutos(): void {
    this.carregando.set(true);
    this.productService
      .listar()
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (lista) => this.produtos.set(lista),
        error: (erro) => this.erro(mensagemDeErro(erro, 'Não foi possível carregar os produtos.')),
      });
  }

  carregarCategorias(selecionarId?: number): void {
    this.categoriaService.listar().subscribe({
      next: (lista) => {
        this.categorias.set([...lista].sort((a, b) => a.nome.localeCompare(b.nome)));
        if (selecionarId) {
          this.formProduto.controls.categoriaId.setValue(selecionarId);
        }
      },
      error: (erro) => this.erro(mensagemDeErro(erro, 'Não foi possível carregar as categorias.')),
    });
  }

  nomeCategoria(produto: Produto): string {
    const categoria = produto.categoria as Categoria;
    return categoria?.nome ?? this.categorias().find((c) => c.id === categoria?.id)?.nome ?? '—';
  }

  // ----- Produto -----

  novoProduto(): void {
    this.editandoId.set(null);
    this.formProduto.reset({
      nome: '',
      descricao: '',
      preco: null,
      estoque: 0,
      categoriaId: null,
      ativo: true,
    });
    this.dialogProduto.set(true);
  }

  editarProduto(produto: Produto): void {
    this.editandoId.set(produto.id ?? null);
    this.formProduto.reset({
      nome: produto.nome,
      descricao: produto.descricao ?? '',
      preco: produto.preco,
      estoque: produto.estoque,
      categoriaId: produto.categoria?.id ?? null,
      ativo: produto.ativo,
    });
    this.dialogProduto.set(true);
  }

  salvarProduto(): void {
    if (this.formProduto.invalid) {
      this.formProduto.markAllAsTouched();
      this.aviso('Corrija os campos destacados antes de salvar.');
      return;
    }

    const valor = this.formProduto.getRawValue();
    const produto: Produto = {
      nome: valor.nome!.trim(),
      descricao: valor.descricao?.trim() || null,
      preco: valor.preco!,
      estoque: valor.estoque!,
      ativo: valor.ativo ?? true,
      categoria: { id: valor.categoriaId! },
    };

    const id = this.editandoId();
    const requisicao = id
      ? this.productService.atualizar(id, produto)
      : this.productService.criar(produto);

    this.salvandoProduto.set(true);
    requisicao.pipe(finalize(() => this.salvandoProduto.set(false))).subscribe({
      next: (salvo) => {
        this.sucesso(
          id ? `Produto "${salvo.nome}" atualizado.` : `Produto "${salvo.nome}" cadastrado.`,
        );
        this.dialogProduto.set(false);
        this.carregarProdutos();
      },
      error: (erro) => this.erro(mensagemDeErro(erro, 'Não foi possível salvar o produto.')),
    });
  }

  confirmarExclusao(produto: Produto): void {
    this.confirmation.confirm({
      header: 'Excluir produto',
      message: `Deseja excluir o produto "${produto.nome}"?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Excluir',
      rejectLabel: 'Cancelar',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () => this.excluirProduto(produto),
    });
  }

  private excluirProduto(produto: Produto): void {
    this.productService.excluir(produto.id!).subscribe({
      next: () => {
        this.sucesso(`Produto "${produto.nome}" excluído.`);
        this.carregarProdutos();
      },
      error: (erro) =>
        this.erro(
          mensagemDeErro(
            erro,
            'Não foi possível excluir. Se o produto já aparece em alguma venda, marque-o como inativo.',
          ),
        ),
    });
  }

  // ----- Categoria -----

  novaCategoria(): void {
    this.formCategoria.reset({ nome: '', descricao: '' });
    this.dialogCategoria.set(true);
  }

  salvarCategoria(): void {
    if (this.formCategoria.invalid) {
      this.formCategoria.markAllAsTouched();
      return;
    }
    const valor = this.formCategoria.getRawValue();
    const categoria: Categoria = {
      nome: valor.nome!.trim(),
      descricao: valor.descricao?.trim() || null,
    };

    this.salvandoCategoria.set(true);
    this.categoriaService
      .criar(categoria)
      .pipe(finalize(() => this.salvandoCategoria.set(false)))
      .subscribe({
        next: (salva) => {
          this.sucesso(`Categoria "${salva.nome}" cadastrada.`);
          this.dialogCategoria.set(false);
          // Se o formulário de produto estiver aberto, já deixa a categoria nova selecionada.
          this.carregarCategorias(this.dialogProduto() ? salva.id : undefined);
        },
        error: (erro) =>
          this.erro(
            mensagemDeErro(erro, 'Não foi possível cadastrar a categoria (o nome já existe?).'),
          ),
      });
  }

  // ----- Ajudantes do template -----

  invalido(form: 'produto' | 'categoria', campo: string): boolean {
    const grupo: AbstractControl = form === 'produto' ? this.formProduto : this.formCategoria;
    const control = grupo.get(campo);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  filtrar(tabela: { filterGlobal: (valor: string, modo: string) => void }, evento: Event): void {
    tabela.filterGlobal((evento.target as HTMLInputElement).value, 'contains');
  }

  private sucesso(texto: string): void {
    this.messages.add({ severity: 'success', summary: 'Sucesso', detail: texto });
  }

  private aviso(texto: string): void {
    this.messages.add({ severity: 'warn', summary: 'Atenção', detail: texto });
  }

  private erro(texto: string): void {
    this.messages.add({ severity: 'error', summary: 'Erro', detail: texto, life: 6000 });
  }
}
