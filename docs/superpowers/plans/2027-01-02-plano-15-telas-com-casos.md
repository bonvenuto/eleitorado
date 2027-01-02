# Plano 15: telas com casos

**Objetivo:** alertas, parlamentar, empresa e início passam a mostrar **casos** (documentos do mesmo
motivo, com a mesma empresa e o mesmo parlamentar ou órgão) no lugar de um cartão por alerta, já com a
estrutura nova de cada página.

**Specs:** `docs/superpowers/specs/2027-01-02-alertas-por-caso-design.md` (seções 5 a 9) e
`docs/superpowers/specs/2027-01-02-redesenho-do-site-design.md` (seções 5.1 a 5.4, 7 e 8; terceira
entrega da 10). A página por estado e a limpeza dos arquivos antigos ficam para os planos seguintes.

**Branch:** `feat/telas-com-casos`.

## Regras

- O esquema continua 1. `alertas` e `alertas_recentes` viram opcionais: nenhuma tela os lê mais.
- Sem `casos` ou `series` nos dados, a tela avisa; nunca mostra "nenhum caso" nem quadro zerado.
- Nenhuma tela mostra contagem por partido.
- O link de pagamento no Portal da Transparência fica de fora até alguém abrir 5 deles à mão.
- Cada tarefa começa pelo teste e termina com uma mutação que o teste precisa pegar.

## Tarefas

- [x] **1. Nomes legíveis** (`nomes.ts`): maiúsculas viram "Ministerio da Saude", com siglas.
  Mutação: converter também o nome que já tem minúsculas.
- [x] **2. Casos sem tela** (`casos.ts`, `dados.ts`, `caminhos.ts`, `fontes.ts`): índice em colunas,
  busca, filtros, abas, endereço e fonte de cada documento.
  Mutações: bastar uma palavra da busca; link antigo abrir sempre Parlamentares; link fora dos sites
  oficiais.
- [x] **3. Linha do tempo** (`linhaDoTempo.ts`): eixo, períodos e marcas.
  Mutações: sem o mínimo de 12 meses; sanção sem fim terminar no último documento.
- [x] **4. Lista e detalhe** (`ListaCasos.tsx`, `DetalheCaso.tsx`).
  Mutações: foco perdido em "Mostrar mais"; sanção repetida no documento; esconder a correspondência
  fraca.
- [x] **5. Página de alertas.** Mutações: digitação criar entrada no histórico; caso do link só se
  estiver entre os 40; baixar a outra aba sem busca.
- [x] **6. Parlamentar.** Índice da página, "Ano a ano", réguas e casos.
  Mutação: anos sem valor sumirem do eixo.
- [x] **7. Empresa.** Mutação: cota no índice mesmo sem cota.
- [x] **8. Início.** Mutações: total do quadro diferente da soma das barras; marcar o ano errado como
  parcial.
- [x] **9. Medição no Chrome** com os dados reais, a CSP da produção e a CPU 4 vezes mais lenta.
- [x] **10. Documentação e PR.**

## Resultado da medição

Dados reais, CSP da produção, Chrome em 1440 × 900 e 390 × 844 (limites das specs entre parênteses).

| Medida | 1440 px | 390 px |
|---|---|---|
| Alertas: começo do 1º caso | 396 px (400) | 301 px (320) |
| Alertas: casos inteiros na primeira tela | 7 (7) | 4 (4) |
| Alertas: lista de 40 casos, a maior aba | 2.714 px (4.000) | 5.079 px (6.500) |
| Início: fim da busca | 366 px (400) | 347 px (360) |
| Início: página inteira | 1.792 px (2.000) | 2.980 px (3.500) |
| Parlamentar: fim do índice | 331 px (360) | 250 px (280) |
| Filtrar, a pior letra | 43 ms (100) | 44 ms (100) |
| Filtrar com a CPU 4 vezes mais lenta | 87 ms (300) | 89 ms (300) |

- Índice dos casos: 142 KB (Parlamentares) e 223 KB (Contratos e licitações); limite de 250.
- JavaScript: 105 KB em gzip (limite: 120).
- Sem rolagem lateral nem conteúdo cortado em 320, 390, 768, 1024 e 1440 px; sem erro de CSP; botões e
  links soltos com 44 px no celular.
- Roteiro completo nas duas larguras: abrir por link, buscar, abrir, copiar o link e abri-lo em outra
  aba, ir à empresa e voltar com o caso aberto, voltar à mesma rolagem com a lista crescida.
- As 17 mutações foram pegas pelos testes.

A medição achou dois defeitos que os testes não veem, porque o jsdom não calcula layout: o detalhe do
caso saía cortado abaixo de 1.024 px, com botões fora do alcance, e as tabelas ocultas do início
alargavam a página em 40 px no celular. Os dois estão em "Armadilhas de layout", no `DESIGN.md`.
