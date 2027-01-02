import { useId, useState } from 'react'
import { formatarReais } from '../formato'
import type { ValorDoAno } from '../tipos'
import { useCelular } from '../useCelular'
import { useLargura } from '../useLargura'
import { BarrasPorAno } from './BarrasPorAno'
import { Tabela } from './Secao'

export interface Serie {
  titulo: string
  anos: ValorDoAno[]
  /** ano que ainda não fechou nos dados */
  parcial: number
}

/** do primeiro ao último ano com valor em alguma série, sem buraco */
export function anosEmComum(series: Serie[]): number[] {
  const comValor = series.flatMap((s) => s.anos.filter((a) => a.valor !== 0).map((a) => a.ano))
  if (comValor.length === 0) return []
  const primeiro = Math.min(...comValor)
  return Array.from({ length: Math.max(...comValor) - primeiro + 1 }, (_, i) => primeiro + i)
}

const lista = new Intl.ListFormat('pt-BR', { type: 'conjunction' })

/** gráficos empilhados: os mesmos anos no eixo, cada um com a sua escala */
export function AnoAAno({ series }: { series: Serie[] }) {
  const idTabela = useId()
  const [verTabela, setVerTabela] = useState(false)
  const [largura, medir] = useLargura()
  const altura = useCelular() ? 70 : 84
  const anos = anosEmComum(series)
  const completas = series
    .map((s) => {
      const valores = new Map(s.anos.map((a) => [a.ano, a.valor]))
      return { ...s, anos: anos.map((ano) => ({ ano, valor: valores.get(ano) ?? 0 })) }
    })
    .filter((s) => s.anos.some((a) => a.valor !== 0))
  if (completas.length === 0) return null

  const parciais = [...new Set(completas.map((s) => s.parcial))].filter((a) => anos.includes(a)).sort()
  const titulos = lista.format(completas.map((s) => s.titulo.toLowerCase()))
  return (
    <div className="quadro">
      <div
        ref={medir}
        role="img"
        aria-label={`Gráfico por ano: ${titulos}. Os mesmos números estão na tabela.`}
      >
        {completas.map((s, i) => (
          <div key={s.titulo} className={i > 0 ? 'mt-3' : ''}>
            <p className="text-subtitulo font-semibold">{s.titulo}</p>
            <BarrasPorAno
              anos={s.anos}
              largura={largura}
              altura={altura}
              parcial={s.parcial}
              comValores
              eixo={i === completas.length - 1 ? 'todos' : 'nenhum'}
            />
          </div>
        ))}
      </div>
      <p className="mt-2 text-apoio text-tinta-2">
        {parciais.length > 0 &&
          `${lista.format(parciais.map(String))} em claro: o ano ainda não fechou nos dados. `}
        {completas.length > 1 && 'Cada gráfico tem a própria escala. '}
      </p>
      <button
        type="button"
        aria-expanded={verTabela}
        aria-controls={idTabela}
        onClick={() => setVerTabela((v) => !v)}
        className="min-h-11 text-apoio text-marca underline underline-offset-3"
      >
        {verTabela ? 'Esconder tabela' : 'Ver como tabela'}
      </button>
      <div id={idTabela} hidden={!verTabela}>
        <Tabela
          titulo="Ano a ano"
          colunas={['Ano', ...completas.map((s) => s.titulo)]}
          direita={completas.map((_, i) => i + 1)}
          linhas={anos.map((ano, i) => ({
            chave: String(ano),
            celulas: [ano, ...completas.map((s) => formatarReais(s.anos[i]?.valor))],
          }))}
        />
      </div>
    </div>
  )
}
