# Alertas por caso: lista, busca e detalhe

**Estado:** aprovada pelo usuário em 2027-01-02. Falta uma conferência manual (seção 10).

Substitui, na spec `2026-10-07-site-publico-design.md`, o arquivo `alertas/<tipo>/<n>.json` (4.2), o
uso do formato comum de alerta nas telas (4.3) e a "Cautela nos alertas" (6). O resto continua
valendo.

As cores, medidas e formatos visuais mudam com `2027-01-02-redesenho-do-site-design.md`, quando
aprovada; a estrutura das telas continua a daqui.

## 1. Problema

O site mostra um cartão por alerta, e os marts geram um alerta por **documento × sanção**. Medido
nos marts publicados em 2027-01-01, já descontando os empenhos e liquidações que o PR #78 retira:

| Tipo | Alertas | Documentos | Casos |
|---|---|---|---|
| `contrato_fornecedor_sancionado` | 25.515 | 16.526 | 5.529 |
| `emenda_favorecido_sancionado` | 13.226 | 6.882 | 2.069 |
| `licitacao_vencedor_sancionado` | 6.075 | 939 | 412 |
| `licitacao_socios_em_comum` | 5.250 | 5.250 | 2.224 |
| `pagamento_empresa_irregular` | 3.415 | 3.415 | 1.000 |
| `empresa_recem_aberta` | 2.698 | 2.698 | 1.499 |
| `cota_fornecedor_sancionado` | 1.065 | 837 | 310 |
| `parlamentar_socio_fornecedor` | 345 | 345 | 345 |
| `cota_documento_invalido` | 73 | 73 | 42 |
| **Total** | **57.662** | **36.965** | **13.430** |

- Um parlamentar tem 1.668 alertas, que são 223 documentos e 6 casos.
- Um par licitação e empresa chega a 174 alertas (itens × sanções).
- `/alertas` tem 500 cartões por página: 239.197 px de altura em 1440 px e 432.008 px em 390 px. O
  primeiro alerta aparece a 1.966 px e a 3.700 px do topo. Cada cartão repete ~110 palavras.
- Não há busca em `/alertas`, e os 20 recentes do início são todos do mesmo tipo.

Os números são uma referência: o primeiro pipeline depois do #78 pode mudá-los.

## 2. Decisões do usuário

| Tema | Decisão |
|---|---|
| Linha da lista | Um **caso**: empresa + parlamentar (ou órgão), por tipo. O fato continua sendo o documento |
| Onde agrupar | Só nos modelos `site_*`. Marts e `alerta_id` não mudam |
| Primeira tela | Busca, filtros e a lista. A explicação dos tipos sai do topo |
| Mistura de tipos | Duas abas, **Parlamentares** (abre nela) e **Contratos e licitações** |
| Filtros | Tipo, nome (parlamentar, empresa ou órgão), casa, partido e UF |
| Ordem | Documento mais recente primeiro |
| Cautela | Frase curta sempre visível; explicação e cautela do tipo ao abrir o caso |
| Abrir um caso | Expande na própria lista, com endereço próprio |
| Alcance da sanção | Só no detalhe de cada sanção, com o texto da CGU, sem interpretação |
| Visual | Tabela densa; a linha do tempo fica dentro do detalhe |
| Telas | `/alertas`, parlamentar, empresa e início usam o mesmo componente |

Por que duas abas: com tudo junto e por data, só 3 dos 200 primeiros casos têm parlamentar, porque
os contratos chegam até 31/12 e as emendas e a cota, até meados do mês.

Por que a linha do tempo não fica na lista: 8.121 dos 13.430 casos têm um só documento, e mais de um
terço não tem nenhum entre 2024 e 2026.

## 3. Conceitos

- **Documento (o fato):** a linha real do mart.
- **Caso:** os documentos do mesmo tipo, com a mesma empresa e a mesma contraparte.
- **Contraparte:** o parlamentar; na falta dele, o autor da emenda; em contratos e licitações, o
  órgão.

| Tipo | Documento | Contraparte |
|---|---|---|
| `cota_*` | `despesa_id` | `parlamentar_id` |
| `emenda_favorecido_sancionado` | `pagamento_linha_id` | `parlamentar_id` ou `autor_codigo` |
| `contrato_fornecedor_sancionado` | `contrato_id` | órgão |
| `licitacao_vencedor_sancionado` | `licitacao_id` | órgão |
| `licitacao_socios_em_comum` | `licitacao_id` | órgão (a empresa é o par, sem ordem) |
| `pagamento_empresa_irregular`, `empresa_recem_aberta` | `fato_id` | conforme a `origem` |
| `parlamentar_socio_fornecedor` | o próprio alerta | `parlamentar_id` |

- O `documento_codigo` da emenda não serve de chave: 6.547 códigos cobrem 6.882 pagamentos, e há
  ordens bancárias com mais de uma linha.
- Os alertas de empresa irregular e recém-aberta não trazem órgão nem autor. O modelo os busca em
  `fct_contrato_federal` e `fct_emenda_pagamento`, pelo `fato_id`.
- **`caso_id`:** os 12 primeiros caracteres do MD5 de tipo, contraparte e raiz(es) do CNPJ, com
  prefixo fixo. Sem raiz, entra o documento mascarado com o nome do fornecedor. Não houve colisão
  nos dados atuais; um teste `unique` a detecta.
- O órgão entra pelo nome normalizado (maiúsculas, sem acento). Se ele mudar de nome na fonte, o
  caso vira outro e o link antigo cai na mensagem da seção 7.
- **Aba:** contratos, licitações e fatos de `origem = 'contrato'` vão para `orgaos`; o resto, para
  `parlamentares`. Hoje são 4.345 e 9.085 casos.

## 4. Dados

### 4.1 Modelos

- `site_alertas` continua com uma linha por alerta e ganha colunas: `caso_id`, `aba`,
  `origem`, `documento_id`, `url_documento`, `autor_codigo`, `orgao_nome`, `sancao_id`, os campos da
  sanção e o início do período que gerou o alerta (`data_situacao` ou `data_abertura`).
- `site_casos` (novo): uma linha por `caso_id`, com documentos distintos, sanções distintas, valor,
  data mais recente e se há correspondência fraca.
- `site_arquivos_casos` (novo): monta os arquivos abaixo.
- Todos só leem marts e seeds e levam os testes `sem_cpf_completo` e `sem_dados_pessoais`.

**Valor do caso:** soma de um valor por documento, nunca por alerta. Fica nulo quando nenhum
documento tem valor (licitações e sociedades).

### 4.2 Arquivos novos

| Caminho | Conteúdo | Medido (JSON / gzip) |
|---|---|---|
| `casos/indice-parlamentares.json` | Índice da aba | 561 KB / 136 KB |
| `casos/indice-orgaos.json` | Índice da aba | 874 KB / 217 KB |
| `casos/detalhe/<xx>.json` | Casos cujo `caso_id` começa por `<xx>` (256 arquivos) | maior: 198 KB / 49 KB |

**Índice**, em colunas, para caber no limite e para o `coletor site` não confundir um `caso_id` com
CPF (ele ignora chaves terminadas em `_id`):

```json
{
  "esquema": 1, "aba": "parlamentares", "total": 2, "tipos": ["cota_…", "emenda_…"],
  "parlamentares": [
    {"parlamentar_id": "camara:1", "nome": "…", "casa": "camara", "partido": "X", "uf": "SP"}
  ],
  "orgaos": [],
  "empresas": [{"raiz": "11222333", "nome": "…"}],
  "casos": {
    "caso_id": ["a1…", "b2…"], "tipo": [0, 1], "parlamentar": [0, 0], "orgao": [null, null],
    "empresa": [0, 0], "empresa_2": [null, null], "documentos": [7, 1], "sancoes": [2, 0],
    "valor": [100.0, null], "data": ["2026-12-01", "2026-11-03"], "fraca": [false, false]
  }
}
```

- As colunas de `casos` têm o mesmo tamanho; `tipo`, `parlamentar`, `orgao`, `empresa` e
  `empresa_2` são posições nas listas. O JSON Schema não expressa isso: o `coletor site` confere as
  duas coisas.
- Autor de emenda sem parlamentar identificado (bancada, comissão, homônimo) entra em
  `parlamentares` com `parlamentar_id`, `casa`, `partido` e `uf` nulos. São 755 casos de 81 nomes.
- Em 22 casos a fonte não traz nem o autor da emenda: `parlamentar` é nulo também no índice.

**Detalhe:** objeto por `caso_id` com `documentos` e `sancoes`.

- Documento: `documento_id`, `origem`, `data`, `valor`, `url`, `correspondencia`, `periodo_inicio`,
  `descricao` (a frase do alerta, só nos tipos sem sanção) e `alertas`, uma lista de
  pares `alerta_id` e `sancao_id` (nulo nos tipos sem sanção).
- Sanção: `sancao_id`, `cadastro`, `categoria`, `orgao`, `inicio`, `fim`, `alcance`.
- A `regra` e os textos do tipo vêm do `resumo.json`: `alerta_tipos` ganha `regra`, `casos` e
  `documentos`.

### 4.3 Arquivos que mudam

- `parlamentar/*.json` e `empresa/*.json` ganham `casos` (`total` e até 200 itens, com os campos do
  índice por extenso). Hoje o máximo é 47 casos por parlamentar; só uma empresa passa de 200 (224).
- `resumo.json` ganha `casos_recentes`: 10 casos da aba Parlamentares, sem correspondência fraca e
  com data até hoje.
- `alertas`, `alertas_recentes` e `alertas/<tipo>/<n>.json` saem na última etapa da seção 9.

### 4.4 Limites

Valem os atuais: 2 MB por arquivo e 500 KB em gzip. O `coletor site` passa a avisar em 80% do
limite, porque estourá-lo impede a atualização do site inteiro. O índice de órgãos usa 44% e 43%. Cinco
arquivos já passam de 80% por causa de dados anteriores a esta spec: um bloco da busca de empresas
(87%) e quatro blocos de empresa (80% a 88%, dos quais ~4 pontos são dos casos). A limpeza da seção 9
devolve espaço aos de empresa.

## 5. Tela de alertas

Do topo para baixo:

1. Título e quantidade de casos do filtro atual. Não mostra um total de documentos: o mesmo
   documento pode estar em casos de tipos diferentes.
2. Abas. Com busca ativa, as duas mostram quantos casos encontraram; no celular, sem busca, só o
   nome.
3. Campo de busca e filtros. Casa, partido e UF só na aba Parlamentares. No celular, os filtros
   ficam num painel aberto por "Filtros", com a quantidade de filtros ativos.
4. Faixa de cautela, que continua visível na rolagem.
5. Lista, com 40 casos e "Mostrar mais 40".

**Linha em 1440 px:** empresa, parlamentar ou órgão (com partido, UF e casa), tipo, documentos,
valor somado e data mais recente. **Em 390 px:** as mesmas informações em duas colunas, sem rolagem
lateral.

**Busca:** sem acento e sem diferença de maiúsculas; todas as palavras digitadas precisam aparecer
em algum dos nomes ou na raiz do CNPJ. Um CNPJ completo vira a raiz. Baixa o índice da outra aba só
quando há busca.

**Partido** é um filtro, não um placar: nenhuma tela mostra contagem ou ranking por partido.

**Endereço:** `/alertas?aba=&tipo=&q=&casa=&partido=&uf=&caso=`. A digitação troca a entrada do
histórico; aba, filtro e caso criam uma nova. Links antigos (`?tipo=X&pagina=N`) abrem a aba do
tipo, ou Parlamentares se o tipo existe nas duas, e ignoram a página.

**Nomes em maiúsculas** são exibidos como "Ministerio da Saude", com siglas preservadas. É só
exibição: busca e dados usam o original. Não se acrescentam acentos.

### 5.1 Detalhe do caso

1. **Linha do tempo:** uma barra por período que gerou o alerta (sanção em vigor, empresa irregular
   ou aberta) e uma marca por documento. O eixo vai do primeiro ao último, com pelo menos 12 meses.
   Mostra **todas** as sanções (hoje o máximo é 15). Não aparece em documento inválido, sócios em
   comum e parlamentar sócio.
2. **Documentos:** data, valor, sanções aplicáveis ("sanções 3 a 15") e link. Mostra 6 (4 no
   celular) e "Mostrar mais 50".
3. **Sanções:** órgão, categoria e cadastro, vigência e alcance. Mostra 3 (2 no celular); um botão
   abre todas as demais, e o título traz sempre o total.
4. **O que é, Cuidado e Regra** do tipo, mais o aviso de correspondência quando houver.
5. **Links:** parlamentar, empresa(s), copiar o link do caso e a data dos dados.

As listas são o equivalente em texto da linha do tempo. Barras em `#686868` (3,2:1 sobre o cartão) e
marcas em âmbar, que o `DESIGN.md` permite em marcações pequenas.

### 5.2 Cautela

- Faixa: "Cada caso é um indício a verificar, não uma acusação." Em 390 px: "Indício a verificar,
  não acusação." Fica no topo da lista nas quatro telas.
- Correspondência fraca deixa de ser um grupo separado. A linha mostra "Correspondência fraca" em
  texto, e o detalhe explica o motivo e marca os documentos atingidos (450 casos, 387 deles só com
  documentos assim).
- "Como cada alerta é gerado" vai para o fim de `/alertas`, com link a partir da faixa.

### 5.3 Fonte oficial

Todo documento tem link. Sem endereço exato, vale a página de consulta de hoje (`fontes.ts`).

| Documento | Link | Situação |
|---|---|---|
| Contrato do PNCP | `pncp.gov.br/app/contratos/<cnpj>/<ano>/<sequencial>` | Chave conferida na API em 2 contratos |
| Cota da Câmara | `url_documento` (PDF da nota ou página da nota eletrônica) | Existe em 3.916 dos 5.466 documentos de cota |
| Pagamento de emenda | `portaldatransparencia.gov.br/despesas/pagamento/<código>` | **A conferir** num navegador |
| Cota do Senado, contrato e licitação da CGU | Página de consulta | Como hoje |

O Portal da Transparência bloqueia acesso automático. Alguém precisa abrir 5 pagamentos à mão antes
de adotar o endereço; se falharem, fica a página de consulta.

## 6. Outras telas

- **Parlamentar e empresa:** a mesma lista, sem abas e sem a coluna da própria pessoa ou empresa.
  Com mais de 10 casos, ganha busca e filtro de tipo. Acima de 200, link para `/alertas` já
  filtrado.
- **Início:** os 10 casos de `casos_recentes`, com link para `/alertas`.

## 7. Casos de borda

| Situação | Comportamento |
|---|---|
| Nenhum resultado | Mensagem, botão para limpar os filtros e a quantidade na outra aba |
| `caso` que não existe mais | A lista abre normalmente, com o aviso "Este caso não está mais nos dados" |
| `caso` fora dos 40 primeiros, ou escondido pelos filtros do endereço | Aparece aberto no topo |
| Falha ao baixar o detalhe | Erro com "Tentar de novo" dentro do caso; a lista continua usável |
| Fornecedor pessoa física | CPF mascarado, sem link de empresa |
| Fornecedor sem nome | "Fornecedor sem nome" |
| Sem valor / valor zero | "Sem valor na fonte" / "R$ 0,00" |
| Documento com data futura | Não conta para a ordem; aparece marcado no detalhe |
| Empresa com vários nomes nas notas | Razão social da Receita; sem ela, o nome mais recente |
| Sanção sem data final | "sem data final"; a barra vai até a data dos dados |
| Dois períodos de irregularidade no mesmo caso | Uma barra para cada |

## 8. Critérios de aceite

**Dados**, conferidos por testes no dbt e no `coletor site`:

- O conjunto de `alerta_id` em `casos/detalhe/` é igual ao de `site_alertas`: nenhum some, nenhum se
  repete.
- Cada par documento e sanção do mart está no detalhe.
- O valor do caso é igual à soma de um valor por documento.
- `git diff` sem mudança em `dbt/models/marts/`.
- Todos os arquivos dentro dos limites e dos esquemas, sem CPF completo.

**Tela**, medidos com os dados publicados e comparados com a seção 1:

| Medida | 1440 × 900 | 390 × 844 | Protótipo |
|---|---|---|---|
| Topo do primeiro caso | até 400 px | até 320 px | 387 / 298 px |
| Casos inteiros na primeira tela | 7 ou mais | 4 ou mais | 7 / 5 |
| Altura inicial da lista, 40 casos | até 4.000 px | até 6.500 px | 3.152 / 4.738 px |
| Rolagem lateral | nenhuma | nenhuma | nenhuma |

- Dados baixados para a primeira tela: até 250 KB em gzip. Abrir um caso: até 100 KB.
- Filtrar a maior aba leva até 100 ms num computador e até 300 ms com a CPU 4 vezes mais lenta. O
  protótipo levou de 11 a 18 ms no computador; em celular não foi medido.
- Textos de explicação e cautela do tipo: nenhum na lista fechada, um conjunto por caso aberto.
- Teclado: aba, filtros, abrir e fechar. O foco fica no caso ao abrir e vai para o primeiro item
  novo em "Mostrar mais". A quantidade de resultados é anunciada ao leitor de tela.
- Contraste AA; alvos de toque de 44 px, exceto links no meio de texto.

## 9. Entrega e verificação

O site e os dados são publicados em momentos diferentes: o Cloudflare publica no merge, e os dados
só mudam no pipeline seguinte. Por isso são três PRs, sem subir o número do esquema:

1. **Dados:** arquivos novos e campos opcionais, mantendo os antigos. Depois do pipeline, conferir
   os arquivos no R2.
2. **Site:** as quatro telas passam a ler os casos. Os campos antigos viram opcionais no esquema.
3. **Limpeza:** o pipeline deixa de gerar os campos antigos e `alertas/<tipo>/<n>.json`.

Se o site chegar antes dos dados, as telas mostram o aviso de dados indisponíveis, não uma lista
vazia.

**De ponta a ponta:**

1. dbt no lago vazio, `coletor site`, pytest, `ruff` e os comandos de `site/` do `AGENTS.md`.
2. Testes unitários do dbt: duas sanções num documento; dois documentos no mesmo caso; a mesma
   empresa com dois parlamentares; par de sócios em ordem trocada; emenda sem parlamentar;
   correspondência mista.
3. Prova de mutação por tarefa. Entre elas: agrupar por `documento_codigo`, somar valor por alerta,
   descartar uma sanção e trocar a aba de uma `origem`.
4. Com os dados publicados, um roteiro no Chrome em 1440 e 390 px mede a tabela da seção 8 e
   percorre: buscar um parlamentar, abrir um caso, copiar o link, abri-lo em outra aba, voltar.
5. Conferência manual: 5 casos de cada tipo contra os marts e um link oficial de cada linha de 5.3.
   Testar também Safari, Firefox e um leitor de tela.

## 10. Propostas aprovadas com a spec

1. **Link direto para o PDF da nota** da Câmara, sem copiar o arquivo. É publicação oficial, mas a
   nota pode trazer dados de terceiros.
2. **"Caso"** é a palavra usada nas telas.
3. **Nomes em maiúsculas** convertidos só na exibição.
4. **Início com 10 casos da aba Parlamentares**, em vez de 20 alertas de qualquer tipo.
5. **Barra de "empresa irregular" e "empresa aberta"** na linha do tempo, além das sanções.

**Pendente:** o endereço dos pagamentos no Portal da Transparência depende da conferência de 5.3.
Até lá, vale a página de consulta.

## 11. Fora

- Mart público de casos, mudança em regra de alerta ou em `alerta_id`.
- Filtro por período, valor ou alcance da sanção; ordenação escolhida pela pessoa; exportar CSV.
- Julgar se a sanção alcançava o órgão do contrato: o site mostra o texto da CGU.
- Página própria por caso e indexação em buscadores.
- Juntar num só caso tipos diferentes da mesma empresa e parlamentar (119 pares hoje).
