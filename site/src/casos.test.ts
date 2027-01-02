import { describe, expect, it } from 'vitest'
import {
  abaDoTipo,
  casosDoIndice,
  faixasDeNumeros,
  filtrarCasos,
  filtrosDoEndereco,
  quantidadeDeDocumentos,
  rotuloDoTipo,
  tipoExisteNaAba,
} from './casos'
import { exemplo } from './teste/exemplos'
import type { Caso, IndiceCasos, Resumo } from './tipos'

const parlamentares = casosDoIndice(exemplo<IndiceCasos>('casos/indice-parlamentares.json'))
const orgaos = casosDoIndice(exemplo<IndiceCasos>('casos/indice-orgaos.json'))
const ids = (casos: Caso[]) => casos.map((c) => c.caso_id)

describe('índice em colunas', () => {
  it('cada posição vira um caso, igual ao do resumo', () => {
    expect(parlamentares[0]).toEqual(exemplo<Resumo>('resumo.json').casos_recentes?.[0])
  })

  it('órgão e segunda empresa', () => {
    expect(orgaos[1]).toMatchObject({
      caso_id: 'b20000000003',
      aba: 'orgaos',
      tipo: 'licitacao_socios_em_comum',
      parlamentar_nome: null,
      orgao_nome: 'MINISTERIO EXEMPLO',
      cnpj_raiz: '11222333',
      cnpj_raiz_2: '44555666',
      empresa_nome_2: 'EMPREITEIRA MODELO SA',
    })
  })
})

describe('busca e filtros', () => {
  const [ana, joao] = parlamentares as [Caso, Caso]

  it.each([
    ['ana', [ana.caso_id]],
    ['Ána exemplo', [ana.caso_id]],
    ['ana joao', []],
    ['empresa joao', [joao.caso_id]],
    ['11.222.333/0001-81', ids(parlamentares)],
    ['11222333', ids(parlamentares)],
    ['112', ids(parlamentares)],
    ['99888777', []],
    ['  ', ids(parlamentares)],
  ])('busca "%s"', (q, esperados) => {
    expect(ids(filtrarCasos(parlamentares, { q }))).toEqual(esperados)
  })

  it('acha pelo órgão e pela segunda empresa', () => {
    expect(ids(filtrarCasos(orgaos, { q: 'ministerio empreiteira' }))).toEqual(['b20000000003'])
    expect(ids(filtrarCasos(orgaos, { q: '44555666' }))).toEqual(['b20000000003'])
  })

  it('tipo, casa, partido e UF se somam', () => {
    expect(ids(filtrarCasos(parlamentares, { casa: 'senado' }))).toEqual([joao.caso_id])
    expect(ids(filtrarCasos(parlamentares, { partido: 'PEX', uf: 'DF' }))).toEqual([ana.caso_id])
    expect(ids(filtrarCasos(parlamentares, { partido: 'PEX', uf: 'SP' }))).toEqual([])
    expect(ids(filtrarCasos(parlamentares, { tipo: 'parlamentar_socio_fornecedor' }))).toEqual([
      joao.caso_id,
    ])
  })
})

describe('abas e tipos', () => {
  it('todo tipo do resumo tem rótulo curto, unidade e aba', () => {
    for (const { tipo } of exemplo<Resumo>('resumo.json').alerta_tipos) {
      expect(rotuloDoTipo(tipo)).not.toBe(tipo)
      expect(tipoExisteNaAba(tipo, 'parlamentares') || tipoExisteNaAba(tipo, 'orgaos')).toBe(true)
    }
  })

  it('tipo novo nos dados: aparece com o identificador', () => {
    expect(rotuloDoTipo('tipo_novo')).toBe('tipo_novo')
    expect(quantidadeDeDocumentos('tipo_novo', 2)).toBe('2 documentos')
  })

  it('a aba de um tipo; Parlamentares quando existe nas duas', () => {
    expect(abaDoTipo('contrato_fornecedor_sancionado')).toBe('orgaos')
    expect(abaDoTipo('licitacao_socios_em_comum')).toBe('orgaos')
    expect(abaDoTipo('cota_fornecedor_sancionado')).toBe('parlamentares')
    expect(abaDoTipo('empresa_recem_aberta')).toBe('parlamentares')
  })

  it('unidade do documento, no singular e no plural', () => {
    expect(quantidadeDeDocumentos('cota_fornecedor_sancionado', 1)).toBe('1 nota')
    expect(quantidadeDeDocumentos('licitacao_vencedor_sancionado', 1234)).toBe('1.234 licitações')
  })
})

describe('endereço', () => {
  const ler = (busca: string) => filtrosDoEndereco(new URLSearchParams(busca))

  it('sem nada: Parlamentares', () => {
    expect(ler('')).toEqual({
      aba: 'parlamentares', q: '', tipo: '', casa: '', partido: '', uf: '', caso: '',
    })
  })

  it('link antigo: a aba é a do tipo, e a página é ignorada', () => {
    expect(ler('tipo=contrato_fornecedor_sancionado&pagina=3')).toMatchObject({
      aba: 'orgaos',
      tipo: 'contrato_fornecedor_sancionado',
    })
    expect(ler('tipo=pagamento_empresa_irregular').aba).toBe('parlamentares')
  })

  it('a aba do endereço vale; aba desconhecida não', () => {
    expect(ler('aba=orgaos').aba).toBe('orgaos')
    expect(ler('aba=outra').aba).toBe('parlamentares')
  })

  it('casa, partido e UF só valem em Parlamentares', () => {
    expect(ler('aba=orgaos&casa=senado&partido=PEX&uf=DF')).toMatchObject({
      casa: '', partido: '', uf: '',
    })
    expect(ler('casa=senado&partido=PEX&uf=DF')).toMatchObject({
      casa: 'senado', partido: 'PEX', uf: 'DF',
    })
  })
})

describe('faixas de números', () => {
  it.each([
    [[2], '2'],
    [[1, 2], '1 e 2'],
    [[3, 4, 5, 6], '3 a 6'],
    [[1, 3, 4, 5, 9], '1, 3 a 5 e 9'],
  ])('%j → %s', (numeros, texto) => {
    expect(faixasDeNumeros(numeros)).toBe(texto)
  })
})
