import { useCallback, useId, useState, type RefCallback } from 'react'
import { formatarCurto, formatarReais, formatarReaisCurto } from '../formato'

export interface Barra {
  rotulo: string
  valor: number
}

interface Props {
  titulo: string
  /** cabeçalho da primeira coluna da tabela ("Ano", "Categoria") */
  rotuloColuna: string
  barras: Barra[]
  /** barras deitadas, para muitas categorias com nomes longos; sem isso, uma barra em pé por ano */
  horizontal?: boolean
  /** ano em curso: a barra dele sai em claro, com contorno, e o texto avisa que é parcial */
  parcial?: string
}

/** passo mínimo entre barras para escrever o valor em cima de cada uma e o ano com 4 dígitos */
const PASSO_COM_VALOR = 56
const PASSO_COM_ANO = 40
const LARGURA_MAXIMA_BARRA = 56
const ALTURA = 180
/** espaço do valor escrito e do ano */
const LINHA = 22

/** largura do contêiner, acompanhando mudanças (o jsdom não mede: fica em 640) */
function useLargura(): [number, RefCallback<HTMLElement>] {
  const [largura, setLargura] = useState(640)
  const medir = useCallback((elemento: HTMLElement | null) => {
    if (!elemento) return
    const guardar = (medida: number) => {
      if (medida > 0) setLargura(Math.floor(medida))
    }
    // já na montagem, para o gráfico não trocar de forma depois de aparecer
    guardar(elemento.getBoundingClientRect().width)
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(([entrada]) => guardar(entrada?.contentRect.width ?? 0))
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])
  return [largura, medir]
}

interface PropsEmPe {
  barras: Barra[]
  largura: number
  parcial: string | undefined
}

function BarrasEmPe({ barras, largura, parcial }: PropsEmPe) {
  const valores = barras.map((b) => b.valor)
  const maximo = Math.max(0, ...valores)
  const minimo = Math.min(0, ...valores)
  const faixa = maximo - minimo || 1
  const passo = largura / barras.length
  const larguraBarra = Math.min(passo * 0.72, LARGURA_MAXIMA_BARRA)
  const zero = LINHA + (maximo / faixa) * ALTURA
  const base = LINHA + ALTURA + (minimo < 0 ? LINHA : 0)
  const modulos = valores.map(Math.abs)
  const maior = modulos.indexOf(Math.max(...modulos))
  return (
    <svg
      width={largura}
      height={base + LINHA}
      aria-hidden="true"
      className="block fill-tinta-2 text-apoio tabular-nums"
    >
      {barras.map((b, i) => {
        const altura = (Math.abs(b.valor) / faixa) * ALTURA
        const meio = passo * (i + 0.5)
        const emCurso = b.rotulo === parcial
        return (
          <g key={`${i}-${b.rotulo}`} textAnchor="middle">
            <rect
              x={meio - larguraBarra / 2}
              y={b.valor >= 0 ? zero - altura : zero}
              width={larguraBarra}
              height={altura}
              className={emCurso ? 'fill-marca-clara stroke-marca' : 'fill-marca'}
            />
            <text x={meio} y={base + LINHA - 4}>
              {passo >= PASSO_COM_ANO ? b.rotulo : `’${b.rotulo.slice(-2)}`}
            </text>
          </g>
        )
      })}
      {barras.map((b, i) => {
        // sem espaço para todos, só o maior: dá a escala do gráfico
        if (passo < PASSO_COM_VALOR && i !== maior) return null
        const altura = (Math.abs(b.valor) / faixa) * ALTURA
        const texto = formatarCurto(b.valor)
        // meia largura do texto (~8,4 px por letra): o valor da ponta não sai do gráfico
        const folga = texto.length * 4.2
        const meio = Math.min(Math.max(passo * (i + 0.5), folga), largura - folga)
        return (
          <text
            key={`${i}-${b.rotulo}`}
            x={meio}
            y={b.valor >= 0 ? zero - altura - 6 : zero + altura + 16}
            textAnchor="middle"
          >
            {texto}
          </text>
        )
      })}
      <line x1={0} x2={largura} y1={zero} y2={zero} className="stroke-borda" />
    </svg>
  )
}

/** barras em HTML: o rótulo quebra linha em vez de ser cortado, em qualquer largura */
function BarrasDeitadas({ barras }: { barras: Barra[] }) {
  const minimo = Math.min(0, ...barras.map((b) => b.valor))
  const maximo = Math.max(0, ...barras.map((b) => b.valor))
  const faixa = maximo - minimo || 1
  const porcento = (valor: number) => `${Math.round((valor / faixa) * 10000) / 100}%`
  return (
    <ul className="flex flex-col gap-4">
      {barras.map((b, i) => (
        <li key={`${i}-${b.rotulo}`} className="grid grid-cols-[1fr_auto] items-baseline gap-x-5 gap-y-1.5">
          <span className="wrap-anywhere">{b.rotulo}</span>
          <span className="whitespace-nowrap tabular-nums">
            {Math.abs(b.valor) < 1000 ? formatarReais(b.valor) : formatarReaisCurto(b.valor)}
          </span>
          <span className="relative col-span-2 block h-1.5 bg-marca-clara">
            <span
              data-barra
              className="absolute inset-y-0 bg-marca"
              style={{
                left: porcento(Math.min(b.valor, 0) - minimo),
                width: porcento(Math.abs(b.valor)),
              }}
            />
          </span>
        </li>
      ))}
    </ul>
  )
}

export function GraficoBarras({ titulo, rotuloColuna, barras, horizontal = false, parcial }: Props) {
  const idTabela = useId()
  const [verTabela, setVerTabela] = useState(false)
  const [largura, medir] = useLargura()

  if (barras.length === 0) return <p className="text-tinta-2">Sem dados.</p>

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="text-subtitulo font-semibold">{titulo}</figcaption>
      <div
        ref={medir}
        role="img"
        aria-label={`${titulo}: gráfico de barras. Os mesmos números estão na tabela.`}
        className="w-full"
      >
        {horizontal ? (
          <BarrasDeitadas barras={barras} />
        ) : (
          <BarrasEmPe barras={barras} largura={largura} parcial={parcial} />
        )}
      </div>
      {barras.some((b) => b.rotulo === parcial) && (
        <p className="text-apoio text-tinta-2">{parcial} ainda não acabou: o valor é parcial.</p>
      )}
      <div>
        <button
          type="button"
          aria-expanded={verTabela}
          aria-controls={idTabela}
          onClick={() => setVerTabela((v) => !v)}
          className="min-h-11 text-marca underline underline-offset-3"
        >
          {verTabela ? 'Esconder tabela' : 'Ver tabela'}
          <span className="sr-only">: {titulo}</span>
        </button>
      </div>
      <table id={idTabela} hidden={!verTabela} className="w-full text-left">
        <caption className="sr-only">{titulo}</caption>
        <thead>
          <tr className="border-b border-borda text-apoio text-tinta-2">
            <th scope="col" className="py-2 font-normal">
              {rotuloColuna}
            </th>
            <th scope="col" className="py-2 text-right font-normal">
              Valor
            </th>
          </tr>
        </thead>
        <tbody>
          {barras.map((b, i) => (
            <tr key={`${i}-${b.rotulo}`} className="border-b border-linha">
              <th scope="row" className="py-2 font-normal">
                {b.rotulo}
              </th>
              <td className="py-2 text-right tabular-nums">{formatarReais(b.valor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
