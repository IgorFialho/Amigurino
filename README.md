# Amigurino 🧶

Loja virtual de amigurumis feitos à mão, com painel administrativo completo.

**Stack:** Next.js 15 (App Router + Server Actions) · Prisma · PostgreSQL (Neon) · Tailwind CSS 4 · Mercado Pago (Checkout Pro)

## Como rodar

1. No arquivo `.env`, troque **`SUA_SENHA_AQUI`** (aparece 2 vezes) pela senha do usuário `neondb_owner`
   (no painel do Neon → *Conectar* → *Mostrar senha*).
2. Na primeira vez, crie as tabelas e os dados iniciais:
   ```bash
   npm run setup
   ```
3. Suba o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
4. Acesse http://localhost:3000 — o painel fica em http://localhost:3000/admin
   - login: `admin@amigurino.com.br` / senha: `amigurino123` (definidos em `ADMIN_EMAIL` e `ADMIN_PASSWORD` no `.env`)

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run setup` | cria/atualiza as tabelas no Neon + seed (admin e catálogo de exemplo) |
| `npm run db:push` | só sincroniza o schema com o banco |
| `npm run db:studio` | abre o Prisma Studio para ver os dados |
| `npm run build && npm start` | build e servidor de produção |

## O que tem

**Loja**
- Página inicial com destaques, categorias, "como funciona" e seção da criadora
- Catálogo com busca, categorias, filtros (pronta entrega, sob encomenda, promoção) e ordenação
- Página de produto com galeria, estoque, prazo de produção e link de encomenda pelo WhatsApp
- Sacola guardada no servidor (preço e estoque sempre conferidos no banco)
- Checkout com busca de CEP (ViaCEP), frete fixo e frete grátis acima de um valor
- Conta da cliente com histórico de pedidos, linha do tempo e código de rastreio

**Painel (`/admin`)**
- Visão geral: faturamento do mês, ticket médio, pedidos a preparar, gráfico de 14 dias, estoque baixo
- Produtos: criar/editar/arquivar/excluir, upload de várias fotos (com ordem e capa), pronta entrega × sob encomenda, preço promocional, destaque na home
- Categorias, pedidos (status, rastreio, cancelamento com devolução de estoque), clientes (promover a admin)
- Configurações: textos da loja, nome da criadora, WhatsApp, Instagram, frete

**Pagamentos**
- Sem `MERCADOPAGO_ACCESS_TOKEN` no `.env` a loja roda em **modo demonstração** (pagamento simulado).
- Com o token, o checkout redireciona para o Mercado Pago (Pix, cartão, boleto). A confirmação vem pelo
  webhook `/api/webhooks/mercadopago` (exige `SITE_URL` público) e também ao voltar para a página do pedido.
- O estoque é reservado ao criar o pedido; cancelar devolve ao estoque.

## Publicar na Vercel

1. Importe o repositório em https://vercel.com/new (framework: Next.js — o resto é detectado).
2. Em **Settings → Environment Variables**, cadastre:
   | Variável | Valor |
   |---|---|
   | `DATABASE_URL` | mesma do `.env` (conexão com `-pooler`) |
   | `DIRECT_URL` | mesma do `.env` (conexão direta) |
   | `AUTH_SECRET` | um segredo longo e aleatório (pode ser o mesmo do `.env`) |
   | `SITE_URL` | o endereço do site, ex.: `https://amigurino.vercel.app` |
   | `MERCADOPAGO_ACCESS_TOKEN` | opcional — vazio = modo demonstração |
   | `CLOUDINARY_URL` | `cloudinary://<chave>:<segredo>@<nuvem>` (Cloudinary → Settings → API Keys) |
   | `BREVO_API_KEY` | opcional — chave da API do Brevo (`xkeysib-…`), para o e-mail de "Esqueci minha senha" |
   | `EMAIL_FROM` | opcional — remetente confirmado no Brevo, ex.: `"Amigurino" <loja@gmail.com>` |
   | `MELHORENVIO_TOKEN` | opcional — token do Melhor Envio para calcular o frete pelo CEP (sem ele, vale o frete fixo) |
3. Faça um novo deploy (**Deployments → Redeploy**) para aplicar as variáveis.

O `vercel.json` coloca as funções em `cle1` (Cleveland), ao lado do Neon em `us-east-2`, para as consultas ao banco serem rápidas.

## Observações
- Fotos e vídeos dos produtos ficam no **Cloudinary** (pasta `amigurino/produtos`). O navegador envia
  direto para lá, com uma assinatura gerada pelo servidor; por isso vídeos grandes não esbarram no limite
  de 4,5 MB da Vercel. Fotos são reduzidas no navegador (máx. 1600px, WebP); limites: fotos 10 MB, vídeos 100 MB.
  A capa do produto é sempre a primeira **foto**; vídeos aparecem na galeria da página do produto.
- Defina uma senha forte em `ADMIN_PASSWORD` **antes** de rodar `npm run setup`. Com o e-mail configurado,
  dá para trocar qualquer senha (inclusive a do admin) em **Entrar → Esqueci minha senha**.
- **Esqueci minha senha**: com `BREVO_API_KEY` e `EMAIL_FROM` preenchidos, a pessoa recebe pelo Brevo um link
  para criar uma nova senha (vale 1 hora, uso único; no máximo 1 pedido por minuto e 5 por hora por conta).
  No Brevo, o bloqueio de IPs precisa ficar desativado para chaves API, porque a Vercel muda de IP.
  Para testar localmente sem enviar nada, use `EMAIL_DEV_LOG=1`: o e-mail aparece no terminal.
- **Frete**: com `MELHORENVIO_TOKEN` e o CEP de origem (Painel → Configurações → Frete), o checkout mostra as opções
  de entrega (Correios, Jadlog, Loggi…) com preço e prazo para o CEP da cliente, e o carrinho ganha "Calcular frete".
  Cada produto tem peso e medidas da embalagem (obrigatórios para publicar; atalhos P/M/G das configurações), e a
  cotação leva em conta todos os itens da sacola. São mostradas 3 opções: Econômico, Padrão e Expresso. O frete grátis
  (acima do valor configurado) zera a opção mais barata. O valor é sempre recalculado no servidor ao fechar o pedido.
  Sem token, ou se o Melhor Envio não responder, vale o frete fixo.
