import { screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AVISO_HOMONIMO, casosDoIndice } from '../casos'
import { REDE, exemplo, servir } from '../teste/exemplos'
import { renderizarComRotas } from '../teste/rotas'
import type { Caso, DetalheCasos, IndiceCasos, Resumo } from '../tipos'
import { ListaCasos, type Colunas } from './ListaCasos'

const resumo = exemplo<Resumo>('resumo.json')
const [ana, joao] = casosDoIndice(exemplo<IndiceCasos>('casos/indice-parlamentares.json')) as [Caso, Caso]
const [, socios] = casosDoIndice(exemplo<IndiceCasos>('casos/indice-orgaos.json')) as [Caso, Caso]

function Lista({ casos, colunas }: { casos: Caso[]; colunas?: Colunas }) {
  const [aberto, setAberto] = useState<string | null>(null)
  return (
    <ListaCasos
      casos={casos}
      colunas={colunas}
      aberto={aberto}
      aoAlternar={(id) => setAberto(aberto === id ? null : id)}
      tipos={resumo.alerta_tipos}
      geradoEm={resumo.gerado_em}
    />
  )
}

const renderizar = (casos: Caso[], colunas?: Colunas) =>
  renderizarComRotas(<Lista casos={casos} colunas={colunas} />)

async function abrir(caso: Caso, detalhe?: DetalheCasos) {
  if (detalhe) servir({ [`casos/detalhe/${caso.caso_id.slice(0, 2)}.json`]: detalhe })
  const resultado = renderizar([caso])
  const botao = screen.getByRole('button')
  await resultado.usuario.click(botao)
  await screen.findByText(/^Dados de/)
  return { ...resultado, botao }
}

/** o detalhe do exemplo, com o caso alterado */
function detalheCom(mudar: (caso: DetalheCasos['casos'][string]) => void): DetalheCasos {
  const arquivo = exemplo<DetalheCasos>('casos/detalhe/a1.json')
  const caso = arquivo.casos[ana.caso_id]
  if (!caso) throw new Error('exemplo sem o caso')
  mudar(caso)
  return arquivo
}

describe('linha de um caso', () => {
  it('empresa, parlamentar, motivo, documentos, valor e data, com nomes legíveis', () => {
    renderizar([ana])
    const linha = screen.getByRole('button', { expanded: false })
    for (const texto of [
      'Empresa Exemplo Ltda', 'Ana Exemplo', 'PEX-DF', 'Cota a sancionado', '1 nota', '14/08/2026',
    ]) {
      expect(linha).toHaveTextContent(texto)
    }
    expect(linha).toHaveTextContent(/R\$\s1\.200,00/)
    expect(linha).not.toHaveTextContent('Correspondência fraca')
  })

  it('correspondência fraca em texto; sem valor; duas empresas', () => {
    renderizar([joao, socios])
    const [primeira, segunda] = screen.getAllByRole('button')
    expect(primeira).toHaveTextContent('Correspondência fraca')
    expect(primeira).toHaveTextContent('Sem valor na fonte')
    expect(segunda).toHaveTextContent('Empresa Exemplo Ltda e Empreiteira Modelo SA')
    expect(segunda).toHaveTextContent('Ministerio Exemplo')
  })

  it('valor zero não é falta de valor; fornecedor sem nome', () => {
    renderizar([{ ...ana, valor: 0, empresa_nome: null }])
    expect(screen.getByRole('button')).toHaveTextContent(/Fornecedor sem nome.*R\$\s0,00/)
  })

  it('na página da própria pessoa ou empresa, a coluna dela não aparece', () => {
    renderizar([ana], 'sem-parlamentar')
    expect(screen.getByRole('button')).not.toHaveTextContent('Ana Exemplo')
    expect(screen.getByRole('button')).toHaveTextContent('Empresa Exemplo Ltda')
  })

  it('coluna da empresa escondida na página dela', () => {
    renderizar([ana], 'sem-empresa')
    expect(screen.getByRole('button')).not.toHaveTextContent('Empresa Exemplo Ltda')
    expect(screen.getByRole('button')).toHaveTextContent('Ana Exemplo')
  })
})

describe('detalhe do caso', () => {
  it('explicação e cautela só aparecem com o caso aberto',  () => {
    renderizar([ana, joao])
    expect(screen.queryByText(/O que é:/)).toBeNull()
  })

  it('documentos, sanções, explicação, regra, links e data dos dados', async () => {
    const { botao, usuario } = await abrir(ana)
    expect(botao).toHaveFocus()
    expect(botao).toHaveAttribute('aria-expanded', 'true')
    const notas = screen.getByRole('region', { name: /^1 nota, R\$\s1\.200,00$/ })
    expect(within(notas).getByRole('listitem')).toHaveTextContent('14/08/2026')
    expect(notas).toHaveTextContent('Sanções 1 e 2')
    expect(within(notas).getByRole('link', { name: 'Ver a nota' })).toHaveAttribute(
      'href',
      'https://www.camara.leg.br/cota-parlamentar/documentos/publ/1/2026/1.pdf',
    )
    const sancoes = screen.getByRole('region', { name: '2 sanções vigentes na data' })
    expect(sancoes).toHaveTextContent('1. Ministerio Exemplo')
    expect(sancoes).toHaveTextContent('De 01/03/2025 a 01/03/2027. Alcance: Na Esfera')
    expect(sancoes).toHaveTextContent('De 10/06/2024, sem data final.')
    expect(screen.getByText(/O parlamentar foi reembolsado pela cota/)).toBeInTheDocument()
    expect(screen.getByText(/A cota reembolsa gastos do parlamentar/)).toBeInTheDocument()
    expect(screen.getByText(/Despesa de cota com fornecedor que tinha sanção/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Página de Ana Exemplo' })).toHaveAttribute(
      'href',
      '/parlamentar/camara-900001',
    )
    expect(screen.getByRole('link', { name: 'Página de Empresa Exemplo Ltda' })).toHaveAttribute(
      'href',
      '/empresa/11222333',
    )
    expect(screen.getByText('Dados de 07/10/2026 às 08:02.')).toBeInTheDocument()
    await usuario.click(botao)
    expect(screen.queryByText(/O que é:/)).toBeNull()
  })

  it('linha do tempo: uma barra por sanção e uma marca por documento', async () => {
    const { container } = await abrir(ana)
    expect(screen.getByRole('img', { name: /^Linha do tempo de/ })).toBeInTheDocument()
    expect(container.querySelectorAll('[data-periodo]')).toHaveLength(2)
    expect(container.querySelectorAll('[data-marca]')).toHaveLength(1)
  })

  it('correspondência fraca explicada; sem sanção, sem linha do tempo nem seção de sanções', async () => {
    await abrir(joao)
    expect(screen.getByText(new RegExp(AVISO_HOMONIMO))).toBeInTheDocument()
    expect(screen.getByText('Parlamentar sócio da empresa desde 20/05/2019')).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /Linha do tempo/ })).toBeNull()
    expect(screen.queryByRole('region', { name: /sanç/ })).toBeNull()
  })

  it('a mesma sanção em vários alertas do documento conta uma vez', async () => {
    await abrir(
      ana,
      detalheCom(({ documentos }) => {
        const [d] = documentos
        if (d) d.alertas = [1, 2, 3].map((n) => ({ alerta_id: String(n), sancao_id: 'ceis:123456' }))
      }),
    )
    expect(screen.getByText('Sanção 1')).toBeInTheDocument()
  })

  it('6 documentos e 3 sanções; os botões mostram mais e levam o foco ao primeiro novo', async () => {
    const { usuario } = await abrir(
      ana,
      detalheCom((caso) => {
        const [d] = caso.documentos
        const [s] = caso.sancoes
        if (!d || !s) throw new Error('exemplo vazio')
        caso.documentos = Array.from({ length: 60 }, (_, i) => ({ ...d, documento_id: `d${i}` }))
        caso.sancoes = Array.from({ length: 5 }, (_, i) => ({ ...s, sancao_id: `s${i}` }))
      }),
    )
    const notas = screen.getByRole('region', { name: /^60 notas/ })
    expect(within(notas).getAllByRole('listitem')).toHaveLength(6)
    await usuario.click(within(notas).getByRole('button', { name: /^Mostrar mais 50 de 54 restantes/ }))
    const links = within(notas).getAllByRole('link')
    expect(links).toHaveLength(56)
    expect(links[6]).toHaveFocus()
    await usuario.click(within(notas).getByRole('button', { name: /^Mostrar mais 4/ }))
    expect(within(notas).getAllByRole('link')).toHaveLength(60)

    const sancoes = screen.getByRole('region', { name: /^5 sanções/ })
    expect(within(sancoes).getAllByRole('listitem')).toHaveLength(3)
    await usuario.click(within(sancoes).getByRole('button', { name: 'Mostrar mais 2 sanções' }))
    expect(within(sancoes).getAllByRole('listitem')[3]).toHaveFocus()
  })

  it('data no futuro é marcada como erro da fonte', async () => {
    await abrir(
      ana,
      detalheCom(({ documentos }) => {
        if (documentos[0]) documentos[0].data = '2062-08-14'
      }),
    )
    expect(screen.getByText(/Data no futuro: provável erro na fonte/)).toBeInTheDocument()
  })

  it('falha ao baixar: tentar de novo dentro do caso, e a lista continua', async () => {
    servir({ 'casos/detalhe/a1.json': REDE })
    const { usuario } = renderizar([ana, joao])
    await usuario.click(screen.getByRole('button', { name: /Ana Exemplo/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar este caso.')
    expect(screen.getByRole('button', { name: /Joao Modelo/ })).toBeInTheDocument()
    servir()
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('region', { name: /^1 nota/ })).toBeInTheDocument()
  })

  describe('copiar o link', () => {
    const escrever = vi.fn<(texto: string) => Promise<void>>()
    beforeEach(() => void escrever.mockReset())

    async function copiar() {
      const { usuario } = await abrir(ana)
      // depois do setup do user-event, que instala a própria área de transferência
      vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(escrever)
      await usuario.click(screen.getByRole('button', { name: 'Copiar link deste caso' }))
    }

    it('leva a /alertas com o caso aberto', async () => {
      escrever.mockResolvedValue()
      await copiar()
      expect(escrever).toHaveBeenCalledWith(`${window.location.origin}/alertas?caso=a10000000001`)
      expect(await screen.findByText('Link copiado.')).toBeInTheDocument()
    })

    it('se o navegador não deixar copiar, o endereço aparece', async () => {
      escrever.mockRejectedValue(new Error('negado'))
      await copiar()
      await waitFor(() =>
        expect(screen.getByText(/Copie o endereço: .*caso=a10000000001/)).toBeInTheDocument(),
      )
    })
  })
})
