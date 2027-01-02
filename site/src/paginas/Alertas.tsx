import { useId, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { rotaAlertas } from '../caminhos'
import {
  AVISO_ALERTA,
  casosDoIndice,
  filtrarCasos,
  filtrosDoEndereco,
  rotuloDoTipo,
  tipoExisteNaAba,
  type FiltrosDaPagina,
} from '../casos'
import { CampoDeBusca, Selecao } from '../componentes/Campos'
import { CasosPaginados } from '../componentes/CasosPaginados'
import { Cautela } from '../componentes/Cautela'
import { AvisoErro, Carregando } from '../componentes/Estados'
import { Secao } from '../componentes/Secao'
import { carregarIndiceCasos, carregarResumo } from '../dados'
import { contar, formatarInteiro } from '../formato'
import { nomeDoPartido } from '../nomes'
import type { Aba, AlertaTipo, IndiceCasos, Resumo } from '../tipos'
import { useAncora } from '../useRolagem'
import { useConsultaNoEndereco } from '../useConsultaNoEndereco'
import { useDados } from '../useDados'
import { useTitulo } from '../useTitulo'

const ABAS: [Aba, string][] = [
  ['parlamentares', 'Parlamentares'],
  ['orgaos', 'Contratos e licitações'],
]
const SEM_FILTRO = { tipo: '', casa: '', partido: '', uf: '' }

/** valores diferentes de um campo dos parlamentares, em ordem */
function opcoesDe(
  indice: IndiceCasos,
  campo: 'partido' | 'uf',
  texto: (valor: string) => string = (valor) => valor,
): [string, string][] {
  const valores = new Set(indice.parlamentares.flatMap((p) => p[campo] ?? []))
  return [...valores]
    .map((valor): [string, string] => [valor, texto(valor)])
    .sort(([, a], [, b]) => a.localeCompare(b, 'pt-BR'))
}

interface PropsFiltros {
  indice: IndiceCasos
  tipos: AlertaTipo[]
  filtros: FiltrosDaPagina
  texto: string
  aoDigitar: (texto: string) => void
  aoFiltrar: (mudanca: Partial<FiltrosDaPagina>) => void
}

function Filtros({ indice, tipos, filtros, texto, aoDigitar, aoFiltrar }: PropsFiltros) {
  const idPainel = useId()
  const [aberto, setAberto] = useState(false)
  const { aba, tipo, casa, partido, uf } = filtros
  const ativos = [tipo, casa, partido, uf].filter(Boolean).length
  const pessoas = aba === 'parlamentares'
  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)_auto] gap-2 px-4 pt-3.5 md:grid-cols-4 lg:px-5 lg:pt-5 ${
        pessoas
          ? 'lg:grid-cols-[minmax(0,1fr)_250px_160px_150px_110px]'
          : 'lg:grid-cols-[minmax(0,1fr)_290px]'
      }`}
    >
      <div className={pessoas ? 'md:max-lg:col-span-4' : 'md:max-lg:col-span-2'}>
        <CampoDeBusca
          rotulo={pessoas ? 'Filtrar por parlamentar, empresa ou CNPJ' : 'Filtrar por órgão, empresa ou CNPJ'}
          valor={texto}
          aoMudar={aoDigitar}
        />
      </div>
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={idPainel}
        onClick={() => setAberto((a) => !a)}
        className="h-12 rounded-campo border border-borda px-3.5 md:hidden"
      >
        Filtros{ativos > 0 && ` (${ativos})`}
      </button>
      <div
        id={idPainel}
        className={`col-span-2 grid gap-2 md:contents ${aberto ? '' : 'max-md:hidden'} ${pessoas ? 'max-md:grid-cols-2 max-md:*:first:col-span-2' : ''}`}
      >
        <div className={pessoas ? '' : 'md:max-lg:col-span-2'}>
          <Selecao
            rotulo="Motivo"
            todos="Todos os motivos"
            valor={tipo}
            opcoes={tipos
              .filter((t) => indice.tipos.includes(t.tipo))
              .map((t) => [t.tipo, rotuloDoTipo(t.tipo)])}
            aoMudar={(valor) => aoFiltrar({ tipo: valor })}
          />
        </div>
        {pessoas && (
          <>
            <Selecao
              rotulo="Casa"
              todos="As duas casas"
              valor={casa}
              opcoes={[
                ['camara', 'Câmara'],
                ['senado', 'Senado'],
              ]}
              aoMudar={(valor) => aoFiltrar({ casa: valor })}
            />
            <Selecao
              rotulo="Partido"
              todos="Partido"
              valor={partido}
              opcoes={opcoesDe(indice, 'partido', nomeDoPartido)}
              aoMudar={(valor) => aoFiltrar({ partido: valor })}
            />
            <Selecao
              rotulo="UF"
              todos="UF"
              valor={uf}
              opcoes={opcoesDe(indice, 'uf')}
              aoMudar={(valor) => aoFiltrar({ uf: valor })}
            />
          </>
        )}
      </div>
    </div>
  )
}

interface PropsAbas {
  aba: Aba
  /** quantidade de casos em cada aba; ausente enquanto não se sabe */
  quantidades: Partial<Record<Aba, number>>
  /** no celular a quantidade só cabe, e só importa, com busca */
  comBusca: boolean
  rota: (aba: Aba) => string
}

function Abas({ aba, quantidades, comBusca, rota }: PropsAbas) {
  return (
    <nav aria-label="Grupos de casos">
      <ul className="flex gap-1 border-b border-borda">
        {ABAS.map(([chave, nome]) => {
          const atual = chave === aba
          const quantidade = quantidades[chave]
          return (
            <li key={chave}>
              <Link
                to={rota(chave)}
                aria-current={atual ? 'page' : undefined}
                className={`-mb-px flex min-h-12 items-center gap-2 rounded-t-quadro border px-3.5 py-1 leading-tight no-underline md:px-5 ${
                  atual
                    ? 'border-borda border-b-papel bg-papel font-semibold text-tinta'
                    : 'border-transparent text-tinta-2 hover:underline'
                }`}
              >
                {nome}{' '}
                {quantidade !== undefined && (
                  <span className={`font-normal tabular-nums ${comBusca ? '' : 'max-md:hidden'}`}>
                    {formatarInteiro(quantidade)}
                  </span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function ComoFunciona({ tipos }: { tipos: AlertaTipo[] }) {
  const id = 'como-funciona'
  useAncora(id)
  return (
      <Secao id={id} titulo="Como cada alerta é gerado">
        <p className="max-w-3xl">
          {AVISO_ALERTA} Cada caso junta os documentos do mesmo motivo, com a mesma empresa e o mesmo
          parlamentar ou órgão.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {tipos.map((t) => (
            <div key={t.tipo} className="quadro flex flex-col gap-2">
              <h3 className="text-subtitulo font-semibold">{t.titulo}</h3>
              <p>{t.explicacao}</p>
              <p className="text-tinta-2">
                <strong className="text-tinta">Cuidado:</strong> {t.cautela}
              </p>
            </div>
          ))}
        </div>
      </Secao>
  )
}

/** o que a entrada do histórico guarda, para o "voltar" reencontrar a lista do mesmo tamanho */
type EstadoDaEntrada = { mostrados?: number } | null

function Conteudo({ resumo }: { resumo: Resumo }) {
  const navegar = useNavigate()
  const { state } = useLocation() as { state: EstadoDaEntrada }
  const [parametros] = useSearchParams()
  const { texto, setTexto } = useConsultaNoEndereco('caso')
  const pedidos = filtrosDoEndereco(parametros)
  const filtros: FiltrosDaPagina = { ...pedidos, q: texto.trim() }
  // a lista acompanha a digitação; o endereço, só na pausa. Até lá, o que ele guarda é da busca antiga
  const digitando = filtros.q !== pedidos.q.trim()
  if (digitando) filtros.caso = ''
  const { aba } = filtros
  const outra: Aba = aba === 'parlamentares' ? 'orgaos' : 'parlamentares'
  const comBusca = filtros.q !== ''
  const indice = useDados(`casos:${aba}`, () => carregarIndiceCasos(aba))
  // a outra aba só interessa para dizer quantos casos a busca achou nela
  const daOutra = useDados(`casos-da-outra:${comBusca ? outra : ''}`, () =>
    comBusca ? carregarIndiceCasos(outra) : Promise.resolve(null),
  )
  const tipos = [...resumo.alerta_tipos].sort((a, b) => a.ordem - b.ordem)

  const filtrosNaOutra = {
    aba: outra,
    q: filtros.q,
    tipo: tipoExisteNaAba(filtros.tipo, outra) ? filtros.tipo : '',
  }
  const rotaDaAba = (chave: Aba) =>
    rotaAlertas(chave === aba ? { ...filtros, caso: '' } : filtrosNaOutra)
  const filtrar = (mudanca: Partial<FiltrosDaPagina>) =>
    void navegar(rotaAlertas({ ...filtros, caso: '', ...mudanca }))

  const casos = indice.estado === 'ok' ? casosDoIndice(indice.dados) : []
  const filtrados = filtrarCasos(casos, filtros)
  const aberto = casos.find((c) => c.caso_id === filtros.caso) ?? null

  let naOutra: number | undefined
  if (daOutra.estado === 'ok' && daOutra.dados) {
    naOutra = filtrarCasos(casosDoIndice(daOutra.dados), filtrosNaOutra).length
  } else if (!comBusca && indice.estado === 'ok' && tipos.every((t) => t.casos !== undefined)) {
    // sem baixar a outra aba: o total de todos os tipos menos o desta
    naOutra = tipos.reduce((soma, t) => soma + (t.casos ?? 0), 0) - indice.dados.total
  }
  const pronto = indice.estado === 'ok'
  const quantidades = { [aba]: pronto ? filtrados.length : undefined, [outra]: naOutra }
  const nomeDaOutra = ABAS.find(([chave]) => chave === outra)?.[1]

  return (
    <>
      <header className="flex items-baseline justify-between gap-4 pb-3 md:pb-5">
        <h1 className="titulo-pagina">Alertas</h1>
        <p role="status" className="text-right text-tinta-2">
          {pronto && contar(filtrados.length, 'caso', 'casos')}
          <span className="max-md:hidden">
            {pronto && ', do documento mais recente ao mais antigo'}
          </span>
        </p>
      </header>

      <Abas aba={aba} quantidades={quantidades} comBusca={comBusca} rota={rotaDaAba} />
      <div
        className={`${pronto ? '' : 'min-h-dvh'} overflow-clip rounded-b-quadro border border-t-0 border-borda bg-papel`}
      >
        {indice.estado === 'carregando' && (
          <div className="p-5">
            <Carregando />
          </div>
        )}
        {indice.estado === 'erro' && (
          <div className="p-5">
            <AvisoErro erro={indice.erro} tentarDeNovo={indice.tentarDeNovo} paginaExiste />
          </div>
        )}
        {pronto && (
          <>
            <Filtros
              indice={indice.dados}
              tipos={tipos}
              filtros={filtros}
              texto={texto}
              aoDigitar={setTexto}
              aoFiltrar={filtrar}
            />
            <div className="sticky top-0 z-10 bg-papel px-4 py-2.5 lg:px-5">
              <Cautela>
                <Link to={{ search: parametros.toString(), hash: 'como-funciona' }} state={state}>
                  Entenda
                </Link>
              </Cautela>
            </div>
            {filtros.caso && !aberto && (
              <p role="status" className="px-4 py-2 lg:px-5">
                Este caso não está mais nos dados.
              </p>
            )}
            {filtrados.length === 0 && (
              <div className="flex flex-col items-start gap-3 px-4 py-4 lg:px-5">
                <p>Nenhum caso com esta busca e estes filtros.</p>
                <button
                  type="button"
                  className="botao"
                  onClick={() => {
                    setTexto('')
                    filtrar({ ...SEM_FILTRO, q: '' })
                  }}
                >
                  Limpar busca e filtros
                </button>
                {comBusca && naOutra !== undefined && naOutra > 0 && (
                  <p>
                    <Link to={rotaDaAba(outra)}>
                      {contar(naOutra, 'caso', 'casos')} em {nomeDaOutra}
                    </Link>
                  </p>
                )}
              </div>
            )}
            {(filtrados.length > 0 || aberto) && (
              <CasosPaginados
                // outra busca ou filtro: a lista recomeça do tamanho inicial
                key={rotaAlertas({ ...filtros, caso: '' })}
                casos={filtrados}
                aberto={aberto}
                aoAlternar={(id) =>
                  void navegar(rotaAlertas({ ...filtros, caso: id === filtros.caso ? '' : id }), {
                    state,
                  })
                }
                mostradosNoInicio={digitando ? undefined : state?.mostrados}
                aoMudar={(mostrados) =>
                  void navegar(rotaAlertas(filtros), { replace: true, state: { mostrados } })
                }
                tipos={tipos}
                geradoEm={resumo.gerado_em}
              />
            )}
          </>
        )}
      </div>
      {indice.estado !== 'carregando' && <ComoFunciona tipos={tipos} />}
    </>
  )
}

export function PaginaAlertas() {
  useTitulo('Alertas')
  const resumo = useDados('resumo', carregarResumo)
  if (resumo.estado === 'carregando') return <Carregando />
  if (resumo.estado === 'erro') {
    return <AvisoErro erro={resumo.erro} tentarDeNovo={resumo.tentarDeNovo} paginaExiste />
  }
  return <Conteudo resumo={resumo.dados} />
}
