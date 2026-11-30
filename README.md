<p align="center">
  <img src="src/assets/logo.png" alt="Altura Logo" width="160" />
</p>

<p align="center">
  <img src="assets/landing.png" alt="Landing page da Altura" width="900" />
</p>

<h1 align="center">ALTURA</h1>

<p align="center">
  <strong>Plataforma de matchmaking entre Startups e Investidores</strong><br>
  <em>Projeto Integrador 2026.2 • UE: FullStack • Senac</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Spring%20Boot-3-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" alt="Spring Boot" />
  <img src="https://img.shields.io/badge/Tailwind-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind" />
  <img src="https://img.shields.io/badge/Java-17-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white" alt="Java 17" />
</p>

<p align="center">
  <a href="https://github.com/kiellzz/altura/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/kiellzz/altura/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI%2FCD" alt="Status do pipeline de CI/CD" />
  </a>
  <img src="https://img.shields.io/badge/Tests-JUnit%205-25A162?style=for-the-badge&logo=junit5&logoColor=white" alt="JUnit 5" />
  <img src="https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
</p>

---

## 💡 Visão Geral

A **ALTURA** conecta **startups com tração em busca de captação** a **investidores com teses alinhadas**. Com perfis estruturados, métricas mensais (receita, MRR, clientes, crescimento), filtros avançados e um catálogo de rodadas abertas, a plataforma reduz o tempo de busca no ecossistema de inovação.

- **Startups:** visibilidade qualificada e apresentação padronizada de tração.
- **Investidores:** *dealflow* curado, focado em startups com tração comprovada.

O frontend é uma SPA em **React 19 + TypeScript**; o **Spring Boot 3** cuida de autenticação, validações e API, com **PostgreSQL (Neon)**.

**Website:** [altura-ruby.vercel.app](https://altura-ruby.vercel.app/)

Deploy do frontend (Vercel) e backend (Render) mantido por Eduardo Soares.

---

## ✅ Funcionalidades

- **Landing page:** hero, como funciona, trilhas por público, segmentos, FAQ e CTA.
- **Autenticação:** cadastro/login por e-mail e senha com papel (Startup ou Investidor), BCrypt, JWT curto e refresh token rotativo.
- **Onboarding:** formulário por papel validado com Zod (CNPJ/CPF, segmentos, rodada, tração ou ticket), com rascunho automático em `localStorage`.
- **Dashboard e perfil:** visão geral por papel, edição de perfil e prévia de como o perfil aparece para o outro lado.
- **Perfis da rede:** startups exibem métricas de tração, segmentos, rodada aberta e vídeo de pitch. Investidores exibem a tese, os segmentos de interesse e a faixa de investimento.
- **Exclusão de perfil:** diálogo com confirmação em duas etapas; remove o perfil (a conta de acesso permanece) e redireciona ao onboarding.
- **Explorar rodadas (investidor):** listagem com filtros (nome, segmento, ticket, equity mínimo), cards de oportunidade e modal com detalhes e vídeo de pitch.
- **Gestão de rodada (startup):** edição dos termos da única rodada criada no cadastro, encerramento, cancelamento, reabertura, prazo e histórico de propostas.
- **Negociação de propostas:** propostas e contrapropostas na tela de conversas, com histórico, aceite, recusa e cancelamento. O aceite atualiza automaticamente o valor captado.
- **Match personalizado:** pontuação calculada no backend por segmentos, faixa de investimento, tração e localização, com explicação dos fatores.
- **Indicadores reais:** os painéis usam rodadas, conexões e investimentos efetivamente registrados, sem números simulados.
- **Altura Intelligence (beta):** diagnóstico financeiro e estratégico para startups, com indicadores, projeções de 12 meses, radar competitivo e recomendações.
- **Atualização em tempo real:** mensagens, conexões, propostas, notificações e alterações de rodada são propagadas por WebSocket.
- **Feed de tração:** publicações com categorias, métrica em destaque, imagem ou vídeo do YouTube, curtidas, comentários e exclusão pelo autor.
- **Imagens nas conversas:** envio de JPG, PNG ou WebP com compressão automática, legenda opcional, armazenamento privado e atualização em tempo real.
- **Contas de demonstração protegidas:** os dois perfis oficiais de teste e a rodada da startup ficam disponíveis em modo somente leitura; o painel oferece um botão para reiniciar investimentos, propostas, mensagens e conexões criados entre eles.
- **Conexões e matches:** investidores podem demonstrar interesse em uma rodada. Startups com rodada aberta também podem iniciar uma conexão pelo perfil do investidor. Quem recebe a solicitação pode aceitá-la ou recusá-la.
- **Conversas privadas:** chat liberado após uma conexão aceita, com histórico persistido e atualização em tempo real via WebSocket.
- **Notificações:** central de notificações para novas conexões, mudanças de status, mensagens, curtidas e comentários, com contador de não lidas e ações para marcar como lidas ou limpar a lista.
- **Acessibilidade e experiência:** navegação SPA com History API, rotas protegidas, estados de carregamento, transições de página, suporte a tema claro/escuro e link para pular ao conteúdo.

### Altura Intelligence

Em `/app/intelligence`, startups preenchem um questionário que complementa os dados do perfil. A API calcula indicadores, como consumo mensal de caixa (*net burn*) e autonomia de caixa (*runway*), estima cenários de crescimento e avalia a qualidade dos dados. O Gemini auxilia na análise qualitativa, nas sugestões de concorrentes e nas recomendações. O questionário e o relatório ficam no PostgreSQL, e o último diagnóstico pode ser consultado no painel.

Para gerar diagnósticos, configure `GEMINI_API_KEY` em `backend/.env` ou nas variáveis de ambiente do backend em produção. `GEMINI_MODEL` e `GEMINI_TIMEOUT_SECONDS` são opcionais e constam em [`backend/.env.example`](backend/.env.example). Sem a chave, a geração retorna HTTP 503.

### Imagens do feed e das conversas

As imagens ficam em um bucket privado do **Neon Object Storage** (o banco guarda só a chave) e são servidas por URL assinada temporária. Antes do upload, o navegador reduz a imagem para no máximo 1600 px e converte para WebP (meta ~500 KB, limite 1 MB). O backend revalida MIME, assinatura binária e tamanho. Imagens de conversas são acessíveis somente depois da autenticação e da validação de que o usuário participa da conexão.

Variáveis necessárias em `backend/.env` (nunca no frontend):

```dotenv
AWS_ENDPOINT_URL_S3=https://SEU-ENDPOINT-DE-STORAGE
AWS_REGION=us-east-2
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
STORAGE_BUCKET=altura-feed
STORAGE_SIGNED_URL_MINUTES=60
```

Sem elas, a API funciona para texto e YouTube, mas recusa o envio de imagens.

---

## 🔄 Fluxo Principal

```mermaid
flowchart TD
    A["Cadastro / Login"] --> B{"Tipo de perfil"}
    B -->|Startup| C["Onboarding: perfil + rodada"]
    B -->|Investidor| D["Onboarding: tese e ticket"]
    C --> E["Dashboard (/app)"]
    D --> E
    E -->|Investidor| F["Explorar rodadas"]
    E -->|Ambos| G["Editar perfil / Feed"]
    G -->|Startup com rodada aberta| L["Enviar solicitação nos detalhes do investidor"]
    E -->|Startup| M["Altura Intelligence"]
    F --> H["Manifestar interesse"]
    H --> I["Destinatário aceita a conexão"]
    L --> I
    I --> J["Conversas em tempo real"]
    J --> K["Negociação e contrapropostas"]
```

---

## 🧭 Rotas

| Rota | Página | Acesso |
| :--- | :--- | :--- |
| `/` | Landing page | Público |
| `/login` | Login | Público |
| `/cadastro`, `/cadastro/startup`, `/cadastro/investidor` | Cadastro | Público |
| `/onboarding` | Onboarding de perfil | Autenticado (sem perfil) |
| `/app` | Dashboard | Autenticado |
| `/app/intelligence` | Altura Intelligence | Startup |
| `/editar-perfil` | Editar perfil | Autenticado |
| `/explorar-rodadas` | Explorar rodadas | Investidor |
| `/rodadas` | Gestão e histórico de rodadas | Startup |
| `/feed` | Feed de tração | Autenticado |
| `/startups/:id` | Perfil público da startup | Autenticado |
| `/investidores/:id` | Perfil público do investidor | Startup |
| `/conversas` | Conexões e conversas | Autenticado |

Estados de autenticação: `loading` → `signedOut` → `needsProfile` → `ready`.

### Navegação e carregamento

A SPA usa a History API por meio do `NavigationProvider`, que é a única fonte de verdade para a rota atual. Links internos, chamadas a `navigate()`, voltar e avançar do navegador passam pelo mesmo fluxo. Durante uma troca, a tela atual permanece visível sob um indicador discreto; depois do carregamento, a nova página recebe uma transição curta, o foco vai para o conteúdo principal e a posição de rolagem é restaurada ao voltar.

- `AppLoader`: splash inicial e fallback das telas carregadas sob demanda.
- `RouteLoader`: progresso visual de navegação e requisições demoradas.
- `PageTransition`: animação por direção e gerenciamento de foco.
- `ProtectedRoute`: decisões centralizadas de acesso e redirecionamento.
- `RouteErrorBoundary`: estado de erro recuperável, sem tela em branco.

As páginas internas são separadas em chunks com `React.lazy`. O cliente HTTP registra automaticamente a atividade de rede, e a interface respeita `prefers-reduced-motion`. Navegações programáticas simultâneas são bloqueadas; eventos de voltar/avançar cancelam transições antigas para evitar condições de corrida.

Para adicionar uma tela:

1. Inclua o novo tipo de rota e sua leitura de URL em `src/navigation/routes.ts`.
2. Se for privada, acrescente o nome da página a `protectedPages` no mesmo arquivo.
3. Importe a página com `lazy()` e associe a rota em `src/App.tsx`.
4. Navegue usando um link interno normal (`<a href="/rota">`) ou `navigate('/rota')` quando a ação não for um link.
5. Mantenha estados de carregamento, erro e vazio específicos dos dados dentro da própria página; o indicador global já cobre as requisições feitas por `apiRequest`.

---

## 🛠 Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS 4, Zod 4, lucide-react.
- **Backend:** Java 17, Spring Boot 3, Spring Security, Spring JDBC, WebSocket, JWT, BCrypt.
- **Banco:** PostgreSQL no Neon (acesso só pelo backend, via TLS).
- **Testes:** JUnit 5, AssertJ e Maven.
- **CI/CD:** GitHub Actions e Docker.
- **Análise assistida por IA:** Gemini, chamado pela API Spring Boot.

---

## 📂 Estrutura

```text
altura/
├── .github/     # Workflows do GitHub Actions
├── backend/     # API Spring Boot, repositórios JDBC e testes
│   └── src/
│       ├── main/    # Código da aplicação
│       └── test/    # Testes automatizados
├── database/    # Schema e migrations PostgreSQL
├── docs/        # openapi.yaml e documentação de deploy
├── public/      # Assets estáticos
└── src/
    ├── auth/        # Contexto e API de autenticação
    ├── components/  # Páginas e componentes de UI
    ├── data/        # Dados e tipos
    ├── lib/         # Cliente HTTP e contratos da API
    ├── navigation/  # Rotas, History API e atividade de carregamento
    ├── utils/       # Documentos, localização, vídeos, imagens
    └── App.tsx      # Roteamento (History API)
```

---

## 📖 API

Com o backend rodando, abra o Swagger UI em `http://localhost:8080/swagger-ui.html` ou consulte a especificação gerada em `http://localhost:8080/v3/api-docs`. O health check da API fica em `http://localhost:8080/actuator/health`. Em produção, o Swagger é habilitado com `SWAGGER_ENABLED=true`.

Principais grupos de endpoints autenticados:

- **Perfis:** `/api/me`, `/api/me/startup-profile`, `/api/me/investor-profile`, `/api/startups/{userId}/details` e `/api/investors/{userId}/details`.
- **Rodadas:** `/api/rounds/open` e `/api/rounds/mine`.
- **Feed:** `/api/feed`, `/api/feed/{postId}/like` e `/api/feed/{postId}/comments`.
- **Conexões, mensagens e propostas:** `/api/connections`, `/api/connections/hello`, `/api/connections/{connectionId}/status`, `/api/connections/{connectionId}/messages` e `/api/connections/{connectionId}/proposals`.
- **Notificações:** `/api/notifications`, `/api/notifications/unread-count`, marcação individual/em massa como lida e limpeza da lista.
- **Altura Intelligence:** `GET /api/intelligence/context`, `GET /api/intelligence/report` e `POST /api/intelligence/analyze`, disponíveis para contas de startup.

O canal WebSocket autenticado em `/ws` publica eventos de mensagens, conexões, propostas, notificações e rodadas.

---

## ⚖ LGPD

O projeto segue princípios de *Privacy by Design* (Lei nº 13.709/2018): coleta mínima de dados, controle de acesso pelo `sub` do JWT, senhas em BCrypt, refresh tokens em SHA-256 e direitos do titular via edição e exclusão de perfil.

---

## 💻 Como Executar

Para usar as mesmas versões do CI, instale Node.js 22 com npm e Java 17. Você também precisa do Maven 3.9+ e de um banco PostgreSQL.

```bash
git clone https://github.com/kiellzz/altura.git
cd altura
npm ci
```

### Banco de dados

Em um banco vazio, execute [`database/altura_schema.sql`](database/altura_schema.sql) e depois as três migrations da Altura Intelligence, na ordem abaixo. O Spring Boot usa o schema preparado manualmente.

1. [`20261017_altura_intelligence.sql`](database/20261017_altura_intelligence.sql)
2. [`20261017_intelligence_unit_metrics.sql`](database/20261017_intelligence_unit_metrics.sql)
3. [`20261017_projection_marketing.sql`](database/20261017_projection_marketing.sql)

Em um banco existente, aplique apenas as migrations pendentes em ordem de nome, com uma exceção. Aplique `20261017_startup_connection_requests.sql` antes de `20261017_rounds_proposals_realtime.sql`, pois a segunda usa a coluna `solicitante_usuario_id` criada pela primeira. O script [`20261015_test_accounts.sql`](database/20261015_test_accounts.sql) é opcional para demonstrações locais.

### Variáveis de ambiente

- **Frontend** — copie [`.env.example`](.env.example) para `.env` na raiz. O exemplo usa `VITE_API_URL=http://localhost:8080/api`.
- **Backend** — copie [`backend/.env.example`](backend/.env.example) para `backend/.env` e preencha `DB_URL` (URL JDBC do PostgreSQL), `DB_USERNAME`, `DB_PASSWORD` e `JWT_SECRET` (pelo menos 32 bytes). Ajuste `CORS_ALLOWED_ORIGINS` se usar outra origem para o frontend. Preencha as credenciais do Object Storage para habilitar uploads e a chave Gemini para gerar diagnósticos.

### Inicialização

Em dois terminais, a partir da raiz do projeto:

**Terminal 1 — Backend:**

```bash
cd backend
mvn spring-boot:run
```

**Terminal 2 — Frontend:**

```bash
npm run dev
```

Acesse `http://localhost:5173`. Scripts: `npm run dev`, `npm run build` (tsc + build) e `npm run preview`.

---

## 🧪 Testes Automatizados

O backend possui testes automatizados com **JUnit 5 e AssertJ**, executados pelo Maven e integrados ao pipeline de CI/CD do GitHub Actions.

### Principais suítes

| Suíte | Escopo |
| :--- | :--- |
| `AuthServiceTest` | Cadastro, login, e-mail duplicado, credenciais inválidas e renovação de tokens. |
| `ProfileServiceTest` | Validação de tração, cadastro e atualização de perfis, campos obrigatórios e proteção de contas de demonstração. |
| `FeedServiceTest` | Publicações, regras de acesso, curtidas, comentários, exclusão e paginação. |
| `MatchCalculatorTest` | Compatibilidade por segmentos, faixa de investimento, tração e localização. |
| `FinancialCalculatorTest` | Consumo de caixa, autonomia, projeções, qualidade dos dados e métricas financeiras. |
| `IntelligenceServiceTest` | Validação e persistência do radar competitivo, compatibilidade com relatórios anteriores e resposta alternativa de análise. |

### Executar os testes

A partir da raiz do projeto:

```bash
cd backend
mvn -B test
```

Para executar somente uma suíte:

```bash
mvn -B -Dtest=AuthServiceTest test
mvn -B -Dtest=ProfileServiceTest test
```

Para validar o build completo, incluindo os testes:

```bash
mvn -B verify
```

Os relatórios do Maven Surefire ficam em `backend/target/surefire-reports/`, após a execução dos testes.

---

## 🚀 CI/CD e Deploy

O workflow do **GitHub Actions** roda em pushes e pull requests para `main` e `master`, além de aceitar execução manual. Ele compila o frontend, executa `mvn --batch-mode verify` no backend, disponibiliza os artefatos e os relatórios Surefire e valida o build das duas imagens Docker. Em pushes para `main`, a etapa final registra a prontidão dos artefatos para publicação.

A badge de CI/CD no início deste documento representa o status do workflow na branch `main`. Consulte as execuções e os logs em [GitHub Actions](https://github.com/kiellzz/altura/actions).

O frontend e a API possuem Dockerfiles independentes e configuração para produção. Consulte o passo a passo e o checklist em [`docs/DEPLOY.md`](docs/DEPLOY.md).

---

## 👥 Equipe

Pedro Henrique Maciel • Hugo Dantas • Roberto Alves • Cleybson Teixeira • Ezequiel Borges • Eduardo Soares

*Orientação: Prof. Geraldo Gomes*
