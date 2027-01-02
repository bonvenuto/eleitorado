import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { REDE, servir } from '../teste/exemplos'
import { renderizarComRotas, renderizarSite } from '../teste/rotas'
import { CaixaBusca } from './CaixaBusca'

function preparar(rota = '/') {
  const tela = renderizarComRotas(<CaixaBusca />, rota)
  const caixa = screen.getByRole('searchbox', { name: 'Buscar parlamentar, empresa ou CNPJ' })
  return { ...tela, caixa }
}

describe('caixa de busca', () => {
  it('acha parlamentar pelo nome', async () => {
    const { usuario, caixa } = preparar()
    await usuario.type(caixa, 'ana')
    const lista = await screen.findByRole('list', { name: 'Parlamentares encontrados' })
    expect(within(lista).getByRole('link', { name: /ANA EXEMPLO/ })).toHaveAttribute(
      'href',
      '/parlamentar/camara-900001',
    )
  })

  it('acha parlamentar e empresa pela mesma palavra, com acento', async () => {
    const { usuario, caixa } = preparar()
    await usuario.type(caixa, 'exêmplo')
    const empresas = await screen.findByRole('list', { name: 'Empresas encontradas' })
    expect(within(empresas).getByRole('link', { name: /EMPRESA EXEMPLO LTDA/ })).toHaveAttribute(
      'href',
      '/empresa/11222333',
    )
    const parlamentares = screen.getByRole('list', { name: 'Parlamentares encontrados' })
    expect(within(parlamentares).getByRole('link', { name: /ANA EXEMPLO/ })).toBeInTheDocument()
  })

  it('filtra por todas as palavras', async () => {
    const { usuario, caixa } = preparar()
    await usuario.type(caixa, 'empresa exemplo')
    const empresas = await screen.findByRole('list', { name: 'Empresas encontradas' })
    expect(within(empresas).getAllByRole('link').map((l) => l.textContent)).toEqual([
      expect.stringContaining('EMPRESA EXEMPLO LTDA'),
    ])
  })

  it('bloco subdividido: com 3 letras pede mais uma; com 4 mostra o bloco menor', async () => {
    const { usuario, caixa } = preparar()
    await usuario.type(caixa, 'con')
    expect(await screen.findByRole('link', { name: /CON ENGENHARIA SA/ })).toBeInTheDocument()
    expect(screen.getByText(/digite mais uma letra/i)).toBeInTheDocument()
    await usuario.type(caixa, 's')
    expect(await screen.findByRole('link', { name: /CONSTRUTORA EXEMPLO LTDA/ })).toBeInTheDocument()
    expect(screen.queryByText(/digite mais uma letra/i)).toBeNull()
  })

  it.each([
    ['11.222.333/0001-81', '/empresa/11222333'],
    ['11222333', '/empresa/11222333'],
    ['1ab2c3d4', '/empresa/1AB2C3D4'],
  ])('CNPJ %s com Enter vai direto à empresa', async (cnpj, rota) => {
    const { usuario, caixa, local } = preparar()
    await usuario.type(caixa, `${cnpj}{Enter}`)
    expect(local()).toBe(rota)
  })

  it('CNPJ mostra o link da empresa antes do Enter', async () => {
    const { usuario, caixa } = preparar()
    await usuario.type(caixa, '11222333')
    expect(screen.getByRole('link', { name: /Ver a empresa de CNPJ 11\.222\.333/ })).toHaveAttribute(
      'href',
      '/empresa/11222333',
    )
  })

  it('explica as palavras comuns', async () => {
    const { usuario, caixa } = preparar()
    await usuario.type(caixa, 'ltda')
    expect(await screen.findByText(/palavras comuns/i)).toBeInTheDocument()
  })

  it('avisa quando não acha nada', async () => {
    const { usuario, caixa } = preparar()
    await usuario.type(caixa, 'xyz')
    expect(await screen.findByText('Nenhum resultado para “xyz”.')).toBeInTheDocument()
    expect(screen.getByText(/Confira a grafia/)).toBeInTheDocument()
  })

  it('a consulta fica no endereço, sem encher o histórico', async () => {
    const { usuario, caixa, local, voltar } = preparar()
    await usuario.type(caixa, 'ana')
    await waitFor(() => expect(local()).toBe('/?q=ana'))
    await usuario.type(caixa, ' exemplo')
    await waitFor(() => expect(local()).toBe('/?q=ana+exemplo'))
    // não há entrada anterior: a digitação trocou a mesma
    voltar()
    expect(local()).toBe('/?q=ana+exemplo')
    await usuario.clear(caixa)
    await waitFor(() => expect(local()).toBe('/'))
  })

  it('abrir um endereço com ?q= já mostra os resultados', async () => {
    const { caixa } = preparar('/?q=ana')
    expect(caixa).toHaveValue('ana')
    expect(await screen.findByRole('link', { name: /ANA EXEMPLO/ })).toBeInTheDocument()
  })

  it('voltar da página do parlamentar recupera a busca', async () => {
    const { usuario, local, voltar } = renderizarSite('/')
    await usuario.type(screen.getByRole('searchbox'), 'ana')
    const lista = await screen.findByRole('list', { name: 'Parlamentares encontrados' })
    // clica logo, antes de o endereço ser atualizado pela pausa na digitação
    await usuario.click(within(lista).getByRole('link', { name: /ANA EXEMPLO/ }))
    expect(local()).toBe('/parlamentar/camara-900001')
    voltar()
    expect(local()).toBe('/?q=ana')
    expect(screen.getByRole('searchbox')).toHaveValue('ana')
    expect(await screen.findByRole('list', { name: 'Parlamentares encontrados' })).toBeInTheDocument()
  })

  it('"Início" na navegação limpa a busca', async () => {
    const { usuario } = renderizarSite('/?q=ana')
    expect(screen.getByRole('searchbox')).toHaveValue('ana')
    await usuario.click(screen.getByRole('link', { name: 'Início' }))
    expect(screen.getByRole('searchbox')).toHaveValue('')
  })

  it('Enter com um só resultado abre a página, mesmo antes de os dados chegarem', async () => {
    const { usuario, caixa, local } = preparar()
    await usuario.type(caixa, 'ana{Enter}')
    await waitFor(() => expect(local()).toBe('/parlamentar/camara-900001'))
  })

  it('"Buscar" com vários resultados leva o foco ao primeiro', async () => {
    const { usuario, caixa, local } = preparar()
    await usuario.type(caixa, 'exemplo')
    const lista = await screen.findByRole('list', { name: 'Parlamentares encontrados' })
    await usuario.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(within(lista).getAllByRole('link')[0]).toHaveFocus()
    expect(local()).toBe('/?q=exemplo')
  })

  it('Enter sem resultado mantém o foco na caixa', async () => {
    const { usuario, caixa } = preparar()
    await usuario.type(caixa, 'xyz{Enter}')
    expect(await screen.findByText('Nenhum resultado para “xyz”.')).toBeInTheDocument()
    expect(caixa).toHaveFocus()
  })

  it('Enter e continuar digitando não abre nada sozinho', async () => {
    const { caixa, local } = preparar()
    // envia, muda e volta ao mesmo texto antes de os dados chegarem
    fireEvent.change(caixa, { target: { value: 'ana' } })
    fireEvent.submit(caixa)
    fireEvent.change(caixa, { target: { value: 'anab' } })
    fireEvent.change(caixa, { target: { value: 'ana' } })
    expect(await screen.findByRole('link', { name: /ANA EXEMPLO/ })).toBeInTheDocument()
    expect(local()).not.toMatch(/parlamentar/)
  })

  it('pede 3 letras', async () => {
    const { usuario, caixa } = preparar()
    await usuario.type(caixa, 'ex')
    expect(screen.getByText('Digite pelo menos 3 letras.')).toBeInTheDocument()
  })

  it('falha de rede: avisa e tenta de novo', async () => {
    servir({ 'busca/parlamentares.json': REDE })
    const { usuario, caixa } = preparar()
    await usuario.type(caixa, 'ana')
    expect(await screen.findByText('Busca indisponível no momento.')).toBeInTheDocument()
    servir()
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('link', { name: /ANA EXEMPLO/ })).toBeInTheDocument()
  })
})
