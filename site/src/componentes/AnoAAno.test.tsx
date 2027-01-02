import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderizarComRotas } from '../teste/rotas'
import { AnoAAno, anosEmComum } from './AnoAAno'

const COTA = { titulo: 'Cota usada', anos: [{ ano: 2019, valor: 10 }, { ano: 2022, valor: 30 }], parcial: 2026 }
const EMENDAS = { titulo: 'Emendas pagas', anos: [{ ano: 2021, valor: 5 }, { ano: 2026, valor: 9 }], parcial: 2026 }

describe('ano a ano', () => {
  it('os anos vão do primeiro ao último com valor em alguma série, sem buraco', () => {
    expect(anosEmComum([COTA, EMENDAS])).toEqual([2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026])
    expect(anosEmComum([{ ...COTA, anos: [{ ano: 2018, valor: 0 }, ...COTA.anos] }])[0]).toBe(2019)
    expect(anosEmComum([])).toEqual([])
  })

  it('os dois gráficos têm uma barra para cada ano em comum', () => {
    const { container } = renderizarComRotas(<AnoAAno series={[COTA, EMENDAS]} />)
    const graficos = [...container.querySelectorAll('svg')]
    expect(graficos.map((g) => g.querySelectorAll('rect').length)).toEqual([8, 8])
    expect(screen.getByText(/2026 em claro/)).toHaveTextContent('Cada gráfico tem a própria escala.')
  })

  it('tabela com os mesmos números, sob pedido', async () => {
    const { usuario } = renderizarComRotas(<AnoAAno series={[COTA, EMENDAS]} />)
    expect(screen.queryByRole('table')).toBeNull()
    await usuario.click(screen.getByRole('button', { name: 'Ver como tabela' }))
    const linhas = within(screen.getByRole('table', { name: 'Ano a ano' })).getAllByRole('row')
    expect(linhas).toHaveLength(9)
    expect(linhas[1]).toHaveTextContent(/2019.*R\$\s10,00.*R\$\s0,00/)
  })

  it('série sem valor não tem gráfico; ano fechado não é parcial', () => {
    const { container } = renderizarComRotas(<AnoAAno series={[COTA, { ...EMENDAS, anos: [] }]} />)
    expect(container.querySelectorAll('svg')).toHaveLength(1)
    expect(screen.queryByText(/em claro/)).toBeNull()
    expect(screen.queryByText(/própria escala/)).toBeNull()
  })
})
