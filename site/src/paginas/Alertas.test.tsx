import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { REDE, caminhosPedidos, exemplo, servir } from '../teste/exemplos'
import { renderizarSite } from '../teste/rotas'
import type { IndiceCasos, Resumo } from '../tipos'

const INDICE = 'casos/indice-parlamentares.json'
// só os títulos das linhas: o detalhe do caso aberto tem os dele, de nível 4
const casosNaTela = () =>
  within(screen.getByRole('list', { name: 'Casos' })).getAllByRole('heading', { level: 3 })
const aba = (nome: RegExp) =>
  within(screen.getByRole('navigation', { name: 'Grupos de casos' })).getByRole('link', { name: nome })
const abrirPagina = async (rota = '/alertas') => {
  const resultado = renderizarSite(rota)
  await screen.findByRole('list', { name: 'Casos' })
  return resultado
}
const quantidade = () => within(screen.getByRole('main')).getAllByRole('status')[0]
const campo = () => screen.getByRole('searchbox', { name: /^Filtrar por/ })

/** o índice do exemplo com `quantos` casos; os pares são da primeira pessoa, os ímpares da segunda */
function indiceCom(quantos: number): IndiceCasos {
  const indice = exemplo<IndiceCasos>(INDICE)
  const colunas = Object.entries(indice.casos).map(([nome, valores]) => [
    nome,
    Array.from({ length: quantos }, (_, i) =>
      nome === 'caso_id' ? `a1${String(i).padStart(10, '0')}` : (valores as unknown[])[i % 2],
    ),
  ])
  return { ...indice, total: quantos, casos: Object.fromEntries(colunas) as IndiceCasos['casos'] }
}

describe('página de alertas', () => {
  it('abre em Parlamentares, com a cautela, a quantidade e só o índice da aba', async () => {
    await abrirPagina()
    expect(casosNaTela()).toHaveLength(2)
    expect(aba(/^Parlamentares/)).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('Cada caso é um indício a verificar, não uma acusação.')).toBeInTheDocument()
    expect(quantidade()).toHaveTextContent('2 casos')
    expect(document.title).toBe('Alertas · Eleitorado')
    expect(caminhosPedidos().filter((c) => c.startsWith('casos/'))).toEqual([INDICE])
  })

  it('a quantidade da outra aba sai do resumo, sem baixar o índice dela', async () => {
    await abrirPagina()
    // 5 casos no total do exemplo, 2 em Parlamentares
    const total = exemplo<Resumo>('resumo.json').alerta_tipos.reduce((s, t) => s + (t.casos ?? 0), 0)
    expect(aba(/^Contratos/)).toHaveTextContent(`Contratos e licitações ${total - 2}`)
  })

  it('"Como cada alerta é gerado" fica no fim, com todos os tipos na ordem', async () => {
    await abrirPagina()
    const regras = screen.getByRole('region', { name: 'Como cada alerta é gerado' })
    expect(within(regras).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(
      exemplo<Resumo>('resumo.json')
        .alerta_tipos.sort((a, b) => a.ordem - b.ordem)
        .map((t) => t.titulo),
    )
    const posicao = screen.getByRole('list', { name: 'Casos' }).compareDocumentPosition(regras)
    expect(posicao & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('"Entenda" leva à explicação', async () => {
    const { usuario } = await abrirPagina()
    await usuario.click(screen.getByRole('link', { name: 'Entenda' }))
    expect(screen.getByRole('region', { name: 'Como cada alerta é gerado' })).toHaveFocus()
  })

  describe('abas', () => {
    it('trocar de aba muda o endereço e a lista', async () => {
      const { usuario, local, voltar } = await abrirPagina()
      await usuario.click(aba(/^Contratos/))
      expect(local()).toBe('/alertas?aba=orgaos')
      expect(await screen.findByRole('button', { name: /Contrato com sancionado/ })).toBeInTheDocument()
      expect(screen.queryByRole('combobox', { name: 'Partido' })).toBeNull()
      voltar()
      expect(await screen.findByRole('button', { name: /Cota a sancionado/ })).toBeInTheDocument()
    })

    it('a busca vai junto; os filtros que não existem na outra aba, não', async () => {
      const { usuario, local } = await abrirPagina('/alertas?q=empresa&uf=DF&tipo=cota_fornecedor_sancionado')
      await usuario.click(aba(/^Contratos/))
      expect(local()).toBe('/alertas?aba=orgaos&q=empresa')
    })

    it.each([
      ['/alertas?tipo=contrato_fornecedor_sancionado&pagina=3', /^Contratos/],
      ['/alertas?tipo=cota_fornecedor_sancionado&pagina=2', /^Parlamentares/],
    ])('link antigo %s abre a aba do tipo, já filtrada', async (rota, nome) => {
      await abrirPagina(rota)
      expect(aba(nome)).toHaveAttribute('aria-current', 'page')
      expect(casosNaTela()).toHaveLength(1)
    })
  })

  describe('busca', () => {
    it('filtra na hora e grava no endereço sem criar entrada no histórico', async () => {
      const { usuario, local, voltar } = renderizarSite('/sobre')
      await usuario.click(
        within(screen.getByRole('navigation', { name: 'Principal' })).getByRole('link', { name: 'Alertas' }),
      )
      await screen.findByRole('list', { name: 'Casos' })
      await usuario.type(campo(), 'joao')
      expect(casosNaTela()).toHaveLength(1)
      expect(quantidade()).toHaveTextContent('1 caso')
      await waitFor(() => expect(local()).toBe('/alertas?q=joao'))
      voltar()
      expect(local()).toBe('/sobre')
    })

    it('com busca, as duas abas dizem quantos casos acharam', async () => {
      const { usuario } = await abrirPagina()
      await usuario.type(campo(), 'empreiteira')
      await waitFor(() => expect(aba(/^Contratos/)).toHaveTextContent('Contratos e licitações 1'))
      expect(aba(/^Parlamentares/)).toHaveTextContent('Parlamentares 0')
    })

    it('nada encontrado: quantidade na outra aba e limpar', async () => {
      const { usuario, local } = await abrirPagina()
      await usuario.type(campo(), 'empreiteira')
      expect(await screen.findByRole('link', { name: '1 caso em Contratos e licitações' })).toHaveAttribute(
        'href',
        '/alertas?aba=orgaos&q=empreiteira',
      )
      await usuario.click(screen.getByRole('button', { name: 'Limpar busca e filtros' }))
      expect(casosNaTela()).toHaveLength(2)
      expect(campo()).toHaveValue('')
      await waitFor(() => expect(local()).toBe('/alertas'))
    })

    it('filtrar logo depois de digitar não perde nem a busca nem o filtro', async () => {
      const { usuario, local } = await abrirPagina()
      await usuario.type(campo(), 'empresa')
      await usuario.selectOptions(screen.getByRole('combobox', { name: 'UF' }), 'SP')
      expect(local()).toBe('/alertas?q=empresa&uf=SP')
      await new Promise((r) => setTimeout(r, 350))
      expect(local()).toBe('/alertas?q=empresa&uf=SP')
    })
  })

  describe('filtros', () => {
    it('cada um cria uma entrada no histórico', async () => {
      const { usuario, local, voltar } = await abrirPagina()
      await usuario.selectOptions(screen.getByRole('combobox', { name: 'Casa' }), 'Senado')
      expect(local()).toBe('/alertas?casa=senado')
      expect(casosNaTela()).toHaveLength(1)
      await usuario.selectOptions(screen.getByRole('combobox', { name: 'Motivo' }), 'Cota a sancionado')
      expect(screen.getByText(/^Nenhum caso com/)).toBeInTheDocument()
      voltar()
      expect(local()).toBe('/alertas?casa=senado')
      expect(screen.getByRole('combobox', { name: 'Motivo' })).toHaveValue('')
    })

    it('no celular o botão diz quantos estão ativos', async () => {
      const { usuario } = await abrirPagina('/alertas?partido=PEX&uf=DF')
      const botao = screen.getByRole('button', { name: 'Filtros (2)' })
      expect(botao).toHaveAttribute('aria-expanded', 'false')
      await usuario.click(botao)
      expect(botao).toHaveAttribute('aria-expanded', 'true')
    })

    it('valor do endereço que não está nos dados aparece no filtro', async () => {
      renderizarSite('/alertas?partido=ZZZ')
      expect(await screen.findByRole('combobox', { name: 'Partido' })).toHaveValue('ZZZ')
    })

    it('nenhuma opção de partido traz quantidade', async () => {
      await abrirPagina()
      const opcoes = within(screen.getByRole('combobox', { name: 'Partido' })).getAllByRole('option')
      expect(opcoes.map((o) => o.textContent)).toEqual(['Partido', 'PEX', 'PMO'])
    })
  })

  describe('40 por vez', () => {
    it('mostra mais 40, com o foco no primeiro novo', async () => {
      servir({ [INDICE]: indiceCom(95) })
      const { usuario } = await abrirPagina()
      expect(casosNaTela()).toHaveLength(40)
      expect(screen.getByText('Mostrando 40 de 95')).toBeInTheDocument()
      await usuario.click(screen.getByRole('button', { name: 'Mostrar mais 40 casos' }))
      expect(casosNaTela()).toHaveLength(80)
      expect(within(casosNaTela()[40] as HTMLElement).getByRole('button')).toHaveFocus()
      await usuario.click(screen.getByRole('button', { name: 'Mostrar mais 15 casos' }))
      expect(casosNaTela()).toHaveLength(95)
      expect(screen.queryByRole('button', { name: /^Mostrar mais/ })).toBeNull()
    })

    it('voltar reencontra a lista do mesmo tamanho; outra busca recomeça', async () => {
      servir({ [INDICE]: indiceCom(95) })
      const { usuario, voltar } = await abrirPagina()
      await usuario.click(screen.getByRole('button', { name: 'Mostrar mais 40 casos' }))
      await usuario.click(
        within(screen.getByRole('navigation', { name: 'Principal' })).getByRole('link', { name: 'Sobre' }),
      )
      expect(screen.queryByRole('list', { name: 'Casos' })).toBeNull()
      voltar()
      await screen.findByRole('list', { name: 'Casos' })
      expect(casosNaTela()).toHaveLength(80)
      await usuario.type(campo(), 'e')
      expect(casosNaTela()).toHaveLength(40)
    })
  })

  describe('caso aberto', () => {
    it('abrir e fechar mudam o endereço; voltar reabre', async () => {
      const { usuario, local, voltar } = await abrirPagina('/alertas?uf=DF')
      await usuario.click(screen.getByRole('button', { name: /Ana Exemplo/ }))
      expect(local()).toBe('/alertas?uf=DF&caso=a10000000001')
      expect(await screen.findByRole('region', { name: /^1 nota/ })).toBeInTheDocument()
      await usuario.click(screen.getByRole('button', { name: /Ana Exemplo/ }))
      expect(local()).toBe('/alertas?uf=DF')
      voltar()
      expect(await screen.findByRole('region', { name: /^1 nota/ })).toBeInTheDocument()
    })

    it('link para um caso da lista: aberto no lugar dele', async () => {
      await abrirPagina('/alertas?caso=a10000000002')
      expect(screen.getAllByRole('button', { name: /Exemplo Ltda/ })[1]).toHaveAttribute(
        'aria-expanded',
        'true',
      )
    })

    it('caso fora dos 40 primeiros: aberto no topo, e fica lá ao fechar', async () => {
      servir({ [INDICE]: indiceCom(95) })
      const { usuario } = await abrirPagina('/alertas?caso=a10000000061')
      expect(casosNaTela()).toHaveLength(41)
      const primeiro = within(casosNaTela()[0] as HTMLElement).getByRole('button')
      expect(primeiro).toHaveAttribute('aria-expanded', 'true')
      expect(primeiro).toHaveTextContent('Joao Modelo')
      await usuario.click(primeiro)
      expect(primeiro).toBeInTheDocument()
      expect(primeiro).toHaveFocus()
    })

    it('caso escondido pelos filtros do endereço também aparece', async () => {
      await abrirPagina('/alertas?uf=SP&caso=a10000000001')
      expect(casosNaTela()).toHaveLength(2)
      expect(screen.getByRole('button', { name: /Ana Exemplo/ })).toHaveAttribute('aria-expanded', 'true')
    })

    it('caso que não existe mais: avisa e mostra a lista', async () => {
      await abrirPagina('/alertas?caso=ffffffffffff')
      expect(screen.getByText('Este caso não está mais nos dados.')).toBeInTheDocument()
      expect(casosNaTela()).toHaveLength(2)
    })

    it('buscar outra coisa fecha o caso', async () => {
      const { usuario, local } = await abrirPagina('/alertas?caso=a10000000001')
      await usuario.type(campo(), 'joao')
      expect(casosNaTela()).toHaveLength(1)
      await waitFor(() => expect(local()).toBe('/alertas?q=joao'))
    })
  })

  describe('rolagem', () => {
    async function irEVoltar(aoVoltar: () => void = () => undefined) {
      const altura = vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(9000)
      const { usuario, voltar } = await abrirPagina()
      vi.stubGlobal('scrollY', 5400)
      fireEvent.scroll(window)
      await usuario.click(aba(/^Contratos/))
      await screen.findByRole('button', { name: /Contrato com sancionado/ })
      vi.stubGlobal('scrollY', 300)
      fireEvent.scroll(window)
      vi.mocked(window.scrollTo).mockClear()
      // enquanto a página não tem altura, espera
      altura.mockReturnValue(1000)
      voltar()
      await screen.findByRole('button', { name: /Cota a sancionado/ })
      aoVoltar()
      await new Promise((r) => setTimeout(r, 100))
      expect(window.scrollTo).not.toHaveBeenCalled()
      altura.mockReturnValue(9000)
    }

    it('voltar recupera a posição em que a pessoa estava', async () => {
      await irEVoltar()
      await waitFor(() => expect(window.scrollTo).toHaveBeenCalledWith(0, 5400))
    })

    it('quem rola durante a volta não é puxado de novo', async () => {
      await irEVoltar(() => fireEvent.wheel(window))
      await new Promise((r) => setTimeout(r, 100))
      expect(window.scrollTo).not.toHaveBeenCalled()
    })
  })

  describe('sem os dados', () => {
    it.each([404, REDE])('índice em falta (%s): avisa, e não diz que não há casos', async (falha) => {
      servir({ [INDICE]: falha })
      renderizarSite('/alertas')
      expect(await screen.findByRole('alert')).toHaveTextContent('Dados indisponíveis no momento.')
      expect(screen.queryByText(/Nenhum caso/)).toBeNull()
      expect(screen.queryByText('0 casos')).toBeNull()
      expect(screen.getByRole('heading', { level: 1, name: 'Alertas' })).toBeInTheDocument()
    })
  })
})
