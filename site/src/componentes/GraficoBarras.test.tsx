import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { GraficoBarras } from './GraficoBarras'

const barras = [
  { rotulo: '2025', valor: 300 },
  { rotulo: '2026', valor: 1200 },
]

describe('gráfico de barras', () => {
  it('desenha o gráfico e esconde a tabela até o clique', async () => {
    const usuario = userEvent.setup()
    const { container } = render(
      <GraficoBarras titulo="Cota por ano" rotuloColuna="Ano" barras={barras} />,
    )
    expect(screen.getByRole('img', { name: /Cota por ano/ })).toBeInTheDocument()
    expect(container.querySelector('svg')).not.toBeNull()
    expect(screen.queryByRole('table')).toBeNull()

    const botao = screen.getByRole('button', { name: 'Ver tabela: Cota por ano' })
    expect(botao).toHaveAttribute('aria-expanded', 'false')
    await usuario.click(botao)
    expect(botao).toHaveAttribute('aria-expanded', 'true')

    const tabela = screen.getByRole('table', { name: 'Cota por ano' })
    const linhas = within(tabela).getAllByRole('row')
    expect(linhas[0]).toHaveTextContent('AnoValor')
    expect(linhas[1]).toHaveTextContent('2025R$ 300,00')
    expect(linhas[2]).toHaveTextContent('2026R$ 1.200,00')
  })

  it('funciona pelo teclado', async () => {
    const usuario = userEvent.setup()
    render(<GraficoBarras titulo="Cota por ano" rotuloColuna="Ano" barras={barras} />)
    await usuario.tab()
    expect(screen.getByRole('button', { name: /Ver tabela/ })).toHaveFocus()
    await usuario.keyboard('{Enter}')
    expect(screen.getByRole('table', { name: 'Cota por ano' })).toBeInTheDocument()
  })

  it('o ano em curso sai em claro com contorno, e o texto diz que é parcial', () => {
    const { container } = render(
      <GraficoBarras titulo="Cota por ano" rotuloColuna="Ano" barras={barras} parcial="2026" />,
    )
    const [fechado, emCurso] = [...container.querySelectorAll('rect')]
    expect(fechado).toHaveClass('fill-marca')
    expect(emCurso).toHaveClass('fill-marca-clara', 'stroke-marca')
    expect(screen.getByText('2026 ainda não acabou: o valor é parcial.')).toBeInTheDocument()
  })

  it('sem ano em curso entre as barras, não fala em parcial', () => {
    render(<GraficoBarras titulo="Cota por ano" rotuloColuna="Ano" barras={barras} parcial="2027" />)
    expect(screen.queryByText(/parcial/)).toBeNull()
  })

  const textos = (c: HTMLElement) => [...c.querySelectorAll('svg text')].map((t) => t.textContent)
  const caixas = (c: HTMLElement) =>
    [...c.querySelectorAll('rect')].map((r) => ({
      y: Number(r.getAttribute('y')),
      altura: Number(r.getAttribute('height')),
    }))

  it('cada barra em pé mostra o valor', () => {
    const { container } = render(
      <GraficoBarras
        titulo="Cota por ano"
        rotuloColuna="Ano"
        barras={[...barras, { rotulo: '2027', valor: -412300 }]}
      />,
    )
    expect(textos(container)).toEqual(
      expect.arrayContaining(['300', '1,2\u00a0mil', '-412,3\u00a0mil', '2025', '2026', '2027']),
    )
  })

  it('a altura é proporcional ao valor, e o negativo desce do zero', () => {
    const { container } = render(
      <GraficoBarras
        titulo="Saldo"
        rotuloColuna="Ano"
        barras={[
          { rotulo: '2024', valor: 300 },
          { rotulo: '2025', valor: 100 },
          { rotulo: '2026', valor: -100 },
        ]}
      />,
    )
    const [a, b, c] = caixas(container)
    if (!a || !b || !c) throw new Error('faltam barras')
    expect(a.altura / b.altura).toBeCloseTo(3)
    expect(c.altura).toBeCloseTo(b.altura)
    expect(a.y + a.altura).toBeCloseTo(c.y)
    expect(b.y + b.altura).toBeCloseTo(c.y)
  })

  it('valor zero ou um só ano não quebram o desenho', () => {
    const { container } = render(
      <GraficoBarras titulo="Zero" rotuloColuna="Ano" barras={[{ rotulo: '2026', valor: 0 }]} />,
    )
    expect(caixas(container)).toEqual([{ y: expect.any(Number), altura: 0 }])
    expect(container.innerHTML).not.toContain('NaN')
    expect(Number(container.querySelector('rect')?.getAttribute('width'))).toBeLessThanOrEqual(56)
  })

  const categorias = [
    { rotulo: 'MANUTENÇÃO DE ESCRITÓRIO DE APOIO À ATIVIDADE PARLAMENTAR', valor: 750000 },
    { rotulo: 'PASSAGEM AÉREA - RPA', valor: -250000 },
  ]

  it('barras deitadas: rótulo inteiro e valor em cada uma', () => {
    render(
      <GraficoBarras titulo="Por categoria" rotuloColuna="Categoria" horizontal barras={categorias} />,
    )
    const grafico = screen.getByRole('img', { name: /Por categoria/ })
    expect(grafico).toHaveTextContent('MANUTENÇÃO DE ESCRITÓRIO DE APOIO À ATIVIDADE PARLAMENTAR')
    expect(grafico).toHaveTextContent('R$ 750 mil')
    expect(grafico).toHaveTextContent('-R$ 250 mil')
  })

  it('barras deitadas: o negativo sai do zero para a esquerda, dentro do gráfico', () => {
    const { container } = render(
      <GraficoBarras titulo="Por categoria" rotuloColuna="Categoria" horizontal barras={categorias} />,
    )
    const caixas = [...container.querySelectorAll<HTMLElement>('[data-barra]')].map((b) => [
      b.style.left,
      b.style.width,
    ])
    // de -250 mil a 750 mil, o zero fica a 25% da largura
    expect(caixas).toEqual([
      ['25%', '75%'],
      ['0%', '25%'],
    ])
  })

  it('anos demais para a largura: dois dígitos no ano e só o maior valor escrito', () => {
    const anos = Array.from({ length: 19 }, (_, i) => ({ rotulo: String(2008 + i), valor: 1000 * (i + 1) }))
    const { container } = render(
      <GraficoBarras titulo="Cota por ano" rotuloColuna="Ano" barras={anos} />,
    )
    expect(container.querySelectorAll('rect')).toHaveLength(19)
    expect(textos(container)).toEqual([...anos.map((a) => `’${a.rotulo.slice(2)}`), '19\u00a0mil'])
  })

  it('anos demais com valores negativos: escreve o maior em módulo', () => {
    const anos = Array.from({ length: 19 }, (_, i) => ({ rotulo: String(2008 + i), valor: -1000 * (i + 1) }))
    const { container } = render(
      <GraficoBarras titulo="Cota por ano" rotuloColuna="Ano" barras={anos} />,
    )
    expect(textos(container)).toContain('-19\u00a0mil')
    expect(textos(container)).not.toContain('-1\u00a0mil')
  })

  it('sem dados', () => {
    render(<GraficoBarras titulo="Cota por ano" rotuloColuna="Ano" barras={[]} />)
    expect(screen.getByText('Sem dados.')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
