import { useEffect, useRef } from 'react'
import { Link, useNavigationType, useSearchParams } from 'react-router'
import { AVISO_ALERTA, ListaAlertas } from '../componentes/Alertas'
import { AvisoErro, Carregando } from '../componentes/Estados'
import { Secao } from '../componentes/Secao'
import { rotaAlertas } from '../caminhos'
import { carregarAlertas, carregarResumo } from '../dados'
import { contar, formatarInstante } from '../formato'
import type { AlertaTipo } from '../tipos'
import { useDados } from '../useDados'
import { useTitulo } from '../useTitulo'
import { NaoEncontrada } from './NaoEncontrada'

interface PropsPaginacao {
  nome: string
  tipo: string
  pagina: number
  paginas: number
}

function Paginacao({ nome, tipo, pagina, paginas }: PropsPaginacao) {
  return (
    <nav aria-label={nome} className="flex flex-wrap items-center gap-4">
      {pagina > 1 && (
        <Link to={rotaAlertas(tipo, pagina - 1)} className="botao">
          Página anterior
        </Link>
      )}
      <p className="text-tinta-2">
        Página {pagina} de {paginas}
      </p>
      {pagina < paginas && (
        <Link to={rotaAlertas(tipo, pagina + 1)} className="botao">
          Próxima página
        </Link>
      )}
    </nav>
  )
}

interface PropsPagina {
  tipo: AlertaTipo
  pagina: number
  tipos: AlertaTipo[]
  geradoEm: string
}

function PaginaDoTipo({ tipo, pagina, tipos, geradoEm }: PropsPagina) {
  // tipo sem alertas não tem arquivo (o pipeline só gera páginas com itens)
  const vazio = tipo.quantidade === 0
  const estado = useDados(`alertas:${tipo.tipo}:${pagina}`, () =>
    vazio ? Promise.resolve(null) : carregarAlertas(tipo.tipo, pagina),
  )
  if (vazio) {
    return <p className="text-tinta-2">Nenhum alerta deste tipo nos dados de {formatarInstante(geradoEm)}.</p>
  }
  if (estado.estado === 'carregando') {
    // com a altura da tela, o título da lista já pode ir para o topo antes de os dados chegarem
    return (
      <div className="min-h-dvh">
        <Carregando />
      </div>
    )
  }
  if (estado.estado === 'erro') {
    return <AvisoErro erro={estado.erro} tentarDeNovo={estado.tentarDeNovo} />
  }
  const atual = estado.dados
  if (!atual) return null
  return (
    <div className="flex flex-col gap-6">
      <p className="text-tinta-2">{contar(atual.total, 'alerta', 'alertas')} deste tipo.</p>
      {atual.paginas > 1 && (
        <Paginacao
          nome="Paginação, antes da lista"
          tipo={tipo.tipo}
          pagina={atual.pagina}
          paginas={atual.paginas}
        />
      )}
      <ListaAlertas
        alertas={atual.alertas}
        total={atual.total}
        tipos={tipos}
        geradoEm={geradoEm}
        verTodos={false}
      />
      <Paginacao
        nome="Paginação, depois da lista"
        tipo={tipo.tipo}
        pagina={atual.pagina}
        paginas={atual.paginas}
      />
    </div>
  )
}

function ListaDoTipo({ tipo, pagina, tipos, geradoEm }: PropsPagina) {
  const titulo = useRef<HTMLHeadingElement>(null)
  const navegacao = useNavigationType()
  const lista = `${tipo.tipo}:${pagina}`
  const anterior = useRef(lista)
  useEffect(() => {
    if (anterior.current === lista) return
    anterior.current = lista
    // no "voltar", a tela vai para onde a pessoa estava (useRolagem)
    if (navegacao === 'POP') return
    titulo.current?.focus({ preventScroll: true })
    titulo.current?.scrollIntoView()
  }, [lista, navegacao])

  return (
    <>
      <nav aria-label="Tipos de alerta" className="mt-10 md:mt-14">
        <ul className="flex flex-wrap gap-2">
          {tipos.map((t) => {
            const atual = t.tipo === tipo.tipo
            return (
              <li key={t.tipo}>
                <Link
                  to={rotaAlertas(t.tipo)}
                  aria-current={atual ? 'page' : undefined}
                  className={`inline-flex min-h-11 items-center rounded-campo border px-3.5 py-1.5 text-apoio no-underline ${
                    atual ? 'border-marca bg-marca text-papel' : 'border-borda bg-papel text-tinta'
                  }`}
                >
                  {t.titulo} ({contar(t.quantidade, 'alerta', 'alertas')})
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      <Secao titulo={tipo.titulo} refTitulo={titulo}>
        <PaginaDoTipo key={tipo.tipo} tipo={tipo} pagina={pagina} tipos={tipos} geradoEm={geradoEm} />
      </Secao>
    </>
  )
}

function numeroDaPagina(valor: string | null): number {
  const n = Number(valor ?? '1')
  return Number.isInteger(n) && n >= 1 ? n : 1
}

export function PaginaAlertas() {
  useTitulo('Alertas')
  const [parametros] = useSearchParams()
  const resumo = useDados('resumo', carregarResumo)
  if (resumo.estado === 'carregando') return <Carregando />
  if (resumo.estado === 'erro') {
    return <AvisoErro erro={resumo.erro} tentarDeNovo={resumo.tentarDeNovo} />
  }
  const tipos = [...resumo.dados.alerta_tipos].sort((a, b) => a.ordem - b.ordem)
  const pedido = parametros.get('tipo')
  const tipo = pedido
    ? tipos.find((t) => t.tipo === pedido)
    : (tipos.find((t) => t.quantidade > 0) ?? tipos[0])
  if (!tipo) return <NaoEncontrada />
  const pagina = numeroDaPagina(parametros.get('pagina'))

  return (
    <>
      <header className="flex max-w-3xl flex-col gap-4">
        <h1 className="titulo-pagina">Alertas automáticos</h1>
        <p className="text-tinta-2">{AVISO_ALERTA}</p>
      </header>

      <Secao titulo="Como cada alerta é gerado">
        <div className="grid gap-4 sm:grid-cols-2">
          {tipos.map((t) => (
            <div key={t.tipo} className="quadro flex flex-col gap-2">
              <h3 className="text-subtitulo font-semibold">{t.titulo}</h3>
              <p>{t.explicacao}</p>
              <p className="text-tinta-2">
                <strong className="text-tinta">Cuidado:</strong> {t.cautela}
              </p>
              <p className="text-apoio text-tinta-2">{contar(t.quantidade, 'alerta', 'alertas')}</p>
            </div>
          ))}
        </div>
      </Secao>

      <ListaDoTipo tipo={tipo} pagina={pagina} tipos={tipos} geradoEm={resumo.dados.gerado_em} />
    </>
  )
}
