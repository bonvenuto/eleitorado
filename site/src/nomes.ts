/**
 * Exibição de nomes que a fonte publica em maiúsculas. É só exibição: busca e dados usam o original,
 * e não se acrescentam acentos (a exceção é o sobrenome Sá, que se confunde com S.A.).
 */

const SIGLAS = new Set([
  'CEFET', 'CNPJ', 'COPASA', 'CPF', 'DNIT', 'EBSERH', 'EPI', 'EPP', 'FIOCRUZ', 'FIOTEC', 'FUNAI',
  'IBAMA', 'IBGE', 'ICMBIO', 'IFSP', 'INCRA', 'INSS', 'MEI', 'PNUD', 'SAMU', 'SENAC', 'SENAI', 'SESC',
  'SESI', 'TAM', 'UFMG', 'UFRJ', 'UNIFAL', 'USP', 'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX', 'XI',
])
const PREPOSICOES = new Set([
  'a', 'ao', 'aos', 'as', 'com', 'da', 'das', 'de', 'do', 'dos', 'e', 'em', 'na', 'nas', 'no', 'nos',
  'o', 'os', 'para', 'por', 'à', 'às',
])
/** formas próprias, que as outras regras errariam */
const FORMAS: Record<string, string> = {
  LTDA: 'Ltda', ME: 'ME', DR: 'Dr', DRA: 'Dra', SR: 'Sr', SRA: 'Sra', JR: 'Jr', DI: 'Di', LA: 'La',
  LE: 'Le', EL: 'El',
}

const emMaiusculas = (texto: string) => texto === texto.toUpperCase()
const maiuscula = (palavra: string) => palavra.charAt(0) + palavra.slice(1).toLowerCase()

function parteLegivel(parte: string, sobrenomeSa: boolean): string {
  if (/^\d+[AO]$/.test(parte)) return parte.toLowerCase()
  if (parte === 'SA') return sobrenomeSa ? 'Sá' : 'SA'
  const forma = FORMAS[parte]
  if (forma) return forma
  const semVogal = parte.length <= 5 && !/[AEIOUÁÉÍÓÚÂÊÔÃÕÀ]/.test(parte)
  if (SIGLAS.has(parte) || semVogal || parte.length === 2) return parte
  return maiuscula(parte)
}

export function nomeLegivel(nome: string | null | undefined): string {
  const limpo = (nome ?? '').trim().replace(/\s+/g, ' ')
  if (!emMaiusculas(limpo)) return limpo
  const palavras = limpo.split(' ')
  return palavras
    .map((palavra, i) => {
      const ultima = i === palavras.length - 1
      const estado = palavra === 'PARA' && /^(DO|NO|AO)$/.test(palavras[i - 1] ?? '')
      if (!estado && PREPOSICOES.has(palavra.toLowerCase())) {
        return i > 0 ? palavra.toLowerCase() : maiuscula(palavra)
      }
      // "... - UFMOD" e "(CEX)": o que vem depois do traço ou entre parênteses é a sigla
      if (ultima && palavras[i - 1] === '-' && /^[A-Z]{2,6}$/.test(palavra) && !FORMAS[palavra]) {
        return palavra
      }
      if (/^\([A-Z]{2,5}\)$/.test(palavra)) return palavra
      if (palavra.includes('&') && palavra.length < 5) return palavra
      return palavra
        .split(/([^\p{L}\p{N}]+)/u)
        .map((parte) => parteLegivel(parte, !ultima))
        .join('')
        .replace(/(?<=\p{Ll}['’])S$/u, 's')
    })
    .join(' ')
}

/** categoria da cota: "DIVULGAÇÃO DA ATIVIDADE PARLAMENTAR." → "Divulgação da atividade parlamentar" */
export function fraseLegivel(frase: string | null | undefined): string {
  const limpa = (frase ?? '').trim().replace(/ *, */g, ', ').replace(/\.$/, '')
  if (!emMaiusculas(limpa)) return limpa
  return maiuscula(limpa).replace('distrito federal', 'Distrito Federal')
}

const PARTIDOS: Record<string, string> = {
  AVANTE: 'Avante', CIDADANIA: 'Cidadania', NOVO: 'Novo', PATRIOTA: 'Patriota', PODEMOS: 'Podemos',
  REDE: 'Rede', REPUBLICANOS: 'Republicanos', SOLIDARIEDADE: 'Solidariedade', UNIÃO: 'União',
}

export function nomeDoPartido(partido: string): string {
  return PARTIDOS[partido] ?? partido
}
