import { describe, expect, it } from 'vitest'
import { linhaDoTempo } from './linhaDoTempo'
import type { DocumentoCaso, SancaoCaso } from './tipos'

const doc = (data: string | null, periodo_inicio: string | null = null) =>
  ({ data, periodo_inicio }) as DocumentoCaso
const sancao = (inicio: string | null, fim: string | null) => ({ inicio, fim }) as SancaoCaso
const montar = (documentos: DocumentoCaso[], sancoes: SancaoCaso[], ate = '2027-01-02') => {
  const linha = linhaDoTempo({ documentos, sancoes }, ate)
  if (!linha) throw new Error('sem linha do tempo')
  return linha
}

describe('linha do tempo', () => {
  it('sem período que gere o alerta (documento inválido, sócios): não existe', () => {
    expect(linhaDoTempo({ documentos: [doc('2024-01-01')], sancoes: [] }, '2027-01-02')).toBeNull()
  })

  it('sem documento com data: não existe', () => {
    expect(
      linhaDoTempo({ documentos: [doc(null)], sancoes: [sancao('2024-01-01', null)] }, '2027-01-02'),
    ).toBeNull()
  })

  it('um documento só: 12 meses, com o documento no meio', () => {
    const linha = montar([doc('2024-07-01')], [sancao('2024-06-20', '2024-07-10')])
    expect(linha.dias).toBe(366)
    expect(linha.marcas[0]).toBeCloseTo(0.5, 2)
  })

  it('todas as sanções viram barra, na ordem da lista, cortadas nas pontas do eixo', () => {
    const linha = montar(
      [doc('2022-01-01'), doc('2024-01-01')],
      [sancao('2010-01-01', '2023-01-01'), sancao('2023-06-01', '2040-01-01')],
    )
    expect(linha.periodos).toHaveLength(2)
    expect(linha.periodos[0]?.de).toBe(0)
    expect(linha.periodos[0]?.ate).toBeLessThan(1)
    expect(linha.periodos[1]?.ate).toBe(1)
    // o eixo não passa da data dos dados, mesmo com sanção até 2040
    expect(linha.fim).toBe('2027-01-02')
  })

  it('sanção sem data final vai até a data dos dados', () => {
    const linha = montar([doc('2022-01-01'), doc('2024-01-01')], [sancao('2021-12-01', null)])
    expect(linha.fim).toBe('2027-01-02')
    expect(linha.periodos[0]?.ate).toBe(1)
  })

  it('sem sanção, o período é o da Receita: um por data diferente', () => {
    const linha = montar(
      [doc('2022-01-01', '2021-01-01'), doc('2024-01-01', '2023-05-01'), doc('2024-02-01', '2023-05-01')],
      [],
    )
    expect(linha.periodos).toHaveLength(2)
    expect(linha.marcas).toHaveLength(3)
  })

  it('documento com data futura (erro na fonte) não estica o eixo', () => {
    const linha = montar([doc('2024-01-01'), doc('2099-01-01')], [sancao('2023-01-01', '2024-06-01')])
    expect(linha.marcas).toHaveLength(1)
    expect(linha.fim < '2025-12-31').toBe(true)
  })

  it('um traço por virada de ano dentro do eixo', () => {
    const linha = montar([doc('2022-06-01'), doc('2024-06-01')], [sancao('2022-01-01', '2024-07-01')])
    expect(linha.anos.map((a) => a.ano)).toEqual([2023, 2024])
  })
})
