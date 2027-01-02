import * as Plot from '@observablehq/plot'
import { useCallback, useEffect, useId, useRef, useState, type RefCallback } from 'react'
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
  /** barras deitadas, para muitas categorias com nomes longos */
  horizontal?: boolean
  /** rótulo da barra em branco; as outras ficam em cinza */
  destaque?: string
  formatar?: (valor: number) => string
  formatarEixo?: (valor: number) => string
}

const CINZA = '#b2b2b2'
const BRANCO = '#ffffff'
const EIXO = '#c2c2c2'

/** espaço mínimo de uma barra em pé, para o valor em cima dela caber */
const LARGURA_MINIMA_BARRA = 50
const MARGEM_EIXO = 88

/** largura do contêiner, acompanhando mudanças (o jsdom não mede: fica no padrão do Plot) */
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

interface PropsDeitadas {
  barras: Barra[]
  destaque: string | undefined
  formatar: (valor: number) => string
  formatarCurto: (valor: number) => string
  /** rótulos curtos (anos) ficam na linha da barra; nomes longos, em cima dela no celular */
  rotulosCurtos: boolean
}

/** barras em HTML: o rótulo quebra linha em vez de ser cortado, em qualquer largura */
function BarrasDeitadas({
  barras,
  destaque,
  formatar,
  formatarCurto,
  rotulosCurtos,
}: PropsDeitadas) {
  const minimo = Math.min(0, ...barras.map((b) => b.valor))
  const maximo = Math.max(0, ...barras.map((b) => b.valor))
  const faixa = maximo - minimo || 1
  const porcento = (valor: number) => `${Math.round((valor / faixa) * 10000) / 100}%`
  return (
    <ul className={`flex flex-col ${rotulosCurtos ? 'gap-1' : 'gap-4 sm:gap-2'}`}>
      {barras.map((b, i) => (
        <li
          key={`${i}-${b.rotulo}`}
          className={`grid items-center gap-x-4 gap-y-1 text-caption ${
            rotulosCurtos
              ? 'grid-cols-[2.5rem_1fr_6rem]'
              : 'grid-cols-[1fr_auto] sm:grid-cols-[minmax(0,22rem)_1fr_6rem]'
          }`}
        >
          <span className="wrap-anywhere">{b.rotulo}</span>
          <span
            className={`text-right whitespace-nowrap tabular-nums ${rotulosCurtos ? 'order-last' : 'sm:order-last'}`}
          >
            {Math.abs(b.valor) < 1000 ? formatar(b.valor) : formatarCurto(b.valor)}
          </span>
          <span
            className={`relative block h-3 ${rotulosCurtos ? '' : 'max-sm:col-span-2'} ${minimo < 0 ? '' : 'border-l border-ash'}`}
          >
            <span
              data-barra
              className="absolute inset-y-0"
              style={{
                left: porcento(Math.min(b.valor, 0) - minimo),
                width: porcento(Math.abs(b.valor)),
                backgroundColor: b.rotulo === destaque ? BRANCO : CINZA,
              }}
            />
          </span>
        </li>
      ))}
    </ul>
  )
}

export function GraficoBarras({
  titulo,
  rotuloColuna,
  barras,
  horizontal = false,
  destaque,
  formatar = formatarReais,
  formatarEixo = formatarReaisCurto,
}: Props) {
  const idTabela = useId()
  const [verTabela, setVerTabela] = useState(false)
  const alvo = useRef<HTMLDivElement>(null)
  const [largura, medir] = useLargura()
  const deitadas = horizontal || largura - MARGEM_EIXO < barras.length * LARGURA_MINIMA_BARRA

  useEffect(() => {
    const elemento = alvo.current
    if (!elemento || deitadas || barras.length === 0) return
    const temNegativo = barras.some((b) => b.valor < 0)
    const valores = (filtro: (b: Barra) => boolean, dy: number, ancora: 'bottom' | 'top') =>
      Plot.text(barras.filter(filtro), {
        x: 'rotulo',
        y: 'valor',
        text: (b: Barra) => formatarCurto(b.valor),
        dy,
        lineAnchor: ancora,
        fill: EIXO,
        fontSize: 11,
      })
    const grafico = Plot.plot({
      style: { background: 'transparent', color: EIXO, fontFamily: 'inherit', fontSize: '13px' },
      width: largura,
      marginLeft: MARGEM_EIXO,
      height: 240,
      x: { label: null, domain: barras.map((b) => b.rotulo) },
      y: {
        label: null,
        grid: true,
        // espaço para os valores escritos fora das barras
        insetTop: 18,
        insetBottom: temNegativo ? 18 : 0,
        tickFormat: (v: number) => formatarEixo(v),
      },
      marks: [
        Plot.barY(barras, {
          x: 'rotulo',
          y: 'valor',
          fill: (b: Barra) => (b.rotulo === destaque ? BRANCO : CINZA),
        }),
        valores((b) => b.valor >= 0, -4, 'bottom'),
        valores((b) => b.valor < 0, 4, 'top'),
        Plot.ruleY([0], { stroke: EIXO }),
      ],
    })
    grafico.setAttribute('aria-hidden', 'true')
    elemento.replaceChildren(grafico)
    return () => grafico.remove()
  }, [barras, deitadas, destaque, formatarEixo, largura])

  if (barras.length === 0) return <p className="text-ash">Sem dados.</p>

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="font-geist text-subheading font-medium">{titulo}</figcaption>
      <div
        ref={medir}
        role="img"
        aria-label={`${titulo}: gráfico de barras. Os mesmos números estão na tabela.`}
        className="w-full"
      >
        {deitadas ? (
          <BarrasDeitadas
            barras={barras}
            destaque={destaque}
            formatar={formatar}
            formatarCurto={formatarEixo}
            rotulosCurtos={!horizontal}
          />
        ) : (
          <div ref={alvo} />
        )}
      </div>
      <div>
        <button
          type="button"
          aria-expanded={verTabela}
          aria-controls={idTabela}
          onClick={() => setVerTabela((v) => !v)}
          className="rounded-full border border-hairline/40 px-3.5 py-1.5 text-caption"
        >
          {verTabela ? 'Esconder tabela' : 'Ver tabela'}
          <span className="sr-only">: {titulo}</span>
        </button>
      </div>
      <table id={idTabela} hidden={!verTabela} className="w-full text-left">
        <caption className="sr-only">{titulo}</caption>
        <thead>
          <tr>
            <th scope="col">{rotuloColuna}</th>
            <th scope="col" className="text-right">
              Valor
            </th>
          </tr>
        </thead>
        <tbody>
          {barras.map((b, i) => (
            <tr key={`${i}-${b.rotulo}`}>
              <th scope="row" className="font-normal">
                {b.rotulo}
              </th>
              <td className="text-right tabular-nums">{formatar(b.valor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
