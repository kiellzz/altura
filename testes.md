# RELATÓRIO DE TESTES ALTURA

Este documento consolida os resultados e diagnósticos dos testes automatizados executados na suíte do backend da plataforma **Altura**.

## Primeira rodada

O registro original abrange autenticação, perfis, feed de tração e cálculo de compatibilidade. O [resultado da segunda rodada](#segunda-rodada) está ao final do documento.

---

## TESTES DE AUTENTICAÇÃO

# Resumo dos Resultados do Teste (`AuthServiceTest`)

- **Status Geral:** ❌ **1 Falha** (5 passaram, 1 falhou)
- **Tempo de Execução:** 0,93 segundos
- **Ambiente:** Java 17 / JUnit 5

---

### Testes Aprovados (5/6)
- **Fluxo completo de autenticação:** Cadastro, login e renovação de token funcionam corretamente.
- **E-mail duplicado:** Bloqueado com aviso de conflito.
- **Senha incorreta:** Login rejeitado com erro apropriado.
- **E-mail inexistente:** Login rejeitado com erro apropriado.
- **Token expirado:** Renovação de sessão bloqueada corretamente.

---

### Teste Reprovado (1/6)
- **Cadastro com dados inválidos (e-mail em branco):**
  - **O que aconteceu:** Ao receber um cadastro sem e-mail, o sistema tentou recortar o texto antes do `@` para gerar um nome padrão, causando um erro interno do Java por tentar acessar uma posição de texto inexistente.
  - **O que era esperado:** Que o sistema rejeitasse a operação com uma mensagem de erro de validação da própria aplicação.

---

### Recomendação
Adicionar uma checagem simples no cadastro para validar se o e-mail foi preenchido e possui formato válido antes de manipular o texto, devolvendo uma resposta de requisição inválida.

---

## TESTES DE PERFIL

# Resumo dos Resultados do Teste (`ProfileServiceTest`)

- **Status Geral:** ❌ **2 Falhas** (4 passaram, 2 falharam)
- **Tempo de Execução:** 0,27 segundos
- **Ambiente:** Java 17 / JUnit 5

---

### Testes Aprovados (4/6)
- **Validação de período de tração:** Rejeita métricas com mais de 12 meses corretamente.
- **Sinal real de tração:** Rejeita perfis sem indicadores válidos (receita, clientes, etc.).
- **Cadastro de startup válido (PER-03):** Persiste com sucesso os dados de perfil e tração.
- **Atualização de perfil (PER-04):** Sobrescreve e atualiza os dados existentes corretamente.

---

### Testes Reprovados (2/6)

1. **`savesValidInvestorProfile` (PER-05) — Erro de Validação de Imagem**
   - **O que aconteceu:** O teste gerou dados automáticos de investidor contendo uma imagem fictícia que não atende às regras de formato (JPG, PNG, WebP) ou limite de tamanho (500 KB) do serviço.
   - **Causa:** Falha na validação da imagem de perfil (`validateProfileImage`).

2. **`rejectsStartupWithInvalidRequiredFields` (PER-06) — Falta de Validação na Camada de Serviço**
   - **O que aconteceu:** O teste enviou um perfil com o nome da startup em branco esperando que o serviço rejeitasse com erro, mas o método executou sem lançar nenhuma exceção.
   - **Causa:** A checagem de campos obrigatórios estava delegada apenas à camada Web/Controller (anotações de Bean Validation), sem validação defensiva interna dentro do `ProfileService`.

---

## TESTES DO FEED DE TRAÇÃO

# Resumo dos Resultados do Teste (`FeedServiceTest`)

- **Status Geral:** ✅ **100% de Sucesso (BUILD SUCCESS)**
- **Total de Testes:** 8 executados (8 passaram, 0 falhas, 0 erros)
- **Tempo de Execução:** 0,25 segundos
- **Ambiente:** Java 17 / JUnit 5

---

### Correção Aplicada
Adicionado o método `addComment` em `FeedService.java` delegando para `comment(...)`, garantindo compatibilidade total com o teste e mantendo o contrato já utilizado pelo controlador web.

---

### Testes Aprovados (8/8)
- **`requiresMetricLabelAndValueTogether`:** Rejeita publicação de métrica sem informar rótulo e valor conjuntamente.
- **`limitsFeedPageSizeToFifty`:** Garante o limite máximo de 50 itens por página na listagem do feed.
- **`preventsDeletingAnotherAuthorsPost`:** Impede que um usuário exclua publicação pertencente a outro autor.
- **`preventsInvestorFromPublishing`:** Bloqueia publicação no feed caso o usuário logado seja investidor (apenas startups podem publicar).
- **`likesAnExistingPost` (FEED-05):** Registra curtida em publicação existente com sucesso.
- **`unlikesAnExistingPost` (FEED-06):** Remove a curtida quando o usuário interage uma segunda vez.
- **`addsCommentToExistingPost` (FEED-07):** Registra comentário em publicação existente com sucesso.
- **`deletesOwnPost` (FEED-08):** Permite que o próprio autor da publicação realize sua exclusão.

---

## TESTES DO CÁLCULO DE COMPATIBLIDADE DE MATCH

# Resumo dos Resultados do Teste (`MatchCalculatorTest`)

- **Status Geral:** ✅ **100% de Sucesso (BUILD SUCCESS)**
- **Total de Testes:** 7 executados (7 passaram, 0 falhas, 0 erros)
- **Tempo de Execução:** 0,26 segundos
- **Ambiente:** Java 17 / JUnit 5

---

### Testes Aprovados (7/7)
- **Alinhamento total (100%):** Atribui pontuação máxima (segmentos: 35, investimento: 30, tração: 25, localização: 10) quando todos os critérios coincidem.
- **Nenhum critério atendido (0%):** Retorna zero e motivos negativos quando não há compatibilidade em nenhum fator.
- **Compatibilidade parcial (MATCH-03):** Calcula pontuação intermediária correta para cruzamento parcial de critérios.
- **Ticket fora da faixa (MATCH-04):** Zera os pontos de investimento quando a rodada não se enquadra na faixa do investidor.
- **Sobreposição parcial de segmentos (MATCH-05):** Atribui pontuação proporcional quando há interseção parcial de setores de atuação.
- **Localização em estados diferentes (MATCH-06):** Zera os pontos de localização quando startup e investidor são de estados distintos.
- **Ausência de dados de tração (MATCH-07):** Zera os pontos de tração quando a startup não apresenta métricas informadas.

---

## Segunda rodada

Em **30/11/2026**, as seis suítes do backend passaram. O Maven encerrou com `BUILD SUCCESS` e empacotou o JAR da API. Foram **41 testes aprovados**, com zero falhas, erros ou testes ignorados.

- **Revisão testada** — `b905fe0` na branch `main`.
- **Ambiente** — Windows 11, Java 17.0.20.1, Maven 3.9.11 e JUnit 5.
- **Tempo total** — 43,509 s, incluindo testes e empacotamento.

| Suíte | Aprovados | Tempo | Cobertura |
| --- | ---: | ---: | --- |
| `AuthServiceTest` | 6 | 1,768 s | Cadastro, login, validação de e-mail e renovação de sessão. |
| `ProfileServiceTest` | 7 | 0,093 s | Tração, cadastro e edição de perfis, validação de campos e proteção de contas de demonstração. |
| `FeedServiceTest` | 8 | 0,055 s | Regras de publicação, paginação, curtidas, comentários e exclusão. |
| `MatchCalculatorTest` | 7 | 0,124 s | Compatibilidade por segmentos, faixa de investimento, tração e localização. |
| `FinancialCalculatorTest` | 7 | 0,084 s | Consumo e autonomia de caixa, projeções, qualidade dos dados e indicadores financeiros. |
| `IntelligenceServiceTest` | 6 | 2,962 s | Radar competitivo, validação de sugestões e compatibilidade com relatórios anteriores. |
| **Total** | **41** | | |

### Revalidação das falhas da primeira rodada

- `rejectsRegistrationWithInvalidData` confirmou que e-mails vazios ou inválidos são rejeitados com HTTP 400 na camada de serviço.
- `savesValidInvestorProfile` confirmou que o serviço encaminha os dados válidos do investidor ao repositório.
- `rejectsStartupWithInvalidRequiredFields` confirmou que nomes inválidos são rejeitados com HTTP 400 antes da persistência.

O feed e o cálculo de compatibilidade continuaram aprovados. A segunda rodada também registrou os resultados do cálculo financeiro e do serviço da Altura Intelligence, com o Gemini simulado nos testes.

### Execução e evidências

Na pasta `backend`, a verificação foi executada offline com o Maven 3.9.11, o cache local e o agente Byte Buddy carregado na JVM de testes.

```powershell
$maven = 'C:\Program Files\Apache\Maven\apache-maven-3.9.11\bin\mvn.cmd'
& $maven -B -o verify '-Dmaven.repo.local=.m2repo' '-DargLine=-javaagent:.m2repo/net/bytebuddy/byte-buddy-agent/1.14.19/byte-buddy-agent-1.14.19.jar'
```

O Maven Surefire gravou os relatórios em `backend/target/surefire-reports/`. O escopo desta rodada foi a suíte unitária do backend e o empacotamento da API.
