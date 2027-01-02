import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { REDE, exemplo, servir } from '../teste/exemplos'
import { renderizarSite } from '../teste/rotas'
import type { Resumo } from '../tipos'

const quadro = (nome: string) => screen.findByRole('region', { name: nome })

describe('página inicial', () => {
  it('capa com a busca, mesmo antes do resumo', () => {
    renderizarSite('/')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Para onde vai o dinheiro público' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Buscar parlamentar, empresa ou CNPJ' })).toBeInTheDocument()
    expect(document.title).toBe('Eleitorado')
  })

  it('emendas e cota: o total é a soma das barras, e o último ano é parcial', async () => {
    const resumo = exemplo<Resumo>('resumo.json')
    // o total de sempre inclui anos antes de 2016; o do quadro, não
    resumo.totais.cota = 999_999
    servir({ 'resumo.json': resumo })
    renderizarSite('/')
    const cota = await quadro('Cota parlamentar')
    expect(cota).toHaveTextContent(/R\$\s1,5 mil/)
    expect(cota).toHaveTextContent('de 2016 a 2026 (parcial)')
    const tabela = within(cota).getByRole('table', { name: 'Cota parlamentar por ano' })
    expect(within(tabela).getAllByRole('row')).toHaveLength(11)
    expect(cota.querySelectorAll('.stroke-marca')).toHaveLength(1)
    expect(await quadro('Emendas pagas')).toHaveTextContent(/R\$\s250 mil/)
  })

  it('em janeiro, o ano novo sem dado não entra; parcial é o último com dado', async () => {
    const resumo = exemplo<Resumo>('resumo.json')
    resumo.gerado_em = '2027-01-02T19:00:00Z'
    resumo.series?.cota.push({ ano: 2027, valor: 0 })
    servir({ 'resumo.json': resumo })
    renderizarSite('/')
    const cota = await quadro('Cota parlamentar')
    expect(cota).toHaveTextContent('de 2016 a 2026 (parcial)')
    expect(cota.querySelectorAll('rect')).toHaveLength(11)
  })

  it('contratos: total, quantidade, empresas e por que não há gráfico', async () => {
    renderizarSite('/')
    const contratos = await quadro('Contratos federais')
    for (const texto of [/R\$\s350 mil/, 'publicados desde 2013', '2 contratos com 1 empresa.', 'Sem gráfico por ano']) {
      expect(contratos).toHaveTextContent(texto)
    }
    expect(contratos.querySelector('svg')).toBeNull()
  })

  it('casos recentes: abrem no lugar, com a cautela e o link para todos', async () => {
    const { usuario, local } = renderizarSite('/')
    const recentes = await screen.findByRole('region', { name: 'Casos recentes' })
    expect(recentes).toHaveTextContent('Cada caso é um indício a verificar, não uma acusação.')
    expect(within(recentes).getByRole('link', { name: 'Ver todos os casos' })).toHaveAttribute(
      'href',
      '/alertas',
    )
    await usuario.click(within(recentes).getByRole('button', { name: /Ana Exemplo/ }))
    expect(await within(recentes).findByRole('region', { name: /^1 nota/ })).toBeInTheDocument()
    expect(local()).toBe('/')
  })

  it('casos por motivo, do maior para o menor, sem os vazios', async () => {
    const resumo = exemplo<Resumo>('resumo.json')
    for (const t of resumo.alerta_tipos) if (t.tipo === 'contrato_fornecedor_sancionado') t.casos = 1234
    servir({ 'resumo.json': resumo })
    renderizarSite('/')
    const lista = await screen.findByRole('list', { name: 'Casos por motivo' })
    const links = within(lista).getAllByRole('link')
    expect(links).toHaveLength(4)
    expect(links[0]).toHaveTextContent('Contrato com fornecedor sancionado')
    expect(links[0]).toHaveAttribute('href', '/alertas?tipo=contrato_fornecedor_sancionado')
    expect(within(lista).getAllByRole('listitem')[0]).toHaveTextContent('1.234')
  })

  it('dados de antes das séries e dos casos: só os totais, e o aviso', async () => {
    const resumo = exemplo<Resumo>('resumo.json')
    delete resumo.series
    delete resumo.casos_recentes
    for (const t of resumo.alerta_tipos) delete t.casos
    servir({ 'resumo.json': resumo })
    renderizarSite('/')
    const cota = await quadro('Cota parlamentar')
    expect(cota).toHaveTextContent(/R\$\s1,5 mil/)
    expect(cota.querySelector('svg')).toBeNull()
    expect(await quadro('Casos recentes')).toHaveTextContent('Dados indisponíveis no momento.')
    expect(screen.queryByRole('region', { name: 'Casos por motivo' })).toBeNull()
  })

  it('sem o resumo, a busca continua e o resto avisa', async () => {
    servir({ 'resumo.json': REDE })
    renderizarSite('/')
    expect(await screen.findByText('Dados indisponíveis no momento.')).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toBeInTheDocument()
  })

  it('esquema novo: avisa que o site precisa ser atualizado', async () => {
    servir({ 'resumo.json': { ...exemplo<object>('resumo.json'), esquema: 2 } })
    renderizarSite('/')
    expect(await screen.findByText(/precisa ser atualizado/)).toBeInTheDocument()
  })
})
