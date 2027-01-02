# eleitorado

Repositório de dados públicos dos portais de transparência, para monitorar o governo e as ações
públicas. O pipeline roda no GitHub Actions com DuckDB; os dados privados ficam no Cloud Storage
(São Paulo) e os marts são publicados em Parquet no Cloudflare R2. Desenho em
`docs/superpowers/specs/`; planos em `docs/superpowers/plans/`.

## Coletor (onda A)

Fontes declaradas em `fontes/*.yaml`: deputados e CEAP (Câmara), senadores e CEAPS (Senado),
CEIS e CNEP (CGU), municípios (IBGE). Cada coleta guarda o original no GCS (`originais/…`,
imutável), grava o raw em Parquet no lago local (`dados/raw/<órgão>/<recurso>/<partição>/`) e
registra tudo em `dados/meta/`. O lago local espelha `raw/`, `meta/` e `estado/` do bucket.
Onda B1: emendas parlamentares (emendas, convênios, favorecidos e documentos de despesa), contratos do Executivo federal (2013 em diante) e licitações (2013 a abril de 2024), do Portal da Transparência.
Onda B2: contratos do PNCP (todas as esferas no lago privado; o Executivo federal é unificado aos contratos do Portal no `fct_contrato_federal`).


### Configuração local

1. `uv sync`
2. Copie `.env.exemplo` para `.env` e ajuste o projeto e o bucket. O gcloud deste projeto fica
   isolado em `.gcloud/` (variável `CLOUDSDK_CONFIG`) e não altera outras configurações da
   máquina.
3. No PowerShell, `. .\scripts\ambiente.ps1` carrega o `.env` para usar `gcloud` e `terraform`.

### Comandos

```bash
uv run --env-file .env coletor estado restaurar            # traz o lago do bucket (dev/)
uv run --env-file .env coletor fontes                      # recursos e última coleta
uv run --env-file .env coletor executar                    # coleta o que está vencido
uv run --env-file .env coletor coletar camara.ceap --de 2020
uv run --env-file .env coletor --target dev pipeline       # coleta + dbt build
uv run --env-file .env coletor estado salvar               # devolve o lago ao bucket
```

Em dev, tudo no bucket fica sob `dev/`. O pipeline de produção só roda no GitHub Actions.

### Testes

```bash
uv run pytest                                     # unitários
uv run --env-file .env pytest -m integracao       # contra o GCS e as fontes, só em dev
```

### Infraestrutura

`infra/` (Terraform): bucket `<projeto>-dados`, contas de serviço e a autenticação do GitHub (WIF).

```powershell
terraform -chdir=infra init "-backend-config=bucket=$($env:ELEITORADO_PROJETO)-tfstate" "-backend-config=prefix=infra"
terraform -chdir=infra apply "-var=projeto=$env:ELEITORADO_PROJETO" "-var=conta_faturamento=<conta>"
```

## Modelagem (dbt)

Documentação completa dos dados publicados (cada mart, coluna, regra e como acessar):
[docs/modelos-de-dados.md](docs/modelos-de-dados.md).

- DuckDB: `dbt/profiles.yml` tem um arquivo `.duckdb` por target (`dev`, `prod`, `ci`), dentro de
  `ELEITORADO_LAGO`. O arquivo é descartável: os históricos são restaurados de Parquet
  (`estado/historicos/`) antes de cada execução.
- Camadas: `staging` (views sobre o raw em Parquet), `intermediate` (cota unificada e históricos
  por eventos) e `marts` (Parquet em `ELEITORADO_PUBLICO/marts`, o que vai para o bucket público).
- Rodar um modelo: `uv run --env-file .env dbt build --project-dir dbt --profiles-dir dbt --target dev --select <modelo>`
  (crie antes `dados/publico/marts`; o `coletor pipeline` faz isso sozinho).
- LGPD: CPF completo só até `intermediate`. Nos marts, todo CPF sai mascarado (`***.456.789-**`),
  inclusive dentro de nomes; o teste `sem_cpf_completo` roda em todos os marts.
- Históricos (`int_cgu__sancoes_eventos`, `int_parlamentares__eventos`) são permanentes: o raw só
  guarda 60 dias de snapshots, e um `--full-refresh` comum é ignorado nesses modelos. Para
  refazê-los a partir dos originais: `coletor reconstruir` (depois de um `pipeline`).
- CI: o dbt roda sobre `dbt/tests/lago_vazio` (Parquets sem linhas, só com os esquemas). Quando
  uma fonte mudar de colunas, regere com `uv run python scripts/lago_vazio.py dados`.
- Alertas são indícios para investigar, não constatações: a cota reembolsa gastos do parlamentar
  (não é contratação pública) e só aparecem sanções vistas desde a primeira coleta.

## Agente investigador (L1)

Agente que investiga os dados por conta própria, valida o que encontra com um validador
independente (e pesquisa na web) e gera relatórios HTML. É L1: recomenda, não decide nem age.
Desenho em `docs/superpowers/specs/2026-10-06-agente-investigador-design.md`.

- **Motor:** Claude Code local (`claude -p`), pela assinatura de quem roda; nenhuma chave de API.
- **Dados:** `uv run agente preparar` copia o lago de produção para `dados-agente/` (cerca de 4 GB,
  com CPF completo: nunca vai para o git) e roda o dbt no target `agente`.
- **Investigar:** `uv run agente investigar` (livre, ou retoma a pausada) ou
  `uv run agente investigar --tema "emendas pagas a empresas sancionadas no PI"`. Relatórios,
  diários e caderno de casos ficam em `investigacoes/` (fora do git); `investigacoes/index.html`
  lista tudo.
- **Agendar:** `.\agente\agendar.ps1` registra a execução semanal no Agendador do Windows (segunda,
  09:00; parâmetros `-Dia` e `-Hora`).
- **Avaliar:** `uv run agente avaliar` roda o agente sobre casos plantados (consome a assinatura);
  rode ao mudar as instruções em `.claude/agents/`.
- **Travas:** o agente só tem as ferramentas do servidor MCP (`agente/servidor.py`: consultas
  `SELECT` num DuckDB só de leitura, caderno, registro de achados), `WebSearch` e `WebFetch`; não
  tem shell nem acesso a arquivos. Um hook bloqueia buscas na web com CPF.

## Operação

- **Execução diária:** `.github/workflows/pipeline.yml`, às 07:30 (Brasília): restaura o lago (cache
  do Actions ou bucket), coleta, roda o `dbt build`, salva o estado no bucket e publica marts e
  linhagem no R2. Uma falha em qualquer passo gera e-mail do GitHub.
- **Carga recusada:** se um arquivo vem com 10% ou mais (e ao menos 20) linhas a menos que o anterior,
  o coletor mantém os dados anteriores, arquiva o original e tenta de novo no dia seguinte; o job
  termina vermelho, mas os marts são publicados. Se a queda for real, dispare o workflow à mão com
  `aceitar_queda` preenchido, como `camara.ceap:2026` (`<recurso>` ou `<recurso>:<competência>`).
- **Primeira carga:** dispare o workflow à mão com `reconstruir` marcado.
- **Público:** `manifesto.json`, `marts/` e `linhagem/index.html` no bucket R2, em
  <https://pub-e140b10136c94c9eb7cdb0a31fe603f3.r2.dev> (endereço `r2.dev`, até haver domínio próprio). Os arquivos são
  enviados antes do manifesto; quem lê o manifesto sempre vê um conjunto completo. Os arquivos do
  site público ficam em `site/` (ver `docs/modelos-de-dados.md`).
- **Recuperação:** objetos sobrescritos ou apagados no bucket privado ficam 30 dias na exclusão
  reversível; `coletor reconstruir` refaz os históricos a partir dos originais.
- **Infraestrutura:** só o bucket privado (GCS), a conta `pipeline` com WIF e o orçamento no GCP;
  o BigQuery e o Cloud Run foram desligados na virada de 2026-10-06 (`scripts/virada.py` copiou
  `paralelo/` para a raiz do bucket).

### Cloudflare R2 (configuração única)

1. No painel da Cloudflare, crie o bucket `eleitorado-publico` e ative o acesso público pelo
   endereço `r2.dev` (até haver um domínio próprio).
2. Crie um token de API do R2 com permissão "Object Read & Write" só nesse bucket.
3. No GitHub: secrets `R2_CONTA` (id da conta), `R2_CHAVE_ID` e `R2_SEGREDO`; variável
   `R2_BUCKET=eleitorado-publico`. Use `gh secret set <nome>`, que lê o valor sem ecoar.
