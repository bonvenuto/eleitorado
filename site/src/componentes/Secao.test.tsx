import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Tabela } from './Secao'

describe('tabela', () => {
  function preparar() {
    render(
      <Tabela
        titulo="Maiores fornecedores"
        colunas={['Fornecedor', 'Documento', 'Despesas', 'Valor']}
        direita={[2, 3]}
        linhas={[{ chave: '1', celulas: ['EMPRESA A', '11.222.333', '12', 'R$ 1.200,00'] }]}
      />,
    )
    return screen.getByRole('table', { name: 'Maiores fornecedores' })
  }

  it('números à direita, com algarismos de largura fixa', () => {
    const celulas = within(preparar()).getAllByRole('cell')
    for (const i of [2, 3]) expect(celulas[i]).toHaveClass('text-right', 'tabular-nums')
    for (const i of [0, 1]) expect(celulas[i]).not.toHaveClass('tabular-nums')
  })

  it('no celular cada linha vira um bloco, sem deixar de ser tabela', () => {
    const tabela = preparar()
    // display: flex tira a semântica de tabela em alguns navegadores; os papéis ficam explícitos
    const linha = within(tabela).getAllByRole('row')[1]
    expect(linha).toHaveAttribute('role', 'row')
    expect(within(tabela).getAllByRole('columnheader')).toHaveLength(4)
    for (const c of within(tabela).getAllByRole('cell')) expect(c).toHaveAttribute('role', 'cell')
    // as colunas do meio levam o nome, já que o cabeçalho some da tela
    const nomes = within(tabela).getAllByText(/^(Documento|Despesas):$/)
    expect(nomes).toHaveLength(2)
    for (const n of nomes) expect(n).toHaveAttribute('aria-hidden', 'true')
  })
})
