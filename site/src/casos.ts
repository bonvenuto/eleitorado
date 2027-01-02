/** Regras dos casos de alerta que não dependem da tela (spec dos alertas por caso, seção 5). */
import { analisarConsulta, normalizar } from './busca'
import { contar } from './formato'
import type { Aba, Caso, IndiceCasos } from './tipos'

export const AVISO_ALERTA =
  'Indício gerado automaticamente a partir de dados públicos; não é acusação nem constatação de irregularidade.'
export const AVISO_HOMONIMO = 'Correspondência só pelo nome, pode ser homônimo.'
export const AVISO_RAIZ =
  'Correspondência só pela raiz do CNPJ (os 8 primeiros caracteres), não pelo CNPJ completo.'

export function avisoDaCorrespondencia(tipo: string): string {
  return tipo === 'parlamentar_socio_fornecedor' ? AVISO_HOMONIMO : AVISO_RAIZ
}

interface InfoDoTipo {
  rotulo: string
  /** como se chama cada documento do caso */
  unidade: [singular: string, plural: string]
  abas: Aba[]
}

const PARLAMENTARES: Aba[] = ['parlamentares']
const ORGAOS: Aba[] = ['orgaos']
const AS_DUAS: Aba[] = ['parlamentares', 'orgaos']
const DOCUMENTO: [string, string] = ['documento', 'documentos']

/** o título inteiro de cada tipo vem do resumo; estes são os curtos, que cabem na linha */
const TIPOS: Record<string, InfoDoTipo> = {
  cota_fornecedor_sancionado: {
    rotulo: 'Cota a sancionado', unidade: ['nota', 'notas'], abas: PARLAMENTARES,
  },
  cota_documento_invalido: {
    rotulo: 'CPF ou CNPJ inválido', unidade: ['nota', 'notas'], abas: PARLAMENTARES,
  },
  emenda_favorecido_sancionado: {
    rotulo: 'Emenda a sancionado', unidade: ['pagamento', 'pagamentos'], abas: PARLAMENTARES,
  },
  contrato_fornecedor_sancionado: {
    rotulo: 'Contrato com sancionado', unidade: ['contrato', 'contratos'], abas: ORGAOS,
  },
  licitacao_vencedor_sancionado: {
    rotulo: 'Licitação vencida por sancionado', unidade: ['licitação', 'licitações'], abas: ORGAOS,
  },
  pagamento_empresa_irregular: {
    rotulo: 'Empresa irregular na Receita', unidade: DOCUMENTO, abas: AS_DUAS,
  },
  empresa_recem_aberta: { rotulo: 'Empresa recém-aberta', unidade: DOCUMENTO, abas: AS_DUAS },
  licitacao_socios_em_comum: {
    rotulo: 'Concorrentes com sócio em comum', unidade: ['licitação', 'licitações'], abas: ORGAOS,
  },
  parlamentar_socio_fornecedor: {
    rotulo: 'Parlamentar sócio da empresa', unidade: ['sociedade', 'sociedades'], abas: PARLAMENTARES,
  },
}

export function rotuloDoTipo(tipo: string): string {
  return TIPOS[tipo]?.rotulo ?? tipo
}

export function unidadesDoTipo(tipo: string): [singular: string, plural: string] {
  return TIPOS[tipo]?.unidade ?? DOCUMENTO
}

export function quantidadeDeDocumentos(tipo: string, quantidade: number): string {
  return contar(quantidade, ...unidadesDoTipo(tipo))
}

export function tipoExisteNaAba(tipo: string, aba: Aba): boolean {
  return TIPOS[tipo]?.abas.includes(aba) ?? true
}

/** a aba que um link só com o tipo abre: Parlamentares, se o tipo existe nas duas */
export function abaDoTipo(tipo: string): Aba {
  return TIPOS[tipo]?.abas[0] ?? 'parlamentares'
}

const indicesLidos = new WeakMap<IndiceCasos, Caso[]>()

/** do arquivo em colunas (uma posição por caso) para um objeto por caso, na mesma ordem */
export function casosDoIndice(indice: IndiceCasos): Caso[] {
  const guardados = indicesLidos.get(indice)
  if (guardados) return guardados
  const { casos: c } = indice
  const em = <T>(lista: T[], posicao: number | null | undefined) =>
    posicao == null ? undefined : lista[posicao]
  const casos = c.caso_id.map((caso_id, i): Caso => {
    const parlamentar = em(indice.parlamentares, c.parlamentar[i])
    const empresa = em(indice.empresas, c.empresa[i])
    const segunda = em(indice.empresas, c.empresa_2[i])
    return {
      caso_id,
      aba: indice.aba,
      tipo: em(indice.tipos, c.tipo[i]) ?? '',
      parlamentar_id: parlamentar?.parlamentar_id ?? null,
      parlamentar_nome: parlamentar?.nome ?? null,
      casa: parlamentar?.casa ?? null,
      partido: parlamentar?.partido ?? null,
      uf: parlamentar?.uf ?? null,
      orgao_nome: em(indice.orgaos, c.orgao[i]) ?? null,
      cnpj_raiz: empresa?.raiz ?? null,
      empresa_nome: empresa?.nome ?? null,
      cnpj_raiz_2: segunda?.raiz ?? null,
      empresa_nome_2: segunda?.nome ?? null,
      documentos: c.documentos[i] ?? 0,
      sancoes: c.sancoes[i] ?? 0,
      valor: c.valor[i] ?? null,
      data: c.data[i] ?? null,
      fraca: c.fraca[i] ?? false,
    }
  })
  indicesLidos.set(indice, casos)
  return casos
}

const textos = new WeakMap<Caso, string>()

/** nomes e raízes do caso, normalizados, com um espaço antes de cada palavra */
function textoDeBusca(caso: Caso): string {
  let texto = textos.get(caso)
  if (texto === undefined) {
    const partes = [
      caso.parlamentar_nome, caso.orgao_nome,
      caso.empresa_nome, caso.cnpj_raiz, caso.empresa_nome_2, caso.cnpj_raiz_2,
    ]
    texto = ` ${normalizar(partes.filter(Boolean).join(' ')).join(' ')}`
    textos.set(caso, texto)
  }
  return texto
}

/** palavras que o caso precisa ter; um CNPJ completo vira a raiz */
function palavrasDaBusca(q: string): string[] {
  const consulta = analisarConsulta(q)
  if (consulta.tipo === 'cnpj') return [consulta.raiz.toLowerCase()]
  return consulta.tipo === 'texto' ? consulta.palavras : []
}

export interface Filtros {
  q?: string
  tipo?: string
  casa?: string
  partido?: string
  uf?: string
}

/** todas as palavras precisam começar alguma palavra dos nomes ou a raiz do CNPJ */
export function filtrarCasos(casos: Caso[], filtros: Filtros): Caso[] {
  const { q = '', tipo, casa, partido, uf } = filtros
  const palavras = palavrasDaBusca(q).map((p) => ` ${p}`)
  return casos.filter(
    (c) =>
      (!tipo || c.tipo === tipo) &&
      (!casa || c.casa === casa) &&
      (!partido || c.partido === partido) &&
      (!uf || c.uf === uf) &&
      (palavras.length === 0 || palavras.every((p) => textoDeBusca(c).includes(p))),
  )
}

export interface FiltrosDaPagina extends Required<Filtros> {
  aba: Aba
  caso: string
}

/** o que `/alertas?...` pede; `pagina`, dos links antigos, não existe mais */
export function filtrosDoEndereco(parametros: URLSearchParams): FiltrosDaPagina {
  const ler = (nome: string) => parametros.get(nome) ?? ''
  const tipo = ler('tipo')
  const pedida = ler('aba')
  const aba = pedida === 'parlamentares' || pedida === 'orgaos' ? pedida : abaDoTipo(tipo)
  const soEmParlamentares = (nome: string) => (aba === 'parlamentares' ? ler(nome) : '')
  return {
    aba,
    q: ler('q'),
    tipo,
    casa: soEmParlamentares('casa'),
    partido: soEmParlamentares('partido'),
    uf: soEmParlamentares('uf'),
    caso: ler('caso'),
  }
}

/** [1, 3, 4, 5, 9] → "1, 3 a 5 e 9" */
export function faixasDeNumeros(numeros: number[]): string {
  const faixas: [number, number][] = []
  for (const n of [...numeros].sort((a, b) => a - b)) {
    const ultima = faixas.at(-1)
    if (ultima && n === ultima[1] + 1) ultima[1] = n
    else faixas.push([n, n])
  }
  const textos = faixas.flatMap(([de, ate]) => {
    if (de === ate) return [String(de)]
    return ate === de + 1 ? [String(de), String(ate)] : [`${de} a ${ate}`]
  })
  return textos.length > 1 ? `${textos.slice(0, -1).join(', ')} e ${textos.at(-1)}` : (textos[0] ?? '')
}
