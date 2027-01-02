# Instruções para agentes de código

Este arquivo vale para qualquer agente que trabalhe neste repositório (Codex, Claude Code,
Gemini). O que fazer a seguir está em [docs/roteiro.md](docs/roteiro.md); o desenho de cada parte,
em `docs/superpowers/specs/`; os planos já executados, em `docs/superpowers/plans/`; os dados
publicados, em [docs/modelos-de-dados.md](docs/modelos-de-dados.md).

## O projeto

Coleta dados públicos oficiais (Câmara, Senado, CGU/Portal da Transparência, PNCP, IBGE, Receita
Federal), modela com dbt sobre DuckDB e publica marts em Parquet no Cloudflare R2, para monitorar o
governo e achar inconsistências. O repositório é **público**.

- `coletor/`: CLI `coletor` (Python 3.12, uv). Fontes declaradas em `fontes/*.yaml`; adaptadores em
  `coletor/adaptadores/` (`arquivo`, `api_json`, `api_detalhe`, `webdav_zip`, `tse_zip`). Cada coleta
  arquiva o original no bucket privado do GCS, grava o raw em Parquet no lago local
  (`dados/raw/<órgão>/<recurso>/<partição>/`) e registra em `dados/meta/`.
- `dbt/`: staging (views), intermediate (tabelas, privadas) e marts (Parquet externo, públicos).
  Targets: `prod`, `dev`, `ci` (lago vazio de `dbt/tests/lago_vazio`) e `agente`.
- `site/`: o site público (Vite + React + TypeScript, `site/README.md`), publicado pelo
  Cloudflare Pages, e o contrato dos seus dados (`site/esquemas/`, JSON Schemas;
  `site/exemplos/`). Os modelos `dbt/models/site/` montam os arquivos e o `coletor site` os
  grava em `publico/site/`, que o `coletor publicar` envia ao R2.
- `agente/`: agente investigador L1 (controlador Python + sessões `claude -p` com servidor MCP
  próprio). Recomenda; não decide nem age. Relatórios só para uso interno.
- `.github/workflows/`: `pipeline.yml` (diário: coleta do grupo `diario`, dbt build, publica) e
  `ci.yml`. A base do CNPJ da Receita (grupo `receita`) não roda no GitHub: a Receita bloqueia
  os IPs do Actions, então ela é coletada do computador do mantenedor
  (`scripts/receita_local.ps1`, agendado por `scripts/agendar_receita.ps1`).
- `infra/`: Terraform (bucket, conta de serviço `pipeline` com WIF, orçamento).

## Regras que não se negociam

- **Nunca commitar nem dar push na `main`.** Ela é protegida: só entra por PR com o check `testes`
  verde. Trabalhe num branch (`feat/...`, `fix/...`, `docs/...`).
- **Não fazer sem o ok explícito do usuário, a cada vez:** merge de PR, disparar workflow
  (`gh workflow run`), `terraform apply`, apagar objetos no bucket ou branches remotos, mudar
  secrets, settings ou rulesets do GitHub. O usuário roda o `terraform apply`.
- **Segredos:** nunca no git (`.env*`, `.gcloud/`, chaves). Nunca peça nem receba valores de
  secrets; o usuário os define com `gh secret set`. Não altere a configuração `prod` do gcloud da
  máquina nem as credenciais globais: este projeto usa `CLOUDSDK_CONFIG=.gcloud`.
- **LGPD:**
  - CPF completo nunca vai para um mart público (só a máscara `***.456.789-**`). Todo mart novo
    leva o teste `sem_cpf_completo`; marts com dados cadastrais também `sem_dados_pessoais`
    (endereço, contato, sócio pessoa física).
  - Sócios, endereços, contatos e CPF completo ficam só no lago privado (`raw`, `staging`,
    `intermediate`).
  - Nunca vão para o git: `dados/`, `dados-*/`, `investigacoes/`, `avaliacao/`,
    `.claude/settings.local.json`.
- **Hosts:** o coletor acessa `.gov.br` e `.leg.br` (`SUFIXOS_OFICIAIS` em `coletor/http.py`),
  com exceção autorizada para `tse.jus.br` e seus subdomínios. Outros `.jus.br` continuam
  proibidos; fonte nova fora desses hosts precisa de decisão do usuário.
- **Ações do GitHub fixadas por SHA**, com a versão em comentário (`# v4.4.0`).

## Como trabalhamos

### Modelos e delegação no Codex

O usuário autorizou a delegação automática de tarefas de desenvolvimento conforme esta política.
O coordenador usa GPT-6.1 Sol com esforço `medium` como padrão salvo em `.codex/config.toml`.
Ele classifica as solicitações e delega aos agentes de `.codex/agents/`:

| Agente | Modelo | Esforço | Responsabilidade |
|---|---|---|---|
| `arquiteto` | `gpt-6-astra` | `high` | Arquitetura, specs e revisão crítica |
| `planejador` | `gpt-6.1-sol` | `high` | Planos, diagnóstico complexo e estratégia de testes |
| `desenvolvedor` | `gpt-6.1-sol` | `medium` | Implementação, testes e acompanhamento da CI |
| `manutencao` | `gpt-6-luna` | `medium` | Ajustes pequenos, documentação e tarefas repetitivas |

- Use a delegação quando houver trabalho concreto para o agente; responda perguntas simples
  diretamente, sem criar agentes desnecessários.
- Informe brevemente a escolha. Ao criar um subagente, explicite modelo e esforço, com contexto
  limitado à tarefa, escopo de arquivos e critérios de aceite. Preserve alterações alheias.
- Paralelize somente tarefas independentes. O coordenador integra e confere os resultados.
- Encaminhe decisões críticas sobre históricos, identidade, privacidade, permissões e publicação
  ao `arquiteto`; problemas complexos ao `planejador`. Revisões críticas devem ser independentes
  de quem implementou. Não aumente esforço para `xhigh`, `max` ou `ultra` por padrão.
- Esta política não altera automaticamente o modelo da conversa principal em andamento.
  Se um agente ou modelo não estiver disponível, informe a limitação e use uma alternativa
  disponível, sem alegar que a seleção configurada foi executada.
- Os agentes `investigador` e `validador` têm funções próprias e não substituem os agentes de
  desenvolvimento. As autorizações e restrições das demais seções continuam valendo.

### Fluxo de entrega

1. **Spec** em `docs/superpowers/specs/AAAA-MM-DD-<tema>-design.md`, aprovada pelo usuário.
2. **Protótipo** com dados reais antes do plano (medir volumes, tempos e quantos casos cada regra
   gera; ajustar a spec).
3. **Plano** em `docs/superpowers/plans/`, com tarefas pequenas, testes primeiro e uma **prova de
   mutação** por tarefa (estragar a regra de propósito e ver o teste falhar).
4. **PR** com CI verde; o usuário faz o merge.

Antes de declarar algo pronto, rode e leia a saída de:

```bash
uv run ruff check .
uv run ruff format --check .
uv run pytest -q
```

E o dbt inteiro sobre o lago vazio, como o CI (PowerShell):

```powershell
$env:ELEITORADO_LAGO = "dbt/tests/lago_vazio"; $env:ELEITORADO_PUBLICO = "$env:TEMP\publico-ci"
uv run python scripts/lago_vazio.py
New-Item -ItemType Directory -Force "$env:ELEITORADO_PUBLICO\marts" | Out-Null
uv run dbt build --project-dir dbt --profiles-dir dbt --target ci
```

Se o PR mexe em `site/`, também (em `site/`): `npm ci`, `npm run lint`, `npm run typecheck`,
`npm test` e `npm run build`. O CI roda isso no job `site`.

## Convenções

- Código, comentários, docs, commits e PRs em **português**. Linhas de até 100 colunas (`ruff`).
- Commits no estilo `feat(coletor): ...`, `fix(dbt): ...`, `docs: ...`, `ci: ...`.
- Fonte nova: recurso em `fontes/<órgão>.yaml` (validado por `coletor/manifesto.py`), fonte no
  `dbt/models/staging/fontes.yml`, esquema em `dbt/tests/lago_vazio/esquemas.json` (gere com
  `uv run python scripts/lago_vazio.py --de-lago <lago real>`) e documentação em
  `docs/modelos-de-dados.md`.
- Alerta novo: `marts/alerta_<tema>.sql` com `alerta_id` estável (MD5 da regra e das chaves),
  coluna `regra`, exclusão dos registros marcados com problema de qualidade (`valor_suspeito`,
  `data_emissao_valida = false`), testes `unique`/`not_null` no `alerta_id`, `sem_cpf_completo` e
  um teste unitário do dbt com as bordas da regra.
- Documento (CPF/CNPJ): use as macros de `dbt/macros/documentos.sql` (CNPJ pode ser alfanumérico
  desde 07/2026; compare empresas pela raiz de 8 posições).
- Testes do coletor sem rede: `respx` para HTTP, dublês em `tests/fakes.py`, amostras em
  `tests/amostras.py`. Testes que acessam GCP e fontes reais levam `@pytest.mark.integracao`.
- Mudança no formato de um arquivo do site: altere no mesmo PR o modelo `site_*`, o esquema em
  `site/esquemas/` e os exemplos em `site/exemplos/` (e `site/src/tipos.ts` e as telas que usam o campo).

## Operação: o que já se sabe

- **Pipeline diário** (`pipeline.yml`, 10:30 UTC, mas o GitHub costuma atrasar; limite de 120 min):
  saída **3** = só coletas falharam e o dbt passou, então os marts são publicados mesmo assim (o
  job fica vermelho de propósito). O `coletor publicar` ainda exige o selo
  `<publico>/.dbt-aprovado.json`, que o `coletor pipeline` apaga antes do dbt e só regrava com o
  build verde, e recusa apagar mais de 5 arquivos de `marts/` sem `--permitir-remocoes`: em
  31/10/2026 o disco do runner encheu, o runner perdeu o passo do dbt e o `publicar` subiu um
  build incompleto e apagou 48 marts do bucket.
- **Carga recusada** (status `recusada`): perda de 10% ou mais e de ao menos 20 linhas contra a última
  carga que valeu. A partição anterior fica, a coleta se repete a cada dia e o pipeline sai com 3.
  Aceite só depois de comparar os originais, com `aceitar_queda` no workflow (o usuário dispara) ou
  `coletor coletar ... --aceitar-queda`; `--forcar` não aceita. Recurso de janela móvel leva
  `recusar_queda: false` no manifesto.
- **Disco do runner:** o spill do DuckDB nos modelos de licitação enche o disco; o pipeline
  libera os SDKs que não usa antes de começar e registra `df -h` depois do dbt.
- **Lago no cache do Actions** sempre cifrado com GPG (secret `LAGO_CHAVE`): workflows de PR,
  inclusive de forks, conseguem ler caches da `main`.
- **Estado:** o lago local espelha `raw/`, `meta/` e `estado/` do bucket
  (`coletor estado restaurar|salvar`); o `.duckdb` é descartável. Os históricos por eventos
  (sanções, parlamentares) são o único estado que não se recalcula do raw. Cada partição do raw
  tem um arquivo só; o `restaurar`, que só acrescenta, deixa a carga mais recente do meta quando
  bucket e cache divergem (partição com arquivo que o meta não conhece fica, com aviso).
- **CI:** às vezes um PR não dispara o check `testes`; feche e reabra o PR.
- **Fonte com defeito conhecido:** o ZIP de licitações da CGU de 2018-12 vem truncado na própria
  fonte e falha todo dia (ver o roteiro).
- **Receita:** a base mensal tem 7,6 GB; o adaptador `webdav_zip` recorta em fluxo só as raízes de
  CNPJ que aparecem nos dados (`<lago>/estado/rfb_raizes_interesse.parquet`, gerado pelo dbt no pipeline diário e
  sincronizado com o bucket). O
  servidor da Receita derruba a conexão de IPs do GitHub Actions (diagnóstico de 2026-10-07, PR
  #35), por isso a coleta é local, num lago próprio (`dados-receita/`), e sobe ao bucket com
  `coletor estado salvar --aditivo` (só arquivos novos de `raw/` e `meta/`; nunca apaga nem
  sobrescreve), sempre com o pipeline parado: ele espelha o lago e apagaria o que não conhece.
- **Site:** o `coletor site` roda no passo de publicação do pipeline e ele mesmo roda os modelos
  `site_*` no dbt (fora do `dbt build` do pipeline). Se ele falhar, os marts são publicados mesmo
  assim e o `site/` do R2 fica com os dados da véspera. O `publicar` só
  envia o que mudou (MD5 × ETag), então o site não reenvia milhares de arquivos por dia.
- **Windows:** o desenvolvimento local é em Windows (PowerShell e Git Bash). Use caminhos com `/`
  ou caminhos Windows; caminhos `/c/...` quebram em subprocessos Python. `con`, `prn`, `aux`,
  `nul`, `com1`… são nomes de arquivo reservados (por isso os arquivos do site levam `p_`/`b_`).

## Operação TSE (onda C2)

A autorização de host inclui apenas `tse.jus.br` e subdomínios, não todo `.jus.br`.
`fontes/tse.yaml` pertence exclusivamente ao grupo `tse`, mensal (30 dias): três recursos ×
quatro anos = 12 tarefas. O diário coleta zero TSE e `publicar` sem flag não publica C2.
A candidata exige `pipeline --grupo tse --selecao-tse <JSON>` e publicação exige
`publicar --execucao-tse <ID exato impresso>`, com preparação/vars/artefatos/recibo daquela execução.
Bootstrap privado não é publicação. Não escolher latest ou arquivos por glob nem reaproveitar IDs.

O quinto mart C2, `monitor_tse`, publica somente metadados técnicos vinculados à seleção; sua
identidade de entradas pública `entradas_id` é alias do digest validado, não hash de CPF.
Auditoria financeira PF, evidências de identidade, cruzamentos e descrições ficam privados.
Raízes PJ TSE ampliam interesse de coleta Receita, sem ativar `rfb_fatos()` ou alertas C1.

Não afirmar ativação automática, performance integral medida ou correção do WinError 5 em rename.
Medição pesada e carga/rechecagem real dependem de coordenação com o usuário e término da Receita.
No investigador, `preparo-c2-pendente.json` bloqueia consultas/sessões até novo preparar integral
bem-sucedido; não recomendar apagar a pendência manualmente. Detalhes: docs/modelos-de-dados.md.
