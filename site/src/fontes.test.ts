import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { fonteDoDocumento, nomeDaFonte } from './fontes'
import { SITE } from './teste/arquivos'

const caso = { parlamentar_id: 'camara:900001', cnpj_raiz: '11222333' }

describe('fonte oficial de cada documento', () => {
  it('com endereço na fonte, leva ao próprio documento', () => {
    const nota = 'https://www.camara.leg.br/cota-parlamentar/documentos/publ/1/2026/1.pdf'
    expect(fonteDoDocumento(caso, { origem: 'cota', url: nota })).toEqual({
      nome: 'Ver a nota',
      url: nota,
    })
    const contrato = 'https://pncp.gov.br/app/contratos/00394494000136/2026/3081'
    expect(fonteDoDocumento(caso, { origem: 'contrato', url: contrato })).toEqual({
      nome: 'Ver no PNCP',
      url: contrato,
    })
  })

  it.each([
    'https://exemplo.com/nota.pdf',
    'https://www.camara.leg.br.exemplo.com/nota.pdf',
    'http://www.camara.leg.br/nota.pdf',
    'javascript:alert(1)',
    'nota.pdf',
  ])('endereço fora dos sites oficiais (%s): vale a página de consulta', (url) => {
    expect(fonteDoDocumento(caso, { origem: 'cota', url }).url).toBe(
      'https://www.camara.leg.br/transparencia/gastos-parlamentares',
    )
  })

  it.each(['cota', 'emenda', 'contrato', 'licitacao', 'sociedade'] as const)(
    '%s sem endereço: página de consulta de um site oficial',
    (origem) => {
      const url = new URL(fonteDoDocumento(caso, { origem, url: null }).url)
      expect(url.protocol).toBe('https:')
      expect(url.hostname).toMatch(/\.(gov|leg)\.br$/)
    },
  )

  it('cota de senador: Senado; sociedade: busca da empresa', () => {
    const senador = { ...caso, parlamentar_id: 'senado:1' }
    expect(fonteDoDocumento(senador, { origem: 'cota', url: null }).url).toMatch(/senado\.leg\.br/)
    expect(fonteDoDocumento(caso, { origem: 'sociedade', url: null }).url).toMatch(/termo=11222333$/)
  })
})

describe('nome de cada fonte', () => {
  const pasta = path.join(SITE, '../fontes')
  const recursos = readdirSync(pasta)
    .filter((arquivo) => arquivo.endsWith('.yaml'))
    .flatMap((arquivo) => {
      const ids = readFileSync(path.join(pasta, arquivo), 'utf-8').matchAll(/^ *- id: (\w+)/gm)
      return [...ids].map(([, id]) => `${path.basename(arquivo, '.yaml')}.${id}`)
    })

  it('acha os recursos do coletor', () => {
    expect(recursos).toContain('camara.ceap')
    expect(recursos.length).toBeGreaterThanOrEqual(30)
  })

  it.each(recursos)('%s tem nome legível (fonte nova: acrescente em src/fontes.ts)', (id) => {
    expect(nomeDaFonte(id)).not.toContain(id)
  })

  it('recurso desconhecido: mostra o identificador', () => {
    expect(nomeDaFonte('novo.recurso')).toBe('novo.recurso')
  })
})
