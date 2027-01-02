# Plano 13: séries por ano no resumo do site

**Objetivo:** o `resumo.json` ganha a cota e as emendas por ano e os números dos contratos, que o novo
início vai mostrar. O site no ar não muda.

**Spec:** `docs/superpowers/specs/2027-01-02-redesenho-do-site-design.md` (seção 6 e primeira entrega da
10). Cada entrega seguinte tem seu próprio plano: base visual, telas com casos, parlamentares por
estado e limpeza.

**Branch:** `feat/series-do-resumo`.

## Regras

- `series` é opcional no esquema, e `esquema` continua 1.
- Os modelos `site_*` leem só marts e seeds. Nada muda em `dbt/models/marts/`.
- Cada tarefa começa pelo teste e termina com uma mutação que o teste precisa pegar.

## Tarefas

- [x] **1. Contrato.** `series` no esquema, no exemplo e em `tipos.ts`. Testes: campo opcional, soma
  das séries do exemplo igual aos totais, ano em texto recusado.
  Mutação: um valor do exemplo diferente do total.
- [x] **2. Modelo.** `por_ano` e `contratos` em `site_arquivos_resumo`, com a macro `site_hoje` para o
  teste fixar a data. Teste unitário: ano sem valor, ano antes de 2016, ano futuro, valor negativo e
  empresa com contratos em dois órgãos.
  Mutações: começar em 2015; aceitar o ano futuro; perder o ano sem valor; contar a empresa duas
  vezes.
- [x] **3. Medição** sobre os marts publicados.
- [x] **4. Documentação e PR.** `docs/modelos-de-dados.md` e roteiro.

## Resultado da medição (marts publicados em 2027-01-01)

- O modelo leva 0,1 s.
- Emendas: de R$ 16,2 bilhões em 2016 a R$ 43,5 bilhões em 2026.
- Contratos: 1.013.715, com 131.504 empresas.
- Cota: esses marts são anteriores à correção de sinal do PR #78, então os valores só podem ser
  conferidos depois do próximo pipeline.

## Depois do merge

Esperar o pipeline diário e conferir no R2:

1. `series` presente, com 2016 até o ano em curso;
2. cota positiva em todos os anos com despesa;
3. a cota de 2026. A Câmara publicou o arquivo do ano sem as passagens SIGEPA (ver "Arquivos parciais
   da CEAP" em `docs/modelos-de-dados.md`). Enquanto faltar, o gráfico mostraria uma queda que não
   existe, e o início precisa avisar.
