import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderizarComRotas } from '../teste/rotas'
import { Reguas } from './Reguas'

const larguras = (raiz: HTMLElement) =>
  [...raiz.querySelectorAll<HTMLElement>('[data-barra]')].map((b) => b.style.width)

describe('réguas', () => {
  it('nome, detalhe, valor e barra proporcional à maior', () => {
    const { container } = renderizarComRotas(
      <Reguas
        rotulo="Teste"
        itens={[
          { nome: 'Empresa A', valor: 250_000, para: '/empresa/11222333', detalhe: '2 notas' },
          { nome: 'Empresa B', valor: 62_500 },
          { nome: 'Estorno', valor: -500 },
        ]}
      />,
    )
    const [a, b, c] = within(screen.getByRole('list', { name: 'Teste' })).getAllByRole('listitem')
    expect(a).toHaveTextContent(/Empresa A 2 notas R\$\s250 mil/)
    expect(screen.getByRole('link', { name: 'Empresa A' })).toHaveAttribute('href', '/empresa/11222333')
    expect(b).toHaveTextContent(/R\$\s62,5 mil/)
    // estorno maior que o gasto: valor com sinal, régua vazia
    expect(c).toHaveTextContent(/-R\$\s500,00/)
    expect(larguras(container)).toEqual(['100%', '25%', '0%'])
  })

  it('10 itens; o botão mostra o resto e leva o foco ao primeiro novo', async () => {
    const itens = Array.from({ length: 13 }, (_, i) => ({ nome: `Item ${i + 1}`, valor: 13 - i }))
    const { usuario } = renderizarComRotas(<Reguas rotulo="Teste" itens={itens} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(10)
    await usuario.click(screen.getByRole('button', { name: 'Mostrar mais 3 itens: Teste' }))
    const linhas = screen.getAllByRole('listitem')
    expect(linhas).toHaveLength(13)
    expect(linhas[10]).toHaveFocus()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
