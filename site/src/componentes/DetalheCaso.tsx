import { useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { rotaAlertas, rotaEmpresa, rotaParlamentar } from '../caminhos'
import {
  avisoDaCorrespondencia,
  faixasDeNumeros,
  quantidadeDeDocumentos,
  unidadesDoTipo,
} from '../casos'
import { carregarDetalheCaso } from '../dados'
import { fonteDoDocumento } from '../fontes'
import { contar, formatarData, formatarInstante, formatarReais } from '../formato'
import { linhaDoTempo, type LinhaDoTempo } from '../linhaDoTempo'
import { nomeLegivel } from '../nomes'
import type { AlertaTipo, Caso, DetalheCaso as Detalhe, DocumentoCaso, SancaoCaso } from '../tipos'
import { useCelular } from '../useCelular'
import { useDados } from '../useDados'
import { useLargura } from '../useLargura'
import { useMostrarMais } from '../useMostrarMais'

const MAIS_DOCUMENTOS = 50
const SEM_VALOR = 'Sem valor na fonte'

function Titulo({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h4 id={id} className="text-subtitulo font-semibold">
      {children}
    </h4>
  )
}

function BotaoMais({ aoClicar, children }: { aoClicar: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={aoClicar}
      className="min-h-11 text-marca underline underline-offset-3"
    >
      {children}
    </button>
  )
}

function legendaDoPeriodo(caso: Caso): string {
  if (caso.sancoes > 0) return 'Sanção em vigor'
  return caso.tipo === 'empresa_recem_aberta' ? 'Empresa aberta' : 'Empresa irregular na Receita'
}

/** largura que o texto de um ano pede no eixo */
const PASSO_DO_ANO = 44
const ALTURA_MARCA = 22

function DesenhoDaLinha({ caso, linha }: { caso: Caso; linha: LinhaDoTempo }) {
  const [largura, medir] = useLargura()
  const passo = linha.periodos.length > 6 ? 9 : 15
  const altura = linha.periodos.length * passo + ALTURA_MARCA + 6
  // sem espaço para todos os anos, escreve um a cada `salto`
  const salto = Math.max(1, Math.ceil((PASSO_DO_ANO * linha.dias) / (largura * 365)))
  const [, unidades] = unidadesDoTipo(caso.tipo)
  return (
    <figure className="lg:col-span-2">
      <div
        ref={medir}
        role="img"
        aria-label={`Linha do tempo de ${formatarData(linha.inicio)} a ${formatarData(linha.fim)}. As datas estão nas listas abaixo.`}
      >
        <svg
          width={largura}
          height={altura + 18}
          aria-hidden="true"
          className="block fill-tinta-2 text-apoio tabular-nums"
        >
          {linha.anos.map(({ ano, posicao }, i) => {
            const x = posicao * largura
            return (
              <g key={ano}>
                <line
                  x1={x} x2={x} y1={0} y2={altura}
                  strokeDasharray="2 3"
                  className="stroke-borda"
                />
                {i % salto === 0 && x < largura - 34 && (
                  <text x={x + 4} y={altura + 14}>
                    {ano}
                  </text>
                )}
              </g>
            )
          })}
          {linha.periodos.map(({ de, ate }, i) => (
            <rect
              key={i}
              data-periodo
              x={Math.min(de * largura, largura - 3)}
              y={2 + i * passo}
              width={Math.max(3, (ate - de) * largura)}
              height={passo - 5}
              className="fill-periodo"
            />
          ))}
          {linha.marcas.map((posicao, i) => (
            <rect
              key={i}
              data-marca
              x={Math.min(Math.max(posicao * largura - 2, 0), largura - 4)}
              y={altura - ALTURA_MARCA}
              width={4}
              height={ALTURA_MARCA}
              className="fill-alerta"
            />
          ))}
        </svg>
      </div>
      <figcaption
        aria-hidden="true"
        className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-apoio text-tinta-2"
      >
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-5.5 bg-periodo" />
          {legendaDoPeriodo(caso)}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-1 bg-alerta" />
          {unidades.charAt(0).toUpperCase() + unidades.slice(1)}
        </span>
      </figcaption>
    </figure>
  )
}

interface PropsDocumento {
  caso: Caso
  documento: DocumentoCaso
  /** posição (a partir de 1) de cada sanção na lista do caso */
  numeros: Map<string, number>
  mostrarDescricao: boolean
  dadosAte: string
}

function Documento({ caso, documento: d, numeros, mostrarDescricao, dadosAte }: PropsDocumento) {
  const fonte = fonteDoDocumento(caso, d)
  // a mesma sanção pode gerar vários alertas no mesmo documento
  const aplicaveis = [...new Set(d.alertas.flatMap((a) => numeros.get(a.sancao_id ?? '') ?? []))]
  const notas = [
    numeros.size > 1 &&
      aplicaveis.length > 0 &&
      `${aplicaveis.length === 1 ? 'Sanção' : 'Sanções'} ${faixasDeNumeros(aplicaveis)}`,
    mostrarDescricao && d.descricao,
    d.data !== null && d.data > dadosAte && 'Data no futuro: provável erro na fonte',
    d.correspondencia === 'fraca' && 'Correspondência fraca',
  ].filter((nota): nota is string => Boolean(nota))
  return (
    <li
      tabIndex={-1}
      className="flex flex-wrap items-baseline gap-x-3 border-t border-linha py-1 first:border-t-0"
    >
      <span className="w-26 pt-1.5 tabular-nums text-tinta-2">{d.data ? formatarData(d.data) : 'Sem data'}</span>{' '}
      <span className="tabular-nums">{d.valor === null ? SEM_VALOR : formatarReais(d.valor)}</span>{' '}
      <a
        href={fonte.url}
        target="_blank"
        rel="noopener noreferrer"
        className="ml-auto inline-flex min-h-9 items-center max-md:min-h-11"
      >
        {fonte.nome}
      </a>
      {notas.length > 0 && (
        <span className="basis-full pb-1 text-apoio text-tinta-2 md:pl-29">
          {notas.join('. ')}
        </span>
      )}
    </li>
  )
}

function Documentos({ caso, detalhe, dadosAte }: PropsConteudo) {
  const idTitulo = useId()
  const { mostrados, mostrar, lista } = useMostrarMais<HTMLUListElement>(useCelular() ? 4 : 6)
  const { documentos, sancoes } = detalhe
  const numeros = new Map(sancoes.map((s, i) => [s.sancao_id, i + 1]))
  const restantes = documentos.length - mostrados
  const proximos = Math.min(restantes, MAIS_DOCUMENTOS)
  const descricao = documentos[0]?.descricao
  const mesmaDescricao = documentos.every((d) => d.descricao === descricao)
  return (
    <section aria-labelledby={idTitulo}>
      <Titulo id={idTitulo}>
        {quantidadeDeDocumentos(caso.tipo, documentos.length)}
        {caso.valor !== null && `, ${formatarReais(caso.valor)}`}
      </Titulo>
      {mesmaDescricao && descricao && <p className="mt-1">{descricao}</p>}
      <ul ref={lista} className="mt-2">
        {documentos.slice(0, mostrados).map((d) => (
          <Documento
            key={d.documento_id}
            caso={caso}
            documento={d}
            numeros={numeros}
            mostrarDescricao={!mesmaDescricao}
            dadosAte={dadosAte}
          />
        ))}
      </ul>
      {restantes > 0 && (
        <BotaoMais aoClicar={() => mostrar(MAIS_DOCUMENTOS)}>
          Mostrar mais {proximos}
          {proximos < restantes && ` de ${contar(restantes, 'restante', 'restantes')}`}
          <span className="sr-only"> {unidadesDoTipo(caso.tipo)[1]}</span>
        </BotaoMais>
      )}
    </section>
  )
}

function Sancao({ sancao: s, numero }: { sancao: SancaoCaso; numero: number | null }) {
  const fim = s.fim ? `a ${formatarData(s.fim)}` : ', sem data final'
  return (
    <li tabIndex={-1} className="border-t border-linha py-2 first:border-t-0">
      <p className="font-semibold">
        {numero !== null && `${numero}. `}
        {nomeLegivel(s.orgao) || 'Órgão não informado'}
      </p>
      <p className="text-apoio text-tinta-2">
        {s.categoria ?? 'Sanção'}
        {s.cadastro && ` (${s.cadastro})`}. {s.inicio ? `De ${formatarData(s.inicio)}` : 'Sem data de início'}
        {s.fim ? ` ${fim}` : fim}.{s.alcance && ` Alcance: ${s.alcance}.`}
      </p>
    </li>
  )
}

function Sancoes({ sancoes }: { sancoes: SancaoCaso[] }) {
  const idTitulo = useId()
  const { mostrados, mostrar, lista } = useMostrarMais<HTMLUListElement>(useCelular() ? 2 : 3)
  const restantes = sancoes.length - mostrados
  return (
    <section aria-labelledby={idTitulo}>
      <Titulo id={idTitulo}>{contar(sancoes.length, 'sanção vigente', 'sanções vigentes')} na data</Titulo>
      <ul ref={lista} className="mt-1">
        {sancoes.slice(0, mostrados).map((s, i) => (
          <Sancao key={s.sancao_id} sancao={s} numero={sancoes.length > 1 ? i + 1 : null} />
        ))}
      </ul>
      {restantes > 0 && (
        <BotaoMais aoClicar={() => mostrar(restantes)}>
          Mostrar mais {contar(restantes, 'sanção', 'sanções')}
        </BotaoMais>
      )}
    </section>
  )
}

function Explicacao({ caso, tipo }: { caso: Caso; tipo: AlertaTipo | undefined }) {
  return (
    <div className="flex flex-col gap-1.5">
      {tipo && (
        <p>
          <strong className="font-semibold">O que é:</strong> {tipo.explicacao}
        </p>
      )}
      {tipo && (
        <p>
          <strong className="font-semibold">Cuidado:</strong> {tipo.cautela}
        </p>
      )}
      {caso.fraca && (
        <p>
          <strong className="font-semibold">Correspondência fraca:</strong>{' '}
          {avisoDaCorrespondencia(caso.tipo)}
        </p>
      )}
      {tipo?.regra && (
        <p>
          <strong className="font-semibold">Regra:</strong> {tipo.regra}.
        </p>
      )}
    </div>
  )
}

function CopiarLink({ caso }: { caso: Caso }) {
  const [copia, setCopia] = useState<'nenhuma' | 'feita' | 'falhou'>('nenhuma')
  const endereco = new URL(rotaAlertas({ aba: caso.aba, caso: caso.caso_id }), window.location.origin)
  async function copiar() {
    try {
      await navigator.clipboard.writeText(endereco.href)
      setCopia('feita')
    } catch {
      setCopia('falhou')
    }
  }
  return (
    <>
      <BotaoMais aoClicar={() => void copiar()}>Copiar link deste caso</BotaoMais>
      <span role="status" className="self-center wrap-anywhere text-tinta-2">
        {copia === 'feita' && 'Link copiado.'}
        {copia === 'falhou' && `Copie o endereço: ${endereco.href}`}
      </span>
    </>
  )
}

function Caminhos({ caso, geradoEm }: { caso: Caso; geradoEm: string }) {
  const classe = 'inline-flex min-h-11 items-center'
  const empresas = [
    { raiz: caso.cnpj_raiz, nome: caso.empresa_nome },
    { raiz: caso.cnpj_raiz_2, nome: caso.empresa_nome_2 },
  ].filter((e): e is { raiz: string; nome: string | null } => e.raiz !== null)
  return (
    <div className="flex flex-wrap gap-x-6 lg:col-span-2">
      {caso.parlamentar_id && (
        <Link to={rotaParlamentar(caso.parlamentar_id)} className={classe}>
          Página de {nomeLegivel(caso.parlamentar_nome) || 'parlamentar'}
        </Link>
      )}
      {empresas.map((e) => (
        <Link key={e.raiz} to={rotaEmpresa(e.raiz)} className={classe}>
          Página de {nomeLegivel(e.nome) || e.raiz}
        </Link>
      ))}
      <CopiarLink caso={caso} />
      <p className="basis-full text-apoio text-tinta-2">Dados de {formatarInstante(geradoEm)}.</p>
    </div>
  )
}

interface PropsConteudo {
  caso: Caso
  detalhe: Detalhe
  dadosAte: string
}

interface Props {
  caso: Caso
  tipo: AlertaTipo | undefined
  geradoEm: string
}

/** o que aparece ao abrir um caso: linha do tempo, documentos, sanções, explicação e links */
export function DetalheCaso({ caso, tipo, geradoEm }: Props) {
  const estado = useDados(`caso:${caso.caso_id}`, () => carregarDetalheCaso(caso.caso_id))
  if (estado.estado === 'carregando') return <p role="status">Carregando o caso…</p>
  if (estado.estado === 'erro') {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3">
        <p>
          {estado.erro.motivo === 'nao_encontrado'
            ? 'Este caso não está mais nos dados.'
            : 'Não foi possível carregar este caso.'}
        </p>
        <button type="button" onClick={estado.tentarDeNovo} className="botao">
          Tentar de novo
        </button>
      </div>
    )
  }
  const detalhe = estado.dados
  const dadosAte = geradoEm.slice(0, 10)
  const linha = linhaDoTempo(detalhe, dadosAte)
  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-5 lg:grid-cols-2">
      {linha && <DesenhoDaLinha caso={caso} linha={linha} />}
      <Documentos caso={caso} detalhe={detalhe} dadosAte={dadosAte} />
      {detalhe.sancoes.length > 0 && <Sancoes sancoes={detalhe.sancoes} />}
      <div className={detalhe.sancoes.length > 0 ? 'lg:col-span-2' : ''}>
        <Explicacao caso={caso} tipo={tipo} />
      </div>
      <Caminhos caso={caso} geradoEm={geradoEm} />
    </div>
  )
}
