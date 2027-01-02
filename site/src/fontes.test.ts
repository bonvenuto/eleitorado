import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { fonteDoAlerta, nomeDaFonte } from './fontes'
import { SITE } from './teste/arquivos'
import { exemplo } from './teste/exemplos'
import type { Alerta, Resumo } from './tipos'

const base = exemplo<Resumo>('resumo.json').alertas_recentes[0] as Alerta

describe('fonte oficial de cada alerta', () => {
  it.each(exemplo<Resumo>('resumo.json').alerta_tipos.map((t) => t.tipo))(
    '%s aponta para um site oficial em https',
    (tipo) => {
      const url = new URL(fonteDoAlerta({ ...base, tipo }).url)
      expect(url.protocol).toBe('https:')
      expect(url.hostname).toMatch(/\.(gov|leg)\.br$/)
    },
  )

  it('cota de senador aponta para o Senado; de deputado, para a Câmara', () => {
    const tipo = 'cota_fornecedor_sancionado'
    expect(fonteDoAlerta({ ...base, tipo, parlamentar_id: 'senado:1' }).url).toMatch(/senado\.leg\.br/)
    expect(fonteDoAlerta({ ...base, tipo, parlamentar_id: 'camara:1' }).url).toMatch(/camara\.leg\.br/)
  })

  it('tipo desconhecido cai no Portal da Transparência', () => {
    expect(fonteDoAlerta({ ...base, tipo: 'novo_tipo', cnpj_raiz: null }).url).toBe(
      'https://portaldatransparencia.gov.br',
    )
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
