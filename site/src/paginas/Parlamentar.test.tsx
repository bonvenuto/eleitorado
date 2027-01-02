import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { REDE, caminhosPedidos, exemplo, servir } from '../teste/exemplos'
import { renderizarSite } from '../teste/rotas'
import type { ArquivoParlamentar } from '../tipos'

const indice = () => screen.findByRole('navigation', { name: 'Nesta página' })

describe('página do parlamentar', () => {
  it('ficha com partido, UF, casa e link oficial', async () => {
    renderizarSite('/parlamentar/camara-900001')
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Exemplo' })).toBeInTheDocument()
    expect(
      screen.getByText(/PEX, DF, Câmara dos Deputados\. Legislaturas 56 e 57\./),
    ).toBeInTheDocument()
    const oficial = screen.getByRole('link', { name: 'Página oficial' })
    expect(oficial).toHaveAttribute('href', 'https://www.camara.leg.br/deputados/900001')
    expect(oficial).toHaveAttribute('rel', 'noopener noreferrer')
    await waitFor(() => expect(document.title).toBe('Ana Exemplo · Eleitorado'))
  })

  it('sem foto no arquivo, sem imagem', async () => {
    renderizarSite('/parlamentar/camara-900001')
    await screen.findByRole('heading', { level: 1, name: 'Ana Exemplo' })
    expect(screen.queryByRole('img', { name: /Foto de/ })).toBeNull()
  })

  it('foto do Senado em http vira https; foto de outro site não aparece', async () => {
    const arquivo = exemplo<ArquivoParlamentar>('parlamentar/senado-900002.json')
    arquivo.parlamentar.foto = 'http://www.senado.leg.br/senadores/img/fotos-oficiais/senador900002.jpg'
    servir({ 'parlamentar/senado-900002.json': arquivo })
    renderizarSite('/parlamentar/senado-900002')
    expect(await screen.findByRole('img', { name: 'Foto de Joao Modelo' })).toHaveAttribute(
      'src',
      'https://www.senado.leg.br/senadores/img/fotos-oficiais/senador900002.jpg',
    )
  })

  it('índice da página: cada número leva à sua seção', async () => {
    const { usuario } = renderizarSite('/parlamentar/camara-900001')
    const nav = within(await indice())
    expect(nav.getByRole('link', { name: /^Cota usada R\$\s1\.500,00$/ })).toBeInTheDocument()
    expect(nav.getByRole('link', { name: /^Emendas pagas R\$\s250\smil$/ })).toBeInTheDocument()
    await usuario.click(nav.getByRole('link', { name: 'Casos de alerta 1' }))
    expect(screen.getByRole('region', { name: 'Casos de alerta' })).toHaveFocus()
  })

  it('endereço com a seção: a tela vai até ela quando os dados chegam', async () => {
    renderizarSite('/parlamentar/camara-900001#emendas')
    const secao = await screen.findByRole('region', { name: 'Emendas parlamentares' })
    await waitFor(() => expect(secao).toHaveFocus())
  })

  it('ano a ano: cota e emendas nos mesmos anos', async () => {
    const { usuario } = renderizarSite('/parlamentar/camara-900001')
    const anos = within(await screen.findByRole('region', { name: 'Ano a ano' }))
    await usuario.click(anos.getByRole('button', { name: 'Ver como tabela' }))
    const linhas = within(anos.getByRole('table')).getAllByRole('row')
    expect(linhas).toHaveLength(3)
    expect(linhas[1]).toHaveTextContent(/2025.*R\$\s300,00.*R\$\s250\.000,00/)
    expect(linhas[2]).toHaveTextContent(/2026.*R\$\s1\.200,00.*R\$\s0,00/)
  })

  it('cota: em que foi gasta e quem mais recebeu, com CPF só mascarado e sem link', async () => {
    renderizarSite('/parlamentar/camara-900001')
    const cota = await screen.findByRole('region', { name: 'Cota parlamentar' })
    const categorias = within(cota).getByRole('list', { name: 'Cota por categoria' })
    expect(categorias).toHaveTextContent('Divulgação da atividade parlamentar')
    const fornecedores = within(cota).getByRole('list', { name: 'Cota por fornecedor' })
    expect(within(fornecedores).getByRole('link', { name: 'Empresa Exemplo Ltda' })).toHaveAttribute(
      'href',
      '/empresa/11222333',
    )
    expect(fornecedores).toHaveTextContent('Maria Exemplo ***.456.789-**, 2 notas')
    expect(within(fornecedores).queryByRole('link', { name: /Maria/ })).toBeNull()
  })

  it('emendas: total pago e quem recebeu', async () => {
    renderizarSite('/parlamentar/camara-900001')
    const emendas = await screen.findByRole('region', { name: 'Emendas parlamentares' })
    expect(emendas).toHaveTextContent('R$ 250.000,00')
    expect(within(emendas).getByRole('link', { name: 'Municipio de Exemplo' })).toHaveAttribute(
      'href',
      '/empresa/99888777',
    )
  })

  it('casos do parlamentar, com a cautela e sem repetir o nome', async () => {
    renderizarSite('/parlamentar/camara-900001')
    const casos = await screen.findByRole('region', { name: 'Casos de alerta' })
    expect(casos).toHaveTextContent('Cada caso é um indício a verificar, não uma acusação.')
    expect(within(casos).getByRole('button', { name: /Empresa Exemplo Ltda/ })).not.toHaveTextContent(
      'Ana Exemplo',
    )
    // um caso só: sem busca nem filtro
    expect(within(casos).queryByRole('searchbox')).toBeNull()
  })

  it('mais de 10 casos: busca e filtro; corte nos 200 com link para todos', async () => {
    const arquivo = exemplo<ArquivoParlamentar>('parlamentar/camara-900001.json')
    const [caso] = arquivo.casos?.itens ?? []
    if (!caso) throw new Error('exemplo sem caso')
    const itens = Array.from({ length: 12 }, (_, i) => ({
      ...caso,
      caso_id: `a1${String(i).padStart(10, '0')}`,
      empresa_nome: i === 7 ? 'OUTRA FIRMA LTDA' : caso.empresa_nome,
    }))
    servir({ 'parlamentar/camara-900001.json': { ...arquivo, casos: { total: 250, itens } } })
    const { usuario } = renderizarSite('/parlamentar/camara-900001')
    const casos = within(await screen.findByRole('region', { name: 'Casos de alerta' }))
    expect(casos.getAllByRole('button', { expanded: false })).toHaveLength(12)
    await usuario.type(casos.getByRole('searchbox'), 'firma')
    expect(casos.getAllByRole('button', { expanded: false })).toHaveLength(1)
    expect(casos.getByRole('link', { name: 'Ver todos em Alertas' })).toHaveAttribute(
      'href',
      '/alertas?q=ANA+EXEMPLO',
    )
  })

  it('senador sem cota nem emendas: "Nenhuma" no índice e seções omitidas', async () => {
    renderizarSite('/parlamentar/senado-900002')
    const nav = await indice()
    expect(nav).toHaveTextContent(/Cota usada\s*Nenhuma.*Emendas pagas\s*Nenhuma.*Casos de alerta\s*1/)
    expect(within(nav).getAllByRole('link')).toHaveLength(1)
    for (const nome of ['Ano a ano', 'Cota parlamentar', 'Emendas parlamentares']) {
      expect(screen.queryByRole('region', { name: nome })).toBeNull()
    }
    expect(screen.getByRole('button', { name: /Correspondência fraca/ })).toBeInTheDocument()
  })

  it('dados de antes dos casos: avisa, e não diz "Nenhum"', async () => {
    const arquivo = exemplo<ArquivoParlamentar>('parlamentar/camara-900001.json')
    delete arquivo.casos
    servir({ 'parlamentar/camara-900001.json': arquivo })
    renderizarSite('/parlamentar/camara-900001')
    expect(await screen.findByRole('region', { name: 'Casos de alerta' })).toHaveTextContent(
      'Dados indisponíveis no momento.',
    )
    expect(await indice()).not.toHaveTextContent('Nenhum')
  })

  it('parlamentar que não está nos dados: 404', async () => {
    renderizarSite('/parlamentar/camara-1')
    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument()
  })

  it('endereço inválido: 404 sem baixar arquivo de parlamentar', async () => {
    renderizarSite('/parlamentar/qualquer-coisa')
    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument()
    expect(caminhosPedidos().filter((c) => c.startsWith('parlamentar/'))).toEqual([])
  })

  it('falha de rede: tentar de novo', async () => {
    servir({ 'parlamentar/camara-900001.json': REDE })
    const { usuario } = renderizarSite('/parlamentar/camara-900001')
    expect(await screen.findByText('Dados indisponíveis no momento.')).toBeInTheDocument()
    servir()
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Exemplo' })).toBeInTheDocument()
  })
})
