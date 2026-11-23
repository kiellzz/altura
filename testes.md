# RELATÓRIO DE TESTES ALTURA

Este documento consolida os resultados e diagnósticos dos testes automatizados executados na suíte do backend da plataforma **Altura**.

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
