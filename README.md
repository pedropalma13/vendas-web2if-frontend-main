# Vendas Web 2.0 — Frontend (Angular + PrimeNG)

Frontend do sistema de vendas que consome a API REST do backend **vendas-web2if-backend** (Spring Boot).
Permite cadastrar **categorias** e **produtos** e registrar **vendas**, sem tela de login.

## Tecnologias

- **Angular 21** (standalone components, signals, rotas com lazy loading)
- **PrimeNG 21** + tema Aura (`@primeuix/themes`) + **primeicons**
- **HttpClient** (`@angular/common/http`) para falar com a API

## Pré-requisitos

- **Node.js 20.19+** (ou 22.12+) e npm
- Backend `vendas-web2if-backend` rodando em `http://localhost:8085` (com o PostgreSQL configurado)

## Instalação

```bash
npm install
```

## Execução

Com o backend já rodando na porta 8085:

```bash
ng serve --proxy-config proxy.conf.json
```

(ou simplesmente `npm start`, que já usa o proxy)

Abra **http://localhost:4200**.

> **Por que o proxy?** Os controllers do backend só liberam CORS para `http://localhost:5501`, e o Angular roda
> na porta 4200. O arquivo `proxy.conf.json` redireciona tudo que começa com `/api` para `http://localhost:8085`,
> então os serviços chamam `/api/...` direto, sem erro de CORS e sem alterar o backend.

> **Atenção — histórico de vendas dá erro 500 no backend original.** O `application.properties` do backend tem
> `spring.jpa.open-in-view=false` e a lista `Venda.itens` é LAZY; ao converter a venda para JSON a sessão do
> Hibernate já fechou e `GET /api/vendas` responde 500 (`LazyInitializationException`). O frontend mostra um toast
> de erro nesse caso. Para o histórico funcionar **sem alterar nenhum arquivo do backend**, rode-o assim:
>
> ```bash
> ./mvnw spring-boot:run -Dspring-boot.run.arguments=--spring.jpa.open-in-view=true
> ```

## Funcionalidades

### Produtos (`/produtos`)
- Tabela com nome, categoria, preço, estoque e status (ativo/inativo), com busca, ordenação e paginação.
- Cadastro de produto em modal, com validações: nome (2–150), descrição (até 500), preço > 0,
  estoque ≥ 0, categoria obrigatória e ativo (padrão: sim).
- Cadastro rápido de categoria (botão **Nova categoria** ou o **+** ao lado do campo categoria no formulário
  de produto; a categoria criada já fica selecionada).
- **Extra:** editar (`PUT`) e excluir (`DELETE`) produtos, com confirmação.

### Vendas (`/vendas`)
- Seleção de produtos **ativos e com estoque** e da quantidade, montando um carrinho.
- Subtotal por item e valor total atualizados em tempo real; quantidade limitada ao estoque.
- **Finalizar venda** envia `POST /api/vendas` sem usuário, com `status: "FINALIZADA"` e a lista de itens;
  mostra um toast de sucesso e limpa o carrinho.
- Histórico com ID, data, status, quantidade de itens e valor total, e um botão para ver os itens da venda.

## Estrutura

```
src/app/
├── models/        # interfaces TypeScript: Categoria, Produto, Venda, ItemVenda
├── services/      # CategoriaService, ProductService, VendaService (+ tratamento de erro HTTP)
├── pages/
│   ├── produtos/  # tela de produtos + modal de categoria
│   └── vendas/    # tela de nova venda + histórico
├── app.ts/html    # menu superior (p-menubar), p-toast e p-confirmdialog
├── app.routes.ts  # rotas /produtos e /vendas
└── app.config.ts  # HttpClient, PrimeNG (tema Aura), locale pt-BR
proxy.conf.json    # proxy /api -> http://localhost:8085
```

## Componentes PrimeNG usados

`p-menubar`, `p-card`, `p-table`, `p-tag`, `p-button`, `p-dialog`, `pInputText`, `pTextarea`,
`p-inputnumber`, `p-select`, `p-toggleswitch`, `p-iconfield`, `p-toast` (MessageService),
`p-confirmdialog` (ConfirmationService) e `pTooltip`.

## Testes

```bash
npm test -- --watch=false
```
