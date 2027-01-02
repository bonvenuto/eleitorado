/** Fonte oficial de cada alerta, para o leitor conferir (spec do site, seção 6). */
import type { Alerta } from './tipos'

export interface FonteOficial {
  nome: string
  url: string
}

const PORTAL = 'https://portaldatransparencia.gov.br'

export function fonteDoAlerta(alerta: Alerta): FonteOficial {
  const { tipo } = alerta
  if (tipo.startsWith('cota_')) {
    return alerta.parlamentar_id?.startsWith('senado:')
      ? { nome: 'Senado Federal (cota parlamentar)', url: 'https://www6g.senado.leg.br/transparencia/sen/' }
      : {
          nome: 'Câmara dos Deputados (cota parlamentar)',
          url: 'https://www.camara.leg.br/transparencia/gastos-parlamentares',
        }
  }
  if (tipo.startsWith('emenda_')) return { nome: 'Portal da Transparência (emendas)', url: `${PORTAL}/emendas` }
  if (tipo.startsWith('contrato_')) return { nome: 'Portal da Transparência (contratos)', url: `${PORTAL}/contratos` }
  if (tipo.startsWith('licitacao_')) return { nome: 'Portal da Transparência (licitações)', url: `${PORTAL}/licitacoes` }
  if (alerta.cnpj_raiz) {
    return { nome: 'Portal da Transparência', url: `${PORTAL}/busca?termo=${alerta.cnpj_raiz}` }
  }
  return { nome: 'Portal da Transparência', url: PORTAL }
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
