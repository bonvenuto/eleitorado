/** Posições da linha do tempo de um caso (spec dos alertas por caso, seção 5.1), sem desenho. */
import type { DetalheCaso } from './tipos'

const DIA_MS = 86_400_000
const MINIMO_DIAS = 366
/** respiro antes do primeiro documento, para a marca não ficar na borda */
const FOLGA_DIAS = 60

const emDias = (iso: string) => Date.parse(iso) / DIA_MS
const emData = (dias: number) => new Date(dias * DIA_MS).toISOString().slice(0, 10)

export interface LinhaDoTempo {
  inicio: string
  fim: string
  dias: number
  /** posições de 0 (início do eixo) a 1 (fim) */
  periodos: { de: number; ate: number }[]
  marcas: number[]
  anos: { ano: number; posicao: number }[]
}

/**
 * Um período por sanção ou, sem sanção, por data em que a empresa ficou irregular ou foi aberta; uma
 * marca por documento. Nula quando o tipo não tem período.
 */
export function linhaDoTempo(
  { documentos, sancoes }: DetalheCaso,
  dadosAte: string,
): LinhaDoTempo | null {
  const hoje = emDias(dadosAte)
  const marcas = documentos.flatMap(({ data }) => (data && emDias(data) <= hoje ? [emDias(data)] : []))
  const daReceita = new Set(documentos.flatMap((d) => d.periodo_inicio ?? []))
  const periodos: [string | null, string | null][] =
    sancoes.length > 0
      ? sancoes.map((s) => [s.inicio, s.fim])
      : [...daReceita].map((inicio) => [inicio, null])
  if (marcas.length === 0 || periodos.length === 0) return null

  const primeiro = marcas.reduce((a, b) => Math.min(a, b))
  const ultimo = marcas.reduce((a, b) => Math.max(a, b))
  const fimDosPeriodos = Math.max(...periodos.map(([, fim]) => (fim ? emDias(fim) : hoje)))
  let inicio = primeiro - FOLGA_DIAS
  let fim = Math.max(ultimo, Math.min(fimDosPeriodos, hoje))
  if (fim - inicio < MINIMO_DIAS) {
    inicio = (primeiro + ultimo) / 2 - MINIMO_DIAS / 2
    fim = inicio + MINIMO_DIAS
  }
  const posicao = (dia: number) => Math.min(1, Math.max(0, (dia - inicio) / (fim - inicio)))

  const anos = []
  const ultimoAno = Number(emData(fim).slice(0, 4))
  for (let ano = Number(emData(inicio).slice(0, 4)) + 1; ano <= ultimoAno; ano++) {
    anos.push({ ano, posicao: posicao(emDias(`${ano}-01-01`)) })
  }
  return {
    inicio: emData(inicio),
    fim: emData(fim),
    dias: fim - inicio,
    periodos: periodos.map(([de, ate]) => ({
      de: de ? posicao(emDias(de)) : 0,
      // sem data final: até a data dos dados
      ate: posicao(ate ? emDias(ate) : hoje),
    })),
    marcas: marcas.map(posicao),
    anos,
  }
}
