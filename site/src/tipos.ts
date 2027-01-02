/**
 * Tipos dos arquivos do site, espelho de site/esquemas/*.schema.json (esquema 1).
 * Datas: "AAAA-MM-DD"; instantes: "AAAA-MM-DDTHH:MM:SSZ"; valores em reais.
 */

export type Casa = 'camara' | 'senado'
export type Correspondencia = 'forte' | 'fraca'

export interface Alerta {
  alerta_id: string
  /** nome do mart sem o prefixo `alerta_` (ex.: `cota_fornecedor_sancionado`) */
  tipo: string
  data: string | null
  valor: number | null
  /** `camara:204554` ou `senado:5672` */
  parlamentar_id: string | null
  parlamentar_nome: string | null
  cnpj_raiz: string | null
  empresa_nome: string | null
  /** a segunda empresa, só em `licitacao_socios_em_comum` */
  cnpj_raiz_2: string | null
  empresa_nome_2: string | null
  descricao: string
  correspondencia: Correspondencia
  regra: string
}

/** alertas de um parlamentar ou empresa: os 200 mais recentes e o total */
export interface Alertas {
  total: number
  itens: Alerta[]
}

export type Aba = 'parlamentares' | 'orgaos'

/** documentos do mesmo tipo, com a mesma empresa e o mesmo parlamentar, autor ou órgão */
export interface Caso {
  caso_id: string
  aba: Aba
  tipo: string
  /** nulo também quando o autor da emenda não é um parlamentar do cadastro (bancada, comissão) */
  parlamentar_id: string | null
  parlamentar_nome: string | null
  casa: Casa | null
  partido: string | null
  uf: string | null
  /** só na aba `orgaos` */
  orgao_nome: string | null
  cnpj_raiz: string | null
  empresa_nome: string | null
  cnpj_raiz_2: string | null
  empresa_nome_2: string | null
  documentos: number
  sancoes: number
  /** soma dos documentos, cada um contado uma vez */
  valor: number | null
  /** documento mais recente, sem contar data futura (erro de digitação na fonte) */
  data: string | null
  /** algum documento tem correspondência fraca */
  fraca: boolean
}

/** casos de um parlamentar ou empresa: os 200 mais recentes e o total */
export interface Casos {
  total: number
  itens: Caso[]
}

export interface ParlamentarResumo {
  id: string
  nome: string | null
  casa: Casa
  uf: string | null
  partido: string | null
  foto: string | null
  legislaturas: number[]
}

export interface AlertaTipo {
  tipo: string
  titulo: string
  explicacao: string
  cautela: string
  ordem: number
  quantidade: number
  casos?: number
  documentos?: number
  /** a regra do alerta, igual em todos do tipo; nula quando o tipo não tem alerta */
  regra?: string | null
}

export interface Fonte {
  recurso_id: string
  cadencia: string | null
  ultimo_sucesso: string | null
  status: string | null
  atraso_horas: number | null
  situacao: 'ok' | 'aviso' | 'erro'
}

export interface FonteReduzida {
  recurso_id: string
  competencia: string | null
  coletada_em: string | null
  linhas_antes: number | null
  linhas_depois: number | null
  variacao_pct: number | null
  /** o coletor recusou a carga: o site continua com os dados da anterior */
  recusada: boolean
}

/** resumo.json */
export interface ValorDoAno {
  ano: number
  valor: number
}

export interface Resumo {
  esquema: 1
  gerado_em: string
  dados_ate: {
    cota: string | null
    emendas: string | null
    contratos: string | null
    /** competência "AAAA-MM" */
    receita: string | null
  }
  totais: {
    cota: number
    emendas_pago: number
    contratos: number
    parlamentares: number
    empresas: number
  }
  alerta_tipos: AlertaTipo[]
  /** arquivo antigo: nenhuma tela lê */
  alertas_recentes?: Alerta[]
  /** os 10 casos mais recentes da aba `parlamentares` */
  casos_recentes?: Caso[]
  /** cota e emendas de 2016 ao ano em curso, sem buraco; contratos só no total */
  series?: {
    cota: ValorDoAno[]
    emendas: ValorDoAno[]
    contratos: { desde: number; quantidade: number; empresas: number }
  }
  fontes: Fonte[]
  fontes_reduzidas: FonteReduzida[]
}

/** busca/parlamentares.json */
export interface BuscaParlamentares {
  esquema: 1
  parlamentares: ParlamentarResumo[]
}

export interface EmpresaNaBusca {
  raiz: string
  nome: string | null
  uf: string | null
  situacao: string | null
}

/** busca/empresas/p_<prefixo>.json */
export interface BuscaEmpresas {
  esquema: 1
  prefixo: string
  subdividido: boolean
  empresas: EmpresaNaBusca[]
}

export interface Parlamentar extends ParlamentarResumo {
  url_oficial: string
}

/** parlamentar/<casa>-<id>.json */
export interface ArquivoParlamentar {
  esquema: 1
  parlamentar: Parlamentar
  cota: {
    total: number
    por_ano: { ano: number; valor: number }[]
    por_categoria: { categoria: string | null; valor: number }[]
    fornecedores: {
      nome: string | null
      /** CNPJ completo ou CPF mascarado (`***.456.789-**`) */
      documento: string | null
      cnpj_raiz: string | null
      valor: number
      despesas: number
    }[]
  }
  emendas: {
    total_pago: number
    por_ano: { ano: number; pago: number }[]
    favorecidos: {
      nome: string | null
      documento: string | null
      cnpj_raiz: string | null
      pago: number
    }[]
  }
  /** campo antigo: nenhuma tela lê */
  alertas?: Alertas
  casos?: Casos
}

export interface Cadastro {
  razao_social: string | null
  natureza_juridica: string | null
  porte: string | null
  capital_social: number | null
  abertura: string | null
  situacao: string | null
  data_situacao: string | null
  motivo_situacao: string | null
  atividade: string | null
  municipio: string | null
  uf: string | null
  optante_simples: boolean | null
  optante_mei: boolean | null
  estabelecimentos: number | null
  /** só a contagem: os sócios nunca vão para o site */
  socios: number | null
  matriz_cnpj: string | null
  url_portal: string | null
  /** competência "AAAA-MM" da base da Receita */
  competencia_receita: string | null
}

export interface Sancao {
  sancao_id: string
  cadastro: string | null
  categoria: string | null
  orgao: string | null
  inicio: string | null
  fim: string | null
  vigente: boolean
}

export interface Empresa {
  cadastro: Cadastro
  cota: {
    total: number
    parlamentares: { parlamentar_id: string; nome: string | null; valor: number }[]
  }
  emendas: {
    total_pago: number
    autores: { autor: string | null; parlamentar_id: string | null; pago: number }[]
  }
  contratos: {
    total: number
    quantidade: number
    orgaos: { orgao: string | null; valor: number; contratos: number }[]
  }
  licitacoes: { vencidas: number }
  sancoes: Sancao[]
  /** campo antigo: nenhuma tela lê */
  alertas?: Alertas
  casos?: Casos
}

/** empresa/b_<bloco>.json: empresas cuja raiz começa pelo bloco, por raiz */
export interface BlocoEmpresas {
  esquema: 1
  bloco: string
  empresas: Record<string, Empresa>
}

/** alertas/<tipo>/<pagina>.json */
export interface PaginaAlertas {
  esquema: 1
  tipo: string
  pagina: number
  paginas: number
  total: number
  alertas: Alerta[]
}

/** casos/indice-<aba>.json: uma posição por caso em cada coluna, do mais recente ao mais antigo */
export interface IndiceCasos {
  esquema: 1
  aba: Aba
  total: number
  tipos: string[]
  parlamentares: {
    parlamentar_id: string | null
    nome: string | null
    casa: Casa | null
    partido: string | null
    uf: string | null
  }[]
  orgaos: string[]
  empresas: { raiz: string | null; nome: string | null }[]
  casos: {
    caso_id: string[]
    /** tipo, parlamentar, orgao, empresa e empresa_2: posição na lista do arquivo */
    tipo: number[]
    parlamentar: (number | null)[]
    orgao: (number | null)[]
    empresa: number[]
    empresa_2: (number | null)[]
    documentos: number[]
    sancoes: number[]
    valor: (number | null)[]
    data: (string | null)[]
    fraca: boolean[]
  }
}

export interface DocumentoCaso {
  /** em contrato e licitação da CGU, `cgu:<ug>:<modalidade>:<numero>` */
  documento_id: string
  origem: 'cota' | 'emenda' | 'contrato' | 'licitacao' | 'sociedade'
  data: string | null
  valor: number | null
  /** nota na Câmara ou contrato no PNCP */
  url: string | null
  correspondencia: Correspondencia
  /** desde quando a empresa está irregular ou aberta, nos tipos sobre a Receita */
  periodo_inicio: string | null
  /** só nos documentos sem sanção */
  descricao: string | null
  alertas: { alerta_id: string; sancao_id: string | null }[]
}

export interface SancaoCaso {
  sancao_id: string
  cadastro: string | null
  categoria: string | null
  orgao: string | null
  inicio: string | null
  fim: string | null
  /** a quem a sanção se aplica, como está no cadastro */
  alcance: string | null
}

export interface DetalheCaso {
  documentos: DocumentoCaso[]
  sancoes: SancaoCaso[]
}

/** casos/detalhe/<xx>.json: os casos cujo `caso_id` começa pelo bloco */
export interface DetalheCasos {
  esquema: 1
  bloco: string
  casos: Record<string, DetalheCaso>
}
