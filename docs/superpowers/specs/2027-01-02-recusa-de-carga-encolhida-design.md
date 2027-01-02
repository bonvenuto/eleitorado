# Recusa de carga que encolhe demais

**Estado:** linha aprovada pelo usuário em 2027-01-02.

## Problema

A Câmara às vezes publica o arquivo anual da cota incompleto e o completa dias depois. A carga
substituía a partição inteira, então o site passava a mostrar totais errados até a coleta seguinte
(a de 2026-12-31 derrubou 2026 de 186.607 para 141.563 linhas).

## Medição

Logs de 97 execuções do pipeline, de 2026-10-05 a 2027-01-01: cada carga contra a anterior da mesma
competência (ou do snapshot anterior).

| Recurso | Recargas | Quedas ≥ 5% | Quedas ≥ 10% | Maior queda fora da faixa |
|---|---|---|---|---|
| `camara.ceap` | 171 | 12 | 12 (de 24% a 73%) | menos de 1% |
| `cgu.contratos` | 183 | 0 | 0 | 4,1% |
| `cgu.licitacoes`, `pncp.contratos`, demais | ~860 | 0 | 0 | 1,7% |
| `pncp.contratos_atualizacao` | 65 | 13 | 7 | (janela móvel) |

As 12 quedas da cota foram arquivos truncados: 11 voltaram ao tamanho anterior numa coleta
seguinte; a de 2026-12-31 ainda é a última. Entre 4,1% e 24% não há nenhum caso, e 10% fica no meio,
igual ao `alerta_fonte_reduzida`. Repetida sobre as 3.909 cargas do período (sem o recurso abaixo),
a regra recusa exatamente essas 12.

O `pncp.contratos_atualizacao` traz os últimos 7 dias e varia com feriados, por isso fica fora. Os
recursos da Receita não têm recarga no período: a regra vale para eles sem medição própria.

## Regra

- Recusa quando a carga perde **10% ou mais** das linhas **e ao menos 20 linhas** em relação à última
  carga que valeu: mesma competência ou, em snapshots, a última do recurso. As 20 linhas existem
  porque muitos dias do PNCP têm poucas linhas.
- `recusar_queda: false` no manifesto desliga a regra para o recurso.
- Não vale para o grupo `tse`, que tem versões e seleção próprias.

## Comportamento

- Status `recusada` em `meta/coletas`, com as linhas do arquivo e o motivo. O original é arquivado; a
  partição anterior não muda.
- Não conta como sucesso: a coleta se repete no dia seguinte e compara com a carga boa.
- Conta como falha na execução: o job fica vermelho (saída 3) e os marts são publicados.
- No `monitor_fontes`, `ultimo_sucesso` não avança, e o site mostra a fonte como atrasada. O teste que
  bloqueia a publicação (`fontes_em_atraso_erro`) ignora o recurso com recusa recente: sem isso, uma
  fonte diária recusada por 54 horas travaria a publicação de todas as outras.
- No `alerta_fonte_reduzida` e em "Fontes que encolheram", a recusa aparece marcada, uma vez por
  arquivo.

## Liberação manual

`aceitar_queda` no disparo do workflow, `--aceitar-queda <recurso>[:<competência>]` em `pipeline` e
`executar`, ou `--aceitar-queda` em `coletar`. O `--forcar` continua só ignorando a deduplicação.

## Fora

- Perda menor que 10%, ou arquivo que já começa incompleto (`cota_categorias_sumidas` cobre parte).
- Desfazer uma carga ruim que já entrou: a próxima carga completa a substitui.
