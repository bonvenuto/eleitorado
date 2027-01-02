import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BarrasPorAno } from './BarrasPorAno'

const anos = (...valores: number[]) => valores.map((valor, i) => ({ ano: 2016 + i, valor }))
const textos = (raiz: HTMLElement) => [...raiz.querySelectorAll('text')].map((t) => t.textContent)
const barras = (raiz: HTMLElement) => [...raiz.querySelectorAll('rect')]
const numero = (elemento: Element | undefined, nome: string) => Number(elemento?.getAttribute(nome))

function renderizar(props: Partial<Parameters<typeof BarrasPorAno>[0]> = {}) {
  return render(<BarrasPorAno anos={anos(10, 40, 20)} largura={600} altura={100} {...props} />).container
}

describe('barras por ano', () => {
  it('altura proporcional à maior, todas na mesma base', () => {
    const [a, b, c] = barras(renderizar())
    expect([a, b, c].map((r) => numero(r, 'height'))).toEqual([25, 100, 50])
    const base = numero(a, 'y') + numero(a, 'height')
    expect(numero(b, 'y') + numero(b, 'height')).toBe(base)
  })

  it('negativo desce a partir do zero, na mesma escala', () => {
    const [a, b] = barras(renderizar({ anos: anos(75, -25), comValores: true }))
    expect(numero(a, 'height')).toBe(75)
    expect(numero(b, 'height')).toBe(25)
    expect(numero(b, 'y')).toBe(numero(a, 'y') + numero(a, 'height'))
  })

  it('o ano parcial sai em claro', () => {
    const classes = barras(renderizar({ parcial: 2018 })).map((r) => r.getAttribute('class'))
    expect(classes).toEqual(['fill-marca', 'fill-marca', 'fill-marca-clara stroke-marca'])
  })

  it('valores e anos só quando pedidos', () => {
    expect(textos(renderizar())).toEqual(['2016', '2017', '2018'])
    expect(textos(renderizar({ comValores: true, eixo: 'nenhum' }))).toEqual(['10', '40', '20'])
    expect(textos(renderizar({ eixo: 'pontas' }))).toEqual(['2016', '2018'])
  })

  it('sem espaço: anos com dois dígitos e só o maior valor, em módulo', () => {
    const raiz = renderizar({ anos: anos(1, -9, 3, 0), largura: 100, comValores: true })
    expect(textos(raiz)).toEqual(['’16', '’17', '’18', '’19', '-9'])
  })

  it('o valor da ponta não sai do gráfico', () => {
    const raiz = renderizar({ anos: anos(1, 2, 3, 123_400_000), largura: 120, comValores: true })
    const valor = [...raiz.querySelectorAll('text')].at(-1)
    expect(valor).toHaveTextContent('123,4 mi')
    expect(numero(valor, 'x') + (valor?.textContent?.length ?? 0) * 4.2).toBeLessThanOrEqual(120)
  })

  it('tudo zero: sem barra e sem quebrar', () => {
    const raiz = renderizar({ anos: anos(0, 0), comValores: true })
    expect(barras(raiz).map((r) => numero(r, 'height'))).toEqual([0, 0])
    expect(raiz.innerHTML).not.toContain('NaN')
  })
})
