# Plano 14: base visual do redesenho

**Objetivo:** todas as páginas atuais passam para a linguagem nova: cores, fontes, topo, navegação,
busca em todas as páginas e tema escuro opcional. O conteúdo das páginas não muda.

**Spec:** `docs/superpowers/specs/2027-01-02-redesenho-do-site-design.md` (seções 3, 4, 8, 9, 11 e a
segunda entrega da 10). As telas com casos, os quadros do início e a página por estado ficam para os
planos seguintes.

**Branch:** `feat/base-visual`.

## Regras

- O site fica inteiro no merge: nenhuma tela com o visual antigo.
- Cor só em `src/index.css`. Nada de DM Sans, Geist ou Observable Plot.
- O navegador guarda só o tema, e só depois do clique.
- Cada tarefa começa pelo teste e termina com uma mutação que o teste precisa pegar.

## Tarefas

- [x] **1. Tokens e fontes.** `index.css`, contraste nos dois temas, impressão no claro.
  Mutação: escurecer `borda` no tema escuro.
- [x] **2. Tema.** `tema.ts`, `tema.js`, botão, exceção no teste de privacidade e texto em Sobre.
  Mutações: gravar também o claro; aceitar qualquer valor gravado; usar `localStorage` em outro
  arquivo.
- [x] **3. Topo, navegação e rodapé.** As datas dos dados saem do início e vão para o rodapé.
  Mutação: rodapé sem as datas.
- [x] **4. Busca do topo.** Painel próprio, sem usar o endereço; lupa no celular.
  Mutações: mostrar a busca também no início; não fechar no Esc; focar a busca em toda visita ao
  início.
- [x] **5. Gráfico em SVG próprio,** com o ano em curso marcado como parcial.
  Mutações: negativo para cima; escolher o maior valor sem olhar o módulo.
- [x] **6. Páginas atuais** na linguagem nova.
- [x] **7. Medição no Chrome** com dados reais e a CSP da produção.
- [x] **8. Documentação e PR.** `DESIGN.md` reescrito, README e roteiro.

## Resultado da medição

- 6 páginas × 4 larguras (1440, 1024, 768 e 390 px) × 2 temas: sem rolagem lateral, sem erro de CSP e
  nenhum botão ou item de navegação com menos de 44 px.
- Início: a busca termina a 366 px em 1440 × 900 e a 323 px em 390 × 844 (limites: 400 e 360).
- JavaScript: 96 KB em gzip, contra 178 KB antes (limite: 120). Fontes: 81 KB em 2 arquivos (limite:
  90).
- No escuro, o fundo já é o certo antes de o código do site rodar.
