/** Fonte oficial de cada documento, para o leitor conferir (spec dos alertas por caso, seção 5.3). */
import type { Caso, DocumentoCaso } from './tipos'

export interface FonteOficial {
  /** texto do link */
  nome: string
  url: string
}

const PORTAL = 'https://portaldatransparencia.gov.br'

/** endereço exato do documento, se for https num site oficial */
function enderecoOficial(endereco: string | null): string | null {
  if (!endereco || !URL.canParse(endereco)) return null
  const url = new URL(endereco)
  return url.protocol === 'https:' && /\.(gov|leg)\.br$/.test(url.hostname) ? url.href : null
}

/** o próprio documento, ou a página de consulta quando a fonte não tem endereço para ele */
export function fonteDoDocumento(
  caso: Pick<Caso, 'parlamentar_id' | 'cnpj_raiz'>,
  { origem, url }: Pick<DocumentoCaso, 'origem' | 'url'>,
): FonteOficial {
  const exato = enderecoOficial(url)
  if (exato) return { nome: origem === 'cota' ? 'Ver a nota' : 'Ver no PNCP', url: exato }
  switch (origem) {
    case 'cota':
      return caso.parlamentar_id?.startsWith('senado:')
        ? { nome: 'Consulta do Senado', url: 'https://www6g.senado.leg.br/transparencia/sen/' }
        : {
            nome: 'Consulta da Câmara',
            url: 'https://www.camara.leg.br/transparencia/gastos-parlamentares',
          }
    case 'emenda':
      return { nome: 'Consulta de emendas', url: `${PORTAL}/emendas` }
    case 'contrato':
      return { nome: 'Consulta de contratos', url: `${PORTAL}/contratos` }
    case 'licitacao':
      return { nome: 'Consulta de licitações', url: `${PORTAL}/licitacoes` }
    default:
      return {
        nome: 'Portal da Transparência',
        url: caso.cnpj_raiz ? `${PORTAL}/busca?termo=${caso.cnpj_raiz}` : PORTAL,
      }
  }
}

/** nome de cada recurso do coletor (fontes/*.yaml), para quem não conhece os identificadores */
const NOMES: Record<string, string> = {
  'camara.ceap': 'Câmara: cota parlamentar',
  'camara.deputados': 'Câmara: deputados',
  'camara.deputados_detalhe': 'Câmara: cadastro detalhado dos deputados',
  'cgu.ceis': 'CGU: empresas inidôneas e suspensas (CEIS)',
  'cgu.cnep': 'CGU: empresas punidas (CNEP)',
  'cgu.contratos': 'CGU: contratos federais',
  'cgu.emendas': 'CGU: emendas parlamentares',
  'cgu.emendas_convenios': 'CGU: convênios de emendas',
  'cgu.emendas_documentos': 'CGU: pagamentos de emendas',
  'cgu.emendas_favorecidos': 'CGU: favorecidos de emendas',
  'cgu.licitacoes': 'CGU: licitações federais',
  'cgu.licitacoes_participantes': 'CGU: participantes de licitações',
  'ibge.municipios': 'IBGE: municípios',
  'pncp.contratos': 'PNCP: contratos publicados',
  'pncp.contratos_atualizacao': 'PNCP: contratos corrigidos',
  'rfb.cnaes': 'Receita Federal: atividades econômicas (CNAE)',
  'rfb.empresas': 'Receita Federal: empresas',
  'rfb.estabelecimentos': 'Receita Federal: matrizes e filiais',
  'rfb.motivos': 'Receita Federal: motivos da situação cadastral',
  'rfb.municipios': 'Receita Federal: códigos de municípios',
  'rfb.naturezas': 'Receita Federal: naturezas jurídicas',
  'rfb.paises': 'Receita Federal: códigos de países',
  'rfb.qualificacoes': 'Receita Federal: tipos de sócio',
  'rfb.simples': 'Receita Federal: Simples Nacional e MEI',
  'rfb.socios': 'Receita Federal: sócios',
  'senado.ceaps': 'Senado: cota parlamentar',
  'senado.senadores': 'Senado: senadores',
  'tse.bens': 'TSE: bens declarados por candidatos',
  'tse.candidaturas': 'TSE: candidaturas',
  'tse.contas': 'TSE: contas de campanha',
}

export function nomeDaFonte(recurso: string): string {
  return NOMES[recurso] ?? recurso
}
