# Redesenho do site

**Estado:** aprovada pelo usuário em 2027-01-02.

Substitui o "Visual" das decisões e da seção 6 da spec `2026-10-07-site-publico-design.md`, e as
cores, medidas e formatos visuais da spec `2027-01-02-alertas-por-caso-design.md`. Da segunda, a
estrutura continua valendo: casos, abas, filtros, detalhe, cautela, endereços e casos de borda.

## 1. Problema

O `site/DESIGN.md` descreve a página de um produto de IA: capa de 72 px com gradiente, cartões de
24 px de raio, menu flutuante e quase nenhuma cor. Aplicado a contas públicas, ele atrapalha:

| Hoje | Por que é um problema |
|---|---|
| DM Sans e Geist juntas | São duas fontes sem serifa parecidas: não separam título de texto |
| Tudo em cinza, com o mesmo peso | Nada indica o que olhar primeiro |
| Cinco números soltos no início | Não dizem período nem se o valor sobe ou desce |
| Cota e emendas por ano em gráficos distantes | Não dá para comparar os mesmos anos |
| Nome à esquerda e valor a ~1.000 px, à direita | O olho perde a linha |
| Busca só no início e na página de erro | Quem está numa página precisa voltar para buscar outra |
| Nenhuma lista de parlamentares | Só chega a um deles quem já sabe o nome |

Base: *Designing Interfaces*, caps. 2 (destaque, busca e navegação juntos), 4 (hierarquia,
proximidade, seções com título), 5 (pares de fontes, cor, confiança) e 9 (gráficos empilhados no
mesmo eixo).

## 2. Decisões do usuário

| Tema | Decisão |
|---|---|
| Tema | Claro por padrão; escuro opcional, por um botão |
| Parlamentares por estado | Página nova |
| Lembrar o tema | Sim, só no navegador e só depois do clique (seção 11) |
| Ordem do trabalho | O redesenho sai junto com as telas dos alertas por caso |

## 3. Linguagem visual

### 3.1 Cores

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `fundo` | `#f2f6f7` | `#0e181c` | Página |
| `papel` | `#ffffff` | `#15242a` | Topo, quadros, tabelas |
| `tinta` | `#10262d` | `#e9f0f2` | Texto |
| `tinta-2` | `#48606a` | `#a8bcc3` | Texto secundário |
| `linha` | `#d2dde1` | `#293c44` | Divisórias |
| `borda` | `#78909a` | `#647d87` | Borda de campo e de aba |
| `marca` | `#0d5869` | `#73c3d3` | Links, barras, item atual |
| `marca-clara` | `#d3e5e9` | `#234550` | Trilho das barras, ano parcial |
| `faixa` | `#0d4653` | `#0c3742` | Capa do início |
| `alerta` | `#c26a0a` | `#f2a65a` | Marcas de alerta |
| `alerta-fundo` | `#fff3e2` | `#2b2519` | Só a faixa de cautela |
| `periodo` | `#768e97` | `#647d87` | Período da sanção na linha do tempo |

- **Uma cor para dados, uma para alerta.** O âmbar não aparece em mais nada.
- **Sem conotação partidária:** nada de vermelho nem da dupla verde e amarelo. Partido nunca tem
  cor.
- Contraste: texto em 4,5:1; borda de campo, barras e marcas em 3:1, nos dois temas. O
  `tema.test.ts` confere todos os pares.

### 3.2 Tipografia

- **Títulos e números de destaque:** Source Serif 4, peso 600. **Todo o resto:** Public Sans.
- As duas vêm do `@fontsource-variable`, só o arquivo latino: 54 KB e 27 KB. Hoje são 5 arquivos e
  68 KB.
- Tamanhos: 60 (capa), 48 (título), 28 (seção), 22 (lateral), 17 (subtítulo), 16 (texto) e 14 px
  (apoio). Em 390 px: 38, 32 e 24 px nos três primeiros.
- Números em colunas alinhados (`tabular-nums`). Nada abaixo de 13 px.

### 3.3 Forma

- Raio de 6 px em campos e botões e de 8 px em quadros. Sem pílulas, sombras, vidro ou gradiente.
- **A régua** é o elemento que se repete: uma barra de 6 px sob nome e valor, na mesma cor e
  espessura em todas as listas. Substitui as barras deitadas e as tabelas de fornecedores,
  favorecidos, órgãos e autores. O valor está sempre escrito; a régua é decorativa para o leitor de
  tela.
- Largura máxima de 1.200 px e 56 px entre seções (40 px no celular).

### 3.4 Gráficos por ano

- Barras em pé; o ano em curso fica claro, com contorno, e o texto diz que é parcial. Ano em curso
  é o de `gerado_em`.
- Desenhados em SVG próprio. O Observable Plot sai: o JavaScript cai de 178 KB para cerca de 95 KB
  em gzip.
- Todo gráfico mantém o botão "Ver como tabela".

## 4. Estrutura comum

- **Topo:** barra de 64 px com o nome do site, Início, Parlamentares, Alertas e Sobre, busca e
  botão de tema. Rola com a página.
- **Celular:** topo de 56 px com nome, lupa e tema, e navegação de 60 px presa à borda inferior, no
  lugar do menu flutuante. A lupa leva ao início com o campo em foco.
- **Busca do topo:** mostra os resultados num painel abaixo do campo, com as mesmas regras da
  `CaixaBusca`. Não usa `?q=`, que em `/alertas` pertence à lista. Não aparece no início, que já
  tem a busca grande.
- Abaixo de 1.024 px a busca do topo não cabe, e a lupa aparece no lugar.
- **Tema:** o botão diz para qual tema muda. Um arquivo próprio, `public/tema.js`, aplica a escolha
  antes do primeiro desenho; a CSP não permite script no HTML.
- **Rodapé:** fontes oficiais, datas dos dados, "Sem cookies e sem rastreamento" e link para Sobre.
- **Nomes em maiúsculas** seguem a regra já aprovada, agora também nas réguas e nos títulos.

## 5. Telas

### 5.1 Início

1. **Capa:** título, uma frase e a busca grande.
2. **Três quadros:** emendas pagas e cota parlamentar, com o total e as barras de 2016 até o ano em
   curso; contratos federais, com o total, a quantidade de contratos e a de empresas.
3. **Casos recentes:** os 10 de `casos_recentes`, com a cautela e o link para todos.
4. **Ao lado** (abaixo, no celular): parlamentares por estado e casos por motivo.

**Contratos não têm gráfico por ano nem ranking de órgãos.** Até 2020 só há o Portal da
Transparência. O PNCP entra em 2021 e, quando o contrato está nos dois, vale o valor do PNCP: em
2024 isso cobre R$ 155,5 dos 182,6 bilhões. Os contratos que só existem no PNCP vão de 5 mil em
2021 a 183 mil em 2025. Uma subida no gráfico misturaria gasto maior com troca de fonte. Os órgãos
têm nomes diferentes em cada fonte: o DNIT, o Ministério da Saúde e o Comando do Exército aparecem
duas vezes entre os seis maiores. O quadro explica a ausência numa frase.

### 5.2 Parlamentar

1. Foto, nome, partido, UF, casa, legislaturas e link oficial.
2. **Índice da página**, preso ao topo ao rolar: cota usada, emendas pagas e casos de alerta. Cada
   número leva à sua seção, e a seção visível fica marcada.
3. **Ano a ano:** cota e emendas empilhadas, com os mesmos anos no eixo e escalas próprias. Os anos
   vão do primeiro ao último com algum valor.
4. **Cota:** em que foi gasta e quem mais recebeu, em duas colunas, com 10 itens e "Mostrar todos".
5. **Emendas:** quem recebeu, 10 itens em duas colunas.
6. **Casos de alerta**, sem a coluna do parlamentar.

Quem não tem cota, emendas ou casos vê "Nenhum" no índice, e a seção não aparece.

### 5.3 Empresa

1. Razão social, CNPJ, município e situação na Receita.
2. Índice da página: contratos, emendas, cota (se houver) e casos.
3. Coluna principal: órgãos que contrataram, emendas que pagaram a empresa e parlamentares que
   usaram a cota com ela.
4. Coluna lateral: cadastro e sanções. No celular, vem depois da principal.
5. **Casos de alerta**, sem a coluna da empresa.

### 5.4 Alertas

Como na spec dos alertas por caso, com esta linguagem visual. Abas, filtros, cautela e lista ficam
num mesmo quadro. Na linha do tempo, o período usa `periodo` e os documentos, `alerta`.

### 5.5 Parlamentares por estado (nova)

- **Endereço:** `/parlamentares?uf=RN`. Sem `uf`, só a grade dos 27 estados.
- Dois grupos, Câmara e Senado, em ordem alfabética, com foto, nome e partido. Sem valores,
  contagem de casos ou ranking.
- **Quem aparece:** quem está na legislatura mais recente e tem partido nos dados. Ficam de fora 88
  nomes do Senado sem partido; só 2 deles têm despesa de cota. Eles continuam na busca.
- A legislatura mais recente só passa a valer com 500 deputados ou mais, para a virada de fevereiro
  de 2027 não esvaziar a página. O título traz os anos ("2023 a 2027"), e uma frase avisa que a
  lista inclui suplentes que assumiram: são 649 nomes da Câmara para 513 cadeiras.
- São de 17 a 98 nomes por estado. As fotos carregam ao rolar; sem foto, um espaço neutro.
- Usa `busca/parlamentares.json` (54 KB em gzip). Não pede dado novo.

### 5.6 Sobre, erro e carregamento

Mesmo conteúdo, com a linguagem nova. "Sobre" ganha a nota sobre as duas fontes de contratos.

## 6. Dados

Campo novo e opcional no `resumo.json`:

```json
"series": {
  "cota": [{"ano": 2016, "valor": 0.0}],
  "emendas": [{"ano": 2016, "valor": 0.0}],
  "contratos": {"desde": 2013, "quantidade": 0, "empresas": 0}
}
```

- Cota e emendas saem de `site_cota` e `site_emendas`, de 2016 ao ano em curso; contratos, de
  `site_contratos`, que já exclui `valor_suspeito`.
- O total de cada quadro de barras é a soma das barras, e o quadro diz "2016 a 2026", para os
  números baterem. A cota tem dados desde 2008 e as emendas, desde 2014, mas quase nada antes de
  2016; começar em 2016 alinha os dois quadros.
- O total de contratos é `totais.contratos`, com "publicados desde 2013", o início da coleta. Cerca
  de 5 mil deles (R$ 11 bilhões) foram assinados antes, quase todos em 2012.
- Sem `series`, os quadros mostram só os totais atuais. O site não quebra se chegar antes dos
  dados.

## 7. Casos de borda

| Situação | Comportamento |
|---|---|
| Valor negativo (estorno maior que o gasto) | O valor aparece com sinal; a régua fica vazia |
| Soma dos anos negativa ou zero | Sem barra, com o valor escrito |
| Um só ano com dados | Uma barra, na mesma largura das demais |
| Nome longo | Até duas linhas; nome inteiro no `title` e no leitor de tela |
| UF inválida no endereço | Só a grade, com "Estado não encontrado" |
| Muitos anos em 390 px | Rótulos de ano com dois dígitos; valores só se couberem sem encostar |
| Tema escuro com foto | A foto não muda |
| Impressão | Sempre no tema claro |

## 8. Critérios de aceite

| Medida | 1440 × 900 | 390 × 844 | Protótipo |
|---|---|---|---|
| Alertas: topo do primeiro caso | até 400 px | até 320 px | 397 / 298 px |
| Alertas: casos inteiros na primeira tela | 7 ou mais | 4 ou mais | 7 / 4 |
| Alertas: altura da lista, 40 casos | até 4.000 px | até 6.500 px | 2.845 / 4.356 px |
| Início: fim da busca | até 400 px | até 360 px | 342 / 323 px |
| Início: altura da página | até 2.000 px | até 3.500 px | 1.727 / 3.092 px |
| Parlamentar: fim do índice da página | até 360 px | até 280 px | 333 / 254 px |
| Parlamentar: fim do "Ano a ano" | na primeira tela | na primeira tela | 788 / 652 px |
| Rolagem lateral | nenhuma | nenhuma | nenhuma |

- JavaScript até 120 KB em gzip, já com as telas novas; fontes até 90 KB.
- Alvos de toque de 44 px, exceto links no meio de texto. Foco visível nos dois temas.
- Nenhum lampejo do tema errado ao abrir a página.
- Cada número das réguas e dos quadros igual ao do JSON.
- Nenhuma cor fora dos tokens; nenhuma menção a DM Sans, Geist ou Plot no código.

## 9. Testes que mudam

- `tema.test.ts`: tokens e pares de contraste dos dois temas.
- `privacidade.test.ts`: as fontes novas e a exceção do tema (seção 11).
- Testes das telas: novos textos e estrutura; a tabela equivalente de cada gráfico continua
  coberta.
- Novos: gráfico por ano (ano parcial, negativo, um só ano), régua, índice da página, busca do
  topo, lista por estado (legislatura, sem partido, UF inválida) e tema.

## 10. Entrega

1. **Dados:** `series` no `resumo.json`. Vai antes, para o pipeline publicar.
2. **Base:** tokens, fontes, topo, navegação, tema, busca do topo e `DESIGN.md` reescrito. As telas
   atuais passam a usar tudo isso, então o site fica inteiro a cada merge.
3. **Telas com casos:** alertas, parlamentar, empresa e início. É a segunda entrega da spec dos
   alertas por caso e depende dos arquivos do PR #83 no R2.
4. **Parlamentares por estado.** O item do menu e a grade do início entram aqui.
5. **Limpeza** dos arquivos antigos, como já previsto.

Cada entrega tem plano, testes primeiro, uma mutação por tarefa e seu próprio PR. Da segunda em
diante, um roteiro no Chrome mede a seção 8 em 1440 e 390 px, nos dois temas. Antes da terceira,
falta a conferência manual dos links do Portal da Transparência.

## 11. Lembrar o tema escolhido

Hoje um teste proíbe gravar qualquer coisa no navegador, para sustentar o "sem cookies e sem
rastreamento". Sem gravar, quem escolhe o escuro voltaria ao claro a cada visita.

O site grava só a palavra `escuro` no `localStorage`, só depois do clique, e a apaga ao voltar para
o claro. Nada sai do aparelho. O teste passa a aceitar o `localStorage` apenas nos arquivos do tema,
e "Sobre" explica. Se o navegador bloquear a gravação, o tema vale até recarregar a página.

## 12. Fora

- Conferir o valor final dos contratos vindos do PNCP: em 2024, 86 contratos têm valor final mais
  de 10 vezes maior que o inicial e somam R$ 49,8 bilhões. Podem ser aditivos ou erros de digitação
  na fonte; hoje entram no total do início.
- Padronizar o nome dos órgãos entre o Portal e o PNCP. É o que impede o ranking de órgãos; merece
  uma spec de dados. Na página da empresa, o mesmo órgão ainda pode aparecer com dois nomes.
- Seguir o tema do sistema operacional.
- Página de lista de empresas, comparação entre parlamentares e rankings.
- Logotipo e ilustrações. O ícone da aba só troca de cor.
