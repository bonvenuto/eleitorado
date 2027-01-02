# Identidade visual do site

Como o site se parece e por quê. Decisões e medidas: spec
`docs/superpowers/specs/2027-01-02-redesenho-do-site-design.md`. Os tokens vivem em `src/index.css`, e
`src/tema.test.ts` confere cores e contraste nos dois temas.

## Princípios

1. **Sóbrio e fácil de conferir.** É um site de contas públicas: o dado vem primeiro, sempre com data
   e fonte.
2. **Uma cor para dados, uma para alerta.** Azul-petróleo em links e barras. Âmbar só em alerta, como
   marca pequena; como fundo, só na faixa de cautela (`alerta-fundo`).
3. **Alerta é indício, não acusação.** Nada de vermelho.
4. **Sem conotação partidária.** Partido nunca tem cor, e verde e amarelo não aparecem juntos.

## Cores

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `fundo` | `#f2f6f7` | `#0e181c` | Página |
| `papel` | `#ffffff` | `#15242a` | Topo, rodapé, quadros |
| `tinta` | `#10262d` | `#e9f0f2` | Texto |
| `tinta-2` | `#48606a` | `#a8bcc3` | Texto secundário |
| `linha` | `#d2dde1` | `#293c44` | Divisórias |
| `borda` | `#78909a` | `#647d87` | Borda de campo e linha do zero nos gráficos |
| `marca` | `#0d5869` | `#73c3d3` | Links, barras, item atual, foco |
| `marca-clara` | `#d3e5e9` | `#234550` | Trilho das barras, ano em curso |
| `faixa` | `#0d4653` | `#0c3742` | Capa do início |
| `faixa-tinta`, `faixa-tinta-2` | `#ffffff`, `#cfe1e6` | iguais | Texto sobre a faixa |
| `acao`, `acao-tinta` | `#73c3d3`, `#082f39` | iguais | Botão Buscar |
| `alerta` | `#c26a0a` | `#f2a65a` | Marca de alerta |
| `alerta-fundo` | `#fff3e2` | `#2b2519` | Faixa de cautela |
| `periodo` | `#768e97` | `#647d87` | Período da sanção na linha do tempo |

- Contraste mínimo: 4,5:1 em texto; 3:1 em borda de campo, barra e marca.
- `alerta` não serve para texto no tema claro: o texto do selo fica em `tinta`, com um ponto âmbar.
- Não escreva cor fora de `src/index.css`. O teste recusa.

## Temas

O claro é o padrão. O botão do topo muda para o escuro, e o navegador guarda só essa escolha
(`src/tema.ts`). `public/tema.js` a aplica antes do primeiro desenho. A impressão sai sempre no claro.

## Tipografia

- **Source Serif 4**, peso 600: títulos de página e de seção, números em destaque.
- **Public Sans**: todo o resto. Números em coluna levam `tabular-nums`.
- As duas vêm no próprio site, só com o arquivo latino.

| Classe | Computador | Celular |
|---|---|---|
| `titulo-capa` | 60 px | 38 px |
| `titulo-pagina` | 48 px | 32 px |
| `titulo-secao` | 28 px | 24 px |
| `text-numero` | 28 px | 28 px |
| `text-subtitulo` | 17 px | 17 px |
| `text-corpo` (padrão) | 16 px | 16 px |
| `text-apoio` | 14 px | 14 px |

## Forma e espaço

- Raio de 6 px (`rounded-campo`) em campos e botões e de 8 px (`rounded-quadro`) em quadros. Sem
  pílulas, sombras, vidro ou gradiente.
- `largura`: 1.200 px no máximo, com 24 px de margem (16 px no celular).
- 56 px entre seções; 40 px no celular.
- Alvo de toque de 44 px em botões, navegação e links soltos.

## Peças

- **Topo** (`Topo.tsx`): nome, navegação, busca e tema. Rola com a página. A busca aparece a partir
  de 1.024 px; abaixo disso, uma lupa leva à busca do início.
- **Navegação** (`Navegacao.tsx`): no topo a partir de 768 px; no celular, barra de 60 px presa
  embaixo.
- **`quadro`**: caixa branca com borda fina.
- **`botao`**: contorno em `marca`. O único botão cheio é o Buscar.
- **`selo-alerta`**: ponto âmbar antes do texto.
- **Réguas** (`Reguas.tsx`): nome à esquerda, valor à direita e a barra de 6 px embaixo, na largura
  toda. Mostra 10 itens; um botão traz o resto.
- **Barras por ano** (`BarrasPorAno.tsx`): barras em pé, sem eixo de valores. O valor fica escrito em
  cima da barra; sem espaço, só o maior aparece. O ano em curso sai claro, com contorno, e um texto
  diz que é parcial. "Ano a ano" (`AnoAAno.tsx`) empilha os gráficos da página sobre os mesmos anos e
  tem o botão "Ver como tabela"; nos quadros do início (`QuadroDeTotal.tsx`), a tabela existe só para
  leitor de tela, e o total escrito é a soma das barras.
- **Cautela** (`Cautela.tsx`): faixa `alerta-fundo` com um ponto âmbar. Acompanha toda lista de casos
  e, em `/alertas`, fica presa ao topo.
- **Lista de casos** (`ListaCasos.tsx`): uma linha por caso, em colunas a partir de 1.024 px e em três
  linhas de texto abaixo disso. Clicar abre o detalhe no lugar, sobre `fundo`. Correspondência fraca
  sempre aparece em texto.
- **Linha do tempo** (em `DetalheCaso.tsx`): períodos em `periodo`, documentos em `alerta`, sem
  números; as datas estão nas listas abaixo dela.
- **Índice da página** (`IndiceDaPagina.tsx`): os números de parlamentar e empresa, presos ao topo;
  cada um leva à sua seção, e a atual ganha um traço em `marca`.

## Armadilhas de layout

- Grade com uma coluna no celular leva `grid-cols-1`. Sem isso, um SVG de largura fixa estica a coluna
  e o conteúdo sai cortado, sem rolagem que denuncie.
- Tabela só para leitor de tela fica dentro de um `div` com `sr-only`. A classe na própria tabela não
  a encolhe, e a página ganha rolagem lateral.
