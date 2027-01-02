/**
 * Tema claro (padrão) e escuro. É a única coisa que o site guarda no navegador: a palavra `escuro`,
 * só depois do clique no botão, apagada ao voltar para o claro. `public/tema.js` lê a mesma chave.
 */
export type Tema = 'claro' | 'escuro'

const CHAVE = 'tema'

export function temaAtual(): Tema {
  return document.documentElement.dataset.tema === 'escuro' ? 'escuro' : 'claro'
}

export function mudarTema(tema: Tema): void {
  if (tema === 'escuro') document.documentElement.dataset.tema = 'escuro'
  else delete document.documentElement.dataset.tema
  try {
    if (tema === 'escuro') localStorage.setItem(CHAVE, tema)
    else localStorage.removeItem(CHAVE)
  } catch {
    // gravação bloqueada: o tema vale até recarregar a página
  }
}
