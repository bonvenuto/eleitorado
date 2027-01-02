import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Link, useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router'
import {
  MAXIMO_RESULTADOS,
  analisarConsulta,
  buscarTexto,
  consultaBuscavel,
  type ResultadoBusca,
} from '../busca'
import { rotaEmpresa, rotaParlamentar } from '../caminhos'
import { formatarCnpj, formatarInteiro } from '../formato'
import { useDados } from '../useDados'

const CASA = { camara: 'Câmara', senado: 'Senado' } as const

function Mensagem({ children }: { children: ReactNode }) {
  return <p className="text-tinta-2">{children}</p>
}

/** pausa na digitação antes de gravar a consulta no endereço */
const PAUSA_MS = 300

/** no celular, cada resultado tem altura para o dedo */
const RESULTADO = 'max-md:inline-block max-md:py-2.5'

const juntar = (partes: (string | null)[]) => partes.filter(Boolean).join(' · ')

/**
 * O texto da caixa, guardado em `?q=` para o "voltar" e os links recuperarem a busca. A digitação
 * troca a entrada do histórico em vez de criar outra; `gravar` antecipa a gravação antes de sair.
 */
function useConsultaNoEndereco() {
  const navegar = useNavigate()
  const navegacao = useNavigationType()
  const { state } = useLocation() as { state: { daBusca?: boolean } | null }
  const [parametros] = useSearchParams()
  const q = parametros.get('q') ?? ''
  const [texto, setTexto] = useState(q)
  const [qAnterior, setQAnterior] = useState(q)
  if (q !== qAnterior) {
    setQAnterior(q)
    // a mudança veio de fora (voltar, link), não da própria digitação
    if (navegacao === 'POP' || !state?.daBusca) setTexto(q)
  }

  function gravar() {
    const consulta = texto.trim()
    if (consulta === q) return
    const novos = new URLSearchParams(parametros)
    if (consulta) novos.set('q', consulta)
    else novos.delete('q')
    void navegar({ search: novos.toString() }, { replace: true, state: { daBusca: true } })
  }

  useEffect(() => {
    const espera = setTimeout(gravar, PAUSA_MS)
    return () => clearTimeout(espera)
    // só a digitação agenda a gravação
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto])

  return { texto, setTexto, gravar }
}

interface PropsBusca {
  /** `capa`: a grande, sobre a faixa; `pagina`: no meio do texto; `topo`: na barra, com painel */
  variante: 'capa' | 'pagina' | 'topo'
  texto: string
  aoDigitar: (texto: string) => void
  /** antes de levar o foco aos resultados */
  aoFicar?: () => void
  /** antes de abrir uma página pela busca */
  aoSair: () => void
  /** só na do topo: o painel de resultados pode estar fechado com texto na caixa */
  aberta?: boolean
  focarAoAbrir?: boolean
}

const CAMPO = {
  capa: 'h-13.5 flex-1 rounded-l-campo bg-faixa-tinta px-4 text-acao-tinta placeholder:text-acao-tinta/75 md:h-15 md:px-5',
  pagina: 'h-12 flex-1 rounded-l-campo border border-r-0 border-borda bg-papel px-4 placeholder:text-tinta-2',
  topo: 'h-11 w-full rounded-campo border border-borda bg-papel px-3.5 placeholder:text-tinta-2',
} as const

function Busca({
  variante,
  texto,
  aoDigitar,
  aoFicar,
  aoSair,
  aberta = true,
  focarAoAbrir = false,
}: PropsBusca) {
  const id = useId()
  const navegar = useNavigate()
  const campo = useRef<HTMLInputElement>(null)
  const noTopo = variante === 'topo'
  const areaResultados = useRef<HTMLDivElement>(null)
  /** consulta enviada com Enter antes de o resultado chegar */
  const enviada = useRef<string | null>(null)
  const consulta = analisarConsulta(texto)
  const buscavel = consulta.tipo === 'texto' && consultaBuscavel(consulta)
  const chave = buscavel ? `busca:${consulta.palavras.join(' ')}` : 'busca:'
  const estado = useDados(chave, () =>
    consulta.tipo === 'texto' && consultaBuscavel(consulta)
      ? buscarTexto(consulta)
      : Promise.resolve(null),
  )

  const achados = estado.estado === 'ok' ? estado.dados : null

  useEffect(() => {
    if (focarAoAbrir) campo.current?.focus({ preventScroll: true })
    // só ao abrir a página
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function abrir(rota: string) {
    aoSair()
    void navegar(rota)
  }

  /** um resultado: abre; vários: foco no primeiro; nenhum: a mensagem já está na tela */
  function usarResultado(r: ResultadoBusca) {
    const [parlamentar] = r.parlamentares
    const [empresa] = r.empresas
    const unico = r.totalParlamentares + r.totalEmpresas === 1 && !r.pedeMaisLetras
    if (unico && parlamentar) abrir(rotaParlamentar(parlamentar.id))
    else if (unico && empresa) abrir(rotaEmpresa(empresa.raiz))
    else {
      aoFicar?.()
      areaResultados.current?.querySelector('a')?.focus()
    }
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (consulta.tipo === 'cnpj') abrir(rotaEmpresa(consulta.raiz))
    else if (achados) usarResultado(achados)
    else if (buscavel) enviada.current = chave
  }

  useEffect(() => {
    if (!achados || enviada.current !== chave) return
    enviada.current = null
    usarResultado(achados)
    // só a chegada do resultado interessa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [achados, chave])

  function resultados(): ReactNode {
    if (consulta.tipo === 'vazia') return null
    if (consulta.tipo === 'cnpj') {
      return (
        <p>
          <Link to={rotaEmpresa(consulta.raiz)}>
            Ver a empresa de CNPJ {formatarCnpj(consulta.raiz)}
          </Link>
        </p>
      )
    }
    if (!buscavel) return <Mensagem>Digite pelo menos 3 letras.</Mensagem>
    if (estado.estado === 'carregando') return <p role="status">Buscando…</p>
    if (estado.estado === 'erro') {
      if (estado.erro.motivo === 'esquema') {
        return (
          <p role="alert">Os dados mudaram de formato e este site precisa ser atualizado.</p>
        )
      }
      return (
        <div role="alert" className="flex items-center gap-3">
          <p>Busca indisponível no momento.</p>
          <button
            type="button"
            onClick={estado.tentarDeNovo}
            className="botao"
          >
            Tentar de novo
          </button>
        </div>
      )
    }
    const r = estado.dados
    if (!r) return null
    const nada = r.parlamentares.length === 0 && r.empresas.length === 0
    return (
      <div className="flex flex-col gap-4">
        {r.parlamentares.length > 0 && (
          <div>
            <p className="font-semibold">Parlamentares</p>
            <ul aria-label="Parlamentares encontrados" className="mt-2 flex flex-col md:gap-2">
              {r.parlamentares.map((p) => (
                <li key={p.id}>
                  <Link to={rotaParlamentar(p.id)} className={RESULTADO}>
                    {p.nome ?? p.id}{' '}
                    <span className="text-tinta-2">{juntar([p.partido, p.uf, CASA[p.casa]])}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {r.totalParlamentares > r.parlamentares.length && (
              <Mensagem>
                Mostrando {MAXIMO_RESULTADOS} de {formatarInteiro(r.totalParlamentares)}{' '}
                parlamentares. Digite mais palavras para refinar.
              </Mensagem>
            )}
          </div>
        )}
        {r.empresas.length > 0 && (
          <div>
            <p className="font-semibold">Empresas</p>
            <ul aria-label="Empresas encontradas" className="mt-2 flex flex-col md:gap-2">
              {r.empresas.map((e) => (
                <li key={e.raiz}>
                  <Link to={rotaEmpresa(e.raiz)} className={RESULTADO}>
                    {e.nome ?? formatarCnpj(e.raiz)}{' '}
                    <span className="text-tinta-2">{juntar([e.uf, e.situacao])}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {r.totalEmpresas > r.empresas.length && (
              <Mensagem>
                Mostrando {MAXIMO_RESULTADOS} de {formatarInteiro(r.totalEmpresas)} empresas.
                Digite mais palavras para refinar.
              </Mensagem>
            )}
          </div>
        )}
        {r.pedeMaisLetras && (
          <Mensagem>
            Há muitas empresas com palavras começando por “{consulta.chave}”. Digite mais uma
            letra para ver todas.
          </Mensagem>
        )}
        {r.semChaveDeEmpresa && (
          <Mensagem>
            Palavras comuns (como LTDA, COMERCIO e SERVICOS) e palavras com menos de 3 letras não
            entram na busca de empresas.
          </Mensagem>
        )}
        {nada && !r.pedeMaisLetras && (
          <div>
            <Mensagem>Nenhum resultado para “{texto.trim()}”.</Mensagem>
            <Mensagem>
              Confira a grafia, tente só um dos nomes ou, para empresas, digite o CNPJ.
            </Mensagem>
          </div>
        )}
      </div>
    )
  }

  const conteudo = aberta ? resultados() : null
  return (
    <div className="w-full">
      <form
        role="search"
        aria-label={noTopo ? 'Busca do topo' : 'Busca'}
        onSubmit={enviar}
        className="flex flex-col gap-2"
      >
        <label
          htmlFor={id}
          className={
            noTopo ? 'sr-only' : `text-apoio ${variante === 'capa' ? 'text-faixa-tinta-2' : 'text-tinta-2'}`
          }
        >
          Buscar parlamentar, empresa ou CNPJ
        </label>
        <div className="flex">
          <input
            ref={campo}
            id={id}
            type="search"
            value={texto}
            onChange={(evento) => {
              enviada.current = null
              aoDigitar(evento.target.value)
            }}
            placeholder={noTopo ? 'Nome, empresa ou CNPJ' : 'Ex.: Silva ou 00.000.000'}
            autoComplete="off"
            spellCheck={false}
            className={`min-w-0 focus-visible:relative ${CAMPO[variante]}`}
          />
          {!noTopo && (
            <button
              type="submit"
              className="rounded-r-campo bg-acao px-4.5 font-semibold text-acao-tinta md:px-7"
            >
              Buscar
            </button>
          )}
        </div>
      </form>
      <div
        ref={areaResultados}
        aria-live="polite"
        // o clique num texto do painel não pode contar como "saiu da busca"
        tabIndex={noTopo ? -1 : undefined}
        onClickCapture={(evento) => {
          if ((evento.target as Element).closest('a')) aoSair()
        }}
        className={
          conteudo === null
            ? ''
            : noTopo
              ? 'quadro absolute top-full right-0 mt-2 max-h-[70vh] w-110 overflow-y-auto border-borda outline-none'
              : 'quadro mt-3 text-tinta'
        }
      >
        {conteudo}
      </div>
    </div>
  )
}

/** a busca de uma página: a consulta fica no endereço */
export function CaixaBusca({ variante = 'pagina' }: { variante?: 'capa' | 'pagina' }) {
  const { texto, setTexto, gravar } = useConsultaNoEndereco()
  const { state } = useLocation() as { state: { focarBusca?: boolean } | null }
  // no "voltar" e ao recarregar, o estado da entrada ainda está lá, mas ninguém pediu o foco
  const pedida = useNavigationType() === 'PUSH' && state?.focarBusca === true
  return (
    <Busca
      variante={variante}
      texto={texto}
      aoDigitar={setTexto}
      aoFicar={gravar}
      aoSair={gravar}
      focarAoAbrir={pedida}
    />
  )
}

/**
 * A busca da barra do topo. Não usa o endereço, porque em `/alertas` o `?q=` é da lista. O painel
 * fecha com Esc, ao sair da busca e ao abrir um resultado.
 */
export function BuscaDoTopo() {
  const [texto, setTexto] = useState('')
  const [aberta, setAberta] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)

  function aoTeclar(evento: KeyboardEvent) {
    if (evento.key !== 'Escape' || !aberta || !texto) return
    // alguns navegadores apagam o texto de um campo de busca no Esc
    evento.preventDefault()
    caixa.current?.querySelector('input')?.focus()
    setAberta(false)
  }

  function aoPerderFoco(evento: FocusEvent) {
    if (!caixa.current?.contains(evento.relatedTarget)) setAberta(false)
  }

  return (
    <div
      ref={caixa}
      onKeyDown={aoTeclar}
      onFocus={(evento) => {
        if (evento.target instanceof HTMLInputElement) setAberta(true)
      }}
      onBlur={aoPerderFoco}
      className="relative w-80 max-lg:hidden"
    >
      <Busca
        variante="topo"
        texto={texto}
        aberta={aberta}
        aoDigitar={(novo) => {
          setTexto(novo)
          setAberta(true)
        }}
        aoSair={() => {
          setTexto('')
          setAberta(false)
        }}
      />
    </div>
  )
}
