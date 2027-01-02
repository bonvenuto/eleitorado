import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderizarSite } from '../teste/rotas'

const busca = () => screen.getByRole('search', { name: 'Busca do topo' })
const caixa = () => within(busca()).getByRole('searchbox')

async function procurar(rota: string, texto: string) {
  const tela = renderizarSite(rota)
  await tela.usuario.type(caixa(), texto)
  return tela
}

describe('busca do topo', () => {
  it('fica em todas as páginas internas, menos no início, que tem a busca grande', () => {
    const { unmount } = renderizarSite('/sobre')
    expect(caixa()).toBeInTheDocument()
    unmount()
    renderizarSite('/')
    expect(screen.queryByRole('search', { name: 'Busca do topo' })).toBeNull()
    expect(screen.getAllByRole('searchbox')).toHaveLength(1)
  })

  it('mostra os resultados num painel e não mexe no endereço', async () => {
    const { local } = await procurar('/alertas?tipo=cota_documento_invalido', 'ana')
    expect(await screen.findByRole('link', { name: /ANA EXEMPLO/ })).toHaveAttribute(
      'href',
      '/parlamentar/camara-900001',
    )
    // mais que a pausa na digitação da busca grande
    await new Promise((r) => setTimeout(r, 400))
    expect(local()).toBe('/alertas?tipo=cota_documento_invalido')
  })

  it('ignora o ?q= da página', () => {
    renderizarSite('/alertas?q=ana')
    expect(caixa()).toHaveValue('')
  })

  it('abrir um resultado leva à página e limpa a busca', async () => {
    const { usuario, local } = await procurar('/sobre', 'ana')
    await usuario.click(await screen.findByRole('link', { name: /ANA EXEMPLO/ }))
    expect(local()).toBe('/parlamentar/camara-900001')
    expect(caixa()).toHaveValue('')
    expect(screen.queryByRole('list', { name: 'Parlamentares encontrados' })).toBeNull()
  })

  it('abrir a mesma página em que já se está também fecha o painel', async () => {
    const { usuario, local } = await procurar('/empresa/11222333', '11222333{Enter}')
    expect(local()).toBe('/empresa/11222333')
    expect(caixa()).toHaveValue('')
    expect(usuario).toBeDefined()
    expect(screen.queryByRole('link', { name: /Ver a empresa de CNPJ/ })).toBeNull()
  })

  it('Esc fecha o painel e mantém o texto; digitar abre de novo', async () => {
    const { usuario } = await procurar('/sobre', 'ana')
    await screen.findByRole('link', { name: /ANA EXEMPLO/ })
    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('link', { name: /ANA EXEMPLO/ })).toBeNull()
    expect(caixa()).toHaveValue('ana')
    expect(caixa()).toHaveFocus()
    await usuario.type(caixa(), ' exemplo')
    expect(await screen.findByRole('link', { name: /ANA EXEMPLO/ })).toBeInTheDocument()
  })

  it('Esc com o foco num resultado devolve o foco à caixa', async () => {
    const { usuario } = await procurar('/sobre', 'ana')
    const link = await screen.findByRole('link', { name: /ANA EXEMPLO/ })
    await usuario.tab()
    expect(link).toHaveFocus()
    await usuario.keyboard('{Escape}')
    expect(caixa()).toHaveFocus()
  })

  it('sair da busca fecha o painel; voltar à caixa abre', async () => {
    await procurar('/sobre', 'ana')
    await screen.findByRole('link', { name: /ANA EXEMPLO/ })
    fireEvent.blur(caixa(), { relatedTarget: screen.getByRole('button', { name: /Tema/ }) })
    expect(screen.queryByRole('link', { name: /ANA EXEMPLO/ })).toBeNull()
    fireEvent.focus(caixa())
    expect(await screen.findByRole('link', { name: /ANA EXEMPLO/ })).toBeInTheDocument()
  })

  it('no celular, a lupa leva ao início com a busca em foco', async () => {
    const { usuario, local } = renderizarSite('/sobre')
    await usuario.click(screen.getByRole('link', { name: 'Buscar' }))
    expect(local()).toBe('/')
    await waitFor(() => expect(screen.getByRole('searchbox')).toHaveFocus())
  })

  it('abrir o início de outro jeito não rouba o foco', async () => {
    const { usuario } = renderizarSite('/sobre')
    await usuario.click(screen.getByRole('link', { name: 'Início' }))
    expect(screen.getByRole('searchbox')).not.toHaveFocus()
  })
})
