// Aplica o tema escolhido antes do primeiro desenho. Fica num arquivo próprio porque a CSP não
// aceita script no HTML. A escolha é gravada em src/tema.ts.
try {
  if (localStorage.getItem('tema') === 'escuro') document.documentElement.dataset.tema = 'escuro'
} catch {
  // navegador que bloqueia o armazenamento: fica no claro
}
