import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { limparCache } from '../dados'
import { REDE, exemplo, servir } from '../teste/exemplos'
import { renderizarSite } from '../teste/rotas'
import type { BlocoEmpresas, Empresa } from '../tipos'

function blocoComEmpresa(): { bloco: BlocoEmpresas; empresa: Empresa } {
  const bloco = exemplo<BlocoEmpresas>('empresa/b_112.json')
  const empresa = bloco.empresas['11222333']
  if (!empresa) throw new Error('exemplo sem a empresa 11222333')
  return { bloco, empresa }
}

function valorDe(regiao: HTMLElement, rotulo: string): string | null {
  return within(regiao).getByText(rotulo).nextElementSibling?.textContent ?? null
}

describe('página da empresa', () => {
  it('ficha e cadastro da Receita, com a contagem de sócios e sem os nomes', async () => {
    renderizarSite('/empresa/11222333')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Empresa Exemplo Ltda' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/CNPJ 11\.222\.333\/0001-81\. Brasilia, DF\. Situação na Receita: ativa\./),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver no Portal da Transparência' })).toHaveAttribute(
      'href',
      'https://portaldatransparencia.gov.br/busca?termo=11222333000181',
    )
    const cadastro = screen.getByRole('region', { name: 'Cadastro' })
    expect(valorDe(cadastro, 'Situação')).toBe('Ativa desde 02/04/2018')
    expect(valorDe(cadastro, 'Abertura')).toBe('02/04/2018')
    expect(valorDe(cadastro, 'Porte')).toBe('Micro empresa')
    expect(valorDe(cadastro, 'Capital social')).toMatch(/R\$\s50\.000,00/)
    expect(valorDe(cadastro, 'Optante pelo Simples')).toBe('Sim')
    expect(valorDe(cadastro, 'MEI')).toBe('Não')
    expect(valorDe(cadastro, 'Estabelecimentos')).toBe('1')
    expect(valorDe(cadastro, 'Sócios')).toBe('2 (os nomes não são publicados)')
    expect(cadastro).toHaveTextContent('Receita Federal, setembro de 2026.')
    await waitFor(() => expect(document.title).toBe('Empresa Exemplo Ltda · Eleitorado'))
  })

  it('contratos, cota e licitações; sem emendas, a seção não aparece', async () => {
    renderizarSite('/empresa/11222333')
    const contratos = await screen.findByRole('region', { name: 'Órgãos que contrataram' })
    expect(contratos).toHaveTextContent(/R\$\s350\.000,00 em 2 contratos/)
    expect(contratos).toHaveTextContent(/Ministerio Exemplo 2 contratos R\$\s350 mil/)
    const cota = screen.getByRole('region', { name: 'Parlamentares que usaram a cota aqui' })
    expect(within(cota).getByRole('link', { name: 'Ana Exemplo' })).toHaveAttribute(
      'href',
      '/parlamentar/camara-900001',
    )
    expect(screen.queryByRole('region', { name: 'Emendas que pagaram a empresa' })).toBeNull()
    expect(screen.getByText('1 licitação federal vencida.')).toBeInTheDocument()
  })

  it('índice da página: cota só quando há', async () => {
    const { bloco, empresa } = blocoComEmpresa()
    const textoDoIndice = async () =>
      (await screen.findByRole('navigation', { name: 'Nesta página' })).textContent
    const comCota = renderizarSite('/empresa/11222333')
    expect(await textoDoIndice()).toMatch(/Contratos.*De emendas Nada.*Da cota.*Casos de alerta 4/)
    comCota.unmount()

    empresa.cota = { total: 0, parlamentares: [] }
    limparCache()
    servir({ 'empresa/b_112.json': bloco })
    renderizarSite('/empresa/11222333')
    expect(await textoDoIndice()).not.toContain('Da cota')
  })

  it('emendas por autor, com link só quando o autor é parlamentar', async () => {
    const { bloco, empresa } = blocoComEmpresa()
    empresa.emendas = {
      total_pago: 5000,
      autores: [
        { autor: 'ANA EXEMPLO', parlamentar_id: 'camara:900001', pago: 3000 },
        { autor: 'BANCADA DO DF', parlamentar_id: null, pago: 2000 },
      ],
    }
    servir({ 'empresa/b_112.json': bloco })
    renderizarSite('/empresa/11222333')
    const emendas = await screen.findByRole('list', { name: 'Emendas por autor' })
    expect(within(emendas).getByRole('link', { name: 'Ana Exemplo' })).toHaveAttribute(
      'href',
      '/parlamentar/camara-900001',
    )
    expect(emendas).toHaveTextContent('Bancada do DF')
    expect(within(emendas).getAllByRole('link')).toHaveLength(1)
  })

  it('sanções em grupos, sem grupo vazio', async () => {
    renderizarSite('/empresa/11222333')
    const sancoes = await screen.findByRole('region', { name: 'Sanções' })
    expect(within(sancoes).getByRole('heading', { name: 'Vigentes' })).toBeInTheDocument()
    expect(within(sancoes).queryByRole('heading', { name: 'Encerradas' })).toBeNull()
    for (const texto of ['(CEIS)', 'Ministerio Exemplo', 'De 01/03/2025 a 01/03/2027.']) {
      expect(sancoes).toHaveTextContent(texto)
    }
  })

  it('empresa sem nada: diz que não há, e não mostra seção vazia', async () => {
    const { bloco, empresa } = blocoComEmpresa()
    Object.assign(empresa, {
      sancoes: [],
      cota: { total: 0, parlamentares: [] },
      contratos: { total: 0, quantidade: 0, orgaos: [] },
      licitacoes: { vencidas: 0 },
      casos: { total: 0, itens: [] },
    })
    servir({ 'empresa/b_112.json': bloco })
    renderizarSite('/empresa/11222333')
    expect(
      await screen.findByText('Nenhum contrato, pagamento de emenda ou despesa de cota nos dados.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Nenhuma sanção no CEIS ou no CNEP nos dados.')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Casos de alerta' })).toBeNull()
  })

  it('casos da empresa, sem repetir o nome dela', async () => {
    renderizarSite('/empresa/11222333')
    const casos = within(await screen.findByRole('region', { name: 'Casos de alerta' }))
    const linhas = casos.getAllByRole('button', { expanded: false })
    expect(linhas).toHaveLength(4)
    for (const linha of linhas) expect(linha).not.toHaveTextContent('Empresa Exemplo Ltda')
    expect(casos.getByRole('button', { name: /Joao Modelo/ })).toHaveTextContent('Correspondência fraca')
    expect(casos.getByRole('button', { name: /sócio em comum/ })).toHaveTextContent(
      'com Empreiteira Modelo SA',
    )
  })

  it('raiz em minúsculas vai para o endereço canônico (CNPJ alfanumérico)', async () => {
    const { empresa } = blocoComEmpresa()
    servir({ 'empresa/b_1AB.json': { esquema: 1, bloco: '1AB', empresas: { '1AB2C3D4': empresa } } })
    const { local } = renderizarSite('/empresa/1ab2c3d4')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Empresa Exemplo Ltda' }),
    ).toBeInTheDocument()
    expect(local()).toBe('/empresa/1AB2C3D4')
  })

  it.each(['11222399', '99999999', 'abc'])('empresa %s fora dos dados: 404', async (raiz) => {
    renderizarSite(`/empresa/${raiz}`)
    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument()
  })

  it('falha de rede: tentar de novo', async () => {
    servir({ 'empresa/b_112.json': REDE })
    const { usuario } = renderizarSite('/empresa/11222333')
    expect(await screen.findByText('Dados indisponíveis no momento.')).toBeInTheDocument()
    servir()
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Empresa Exemplo Ltda' }),
    ).toBeInTheDocument()
  })
})
