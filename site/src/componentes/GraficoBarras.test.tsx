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
      <GraficoBarras titulo="Cota por ano" rotuloColuna="Ano" barras={barras} destaque="2026" />,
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

  it('a barra em destaque sai em branco e as outras em cinza', () => {
    const { container } = render(
      <GraficoBarras titulo="Cota por ano" rotuloColuna="Ano" barras={barras} destaque="2026" />,
    )
    const cores = [...container.querySelectorAll('rect')].map((r) => r.getAttribute('fill'))
    expect(cores).toContain('#ffffff')
    expect(cores).toContain('#b2b2b2')
  })

  it('cada barra vertical mostra o valor', () => {
    const { container } = render(
      <GraficoBarras
        titulo="Cota por ano"
        rotuloColuna="Ano"
        barras={[...barras, { rotulo: '2027', valor: -412300 }]}
      />,
    )
    const textos = [...container.querySelectorAll('svg text')].map((t) => t.textContent)
    expect(textos).toEqual(expect.arrayContaining(['300', '1,2\u00a0mil', '-412,3\u00a0mil']))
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

  it('anos demais para a largura: troca para barras deitadas', () => {
    const anos = Array.from({ length: 19 }, (_, i) => ({ rotulo: String(2008 + i), valor: 1000 * (i + 1) }))
    const { container } = render(
      <GraficoBarras titulo="Cota por ano" rotuloColuna="Ano" barras={anos} destaque="2026" />,
    )
    expect(container.querySelector('svg')).toBeNull()
    expect(container.querySelectorAll('[data-barra]')).toHaveLength(19)
  })

  it('sem dados', () => {
    render(<GraficoBarras titulo="Cota por ano" rotuloColuna="Ano" barras={[]} />)
    expect(screen.getByText('Sem dados.')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
