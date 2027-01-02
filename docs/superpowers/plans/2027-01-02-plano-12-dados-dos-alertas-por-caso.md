# Plano 12: dados dos alertas por caso

**Objetivo:** o `coletor site` passa a gerar o índice e o detalhe dos casos, e os arquivos de
parlamentar, empresa e resumo ganham os casos. Os arquivos e campos atuais continuam, porque o site no
ar ainda os lê.

**Spec:** `docs/superpowers/specs/2027-01-02-alertas-por-caso-design.md` (seções 3, 4, 8 e a primeira
entrega da 9). As telas e a limpeza ficam para os planos seguintes.

**Branch:** `feat/alertas-por-caso-dados`.

## Regras

- Os modelos `site_*` leem só marts e seeds. Nada muda em `dbt/models/marts/`.
- `esquema` continua 1: tudo o que entra é arquivo novo ou campo opcional.
- Limites de 2 MB e 500 KB em gzip por arquivo.
- Cada tarefa começa pelo teste e termina com uma mutação que o teste precisa pegar.

## Tarefas

- [x] **1. Contrato.** Esquemas `casos-indice` e `casos-detalhe`, `caso` e `casos` em `comum`, campos
  opcionais em `parlamentar`, `empresa` e `resumo`, exemplos e `tipos.ts`.
  Mutação: campo a mais num caso do exemplo.
- [x] **2. `site_alertas`.** Colunas do documento, da contraparte, da sanção e do período, `aba` e
  `caso_id`. Testes unitários: origem de contrato na outra aba, órgão e autor buscados nos fatos, par
  de sócios em ordem trocada, fornecedor sem CNPJ.
  Mutações: trocar a aba de uma `origem`; tirar a ordem do par; agrupar a emenda por
  `documento_codigo`.
- [x] **3. `site_casos`.** Testes unitários: duas sanções num documento, dois documentos num caso, a
  mesma empresa com dois parlamentares, correspondência mista, data futura.
  Mutações: somar por alerta; contar data futura.
- [x] **4. `site_arquivos_casos`.** Índice em colunas e detalhe em 256 blocos. Teste de dados
  `site_casos_reconciliacao`: os pares alerta e sanção do detalhe são os de `site_alertas`.
  Mutação: descartar uma sanção.
- [x] **5. Parlamentar, empresa e resumo.** Campo `casos`, `casos_recentes` e os totais por tipo.
  Mutações: caso de sócios em só uma das empresas; correspondência fraca no início.
- [x] **6. `coletor site`.** Tipos novos, conferência das colunas do índice e aviso em 80% do limite.
  Mutação: aceitar posição fora da lista.
- [x] **7. Medição.** Rodar os modelos sobre os marts publicados; conferir a seção 8 da spec e refazer
  as contagens da seção 1.
- [x] **8. Documentação e PR.** `docs/modelos-de-dados.md`, ajustes da spec e roteiro.

## Resultado da medição (marts publicados em 2027-01-01)

- 57.662 alertas, 36.965 documentos e 13.430 casos; reconciliação sem nenhuma diferença.
- Os modelos novos levam menos de 1 s. O `coletor site` leva ~22 s a mais para validar e gravar os
  casos.
- Índices: 874 KB (217 KB em gzip) e 561 KB (136 KB). Detalhe: 256 arquivos, o maior com 198 KB
  (49 KB); 3,2 MB em gzip no total.

## Depois do merge

Esperar o pipeline diário e conferir no R2 os dois índices, um detalhe e o `resumo.json`. Só então
começa o plano das telas.
