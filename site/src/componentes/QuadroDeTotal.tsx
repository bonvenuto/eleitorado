import type { ReactNode } from 'react'
import { formatarReais, formatarReaisCurto } from '../formato'
import type { ValorDoAno } from '../tipos'
import { useLargura } from '../useLargura'
import { useCelular } from '../useCelular'
import { BarrasPorAno } from './BarrasPorAno'

interface Props {
  titulo: string
  total: number
  /** sem série (dados antigos), só o total */
  anos?: ValorDoAno[]
  parcial?: number
  children?: ReactNode
}

function Barras({ titulo, anos, parcial }: { titulo: string; anos: ValorDoAno[]; parcial?: number }) {
  const [largura, medir] = useLargura()
  return (
    <div ref={medir} className="max-md:col-start-2 max-md:row-span-3 max-md:row-start-1 max-md:self-end md:mt-3">
      <BarrasPorAno
        anos={anos}
        largura={largura}
        altura={useCelular() ? 46 : 62}
        parcial={parcial}
        eixo="pontas"
      />
      {/* o invólucro é que some: uma tabela ignora a largura de 1 px do sr-only e alarga a página */}
      <div className="sr-only">
        <table>
          <caption>{titulo} por ano</caption>
          <tbody>
            {anos.map((a) => (
              <tr key={a.ano}>
                <th scope="row">{a.ano}</th>
                <td>{formatarReais(a.valor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** um dos três quadros do início: o total e, quando os anos se comparam, as barras que o somam */
export function QuadroDeTotal({ titulo, total, anos, parcial, children }: Props) {
  const ultimo = anos?.at(-1)?.ano
  return (
    <section
      aria-label={titulo}
      className={`p-4 md:px-6 md:pt-5 md:pb-4 ${anos ? 'max-md:grid max-md:grid-cols-[minmax(0,1fr)_138px] max-md:gap-x-4' : ''}`}
    >
      <h2>{titulo}</h2>
      <p className="font-serif text-[25px] leading-tight font-semibold tabular-nums md:text-[32px]">
        {formatarReaisCurto(total)}
      </p>
      {anos && (
        <>
          <p className="text-apoio text-tinta-2">
            de {anos[0]?.ano} a {ultimo}
            {ultimo === parcial && ' (parcial)'}
          </p>
          <Barras titulo={titulo} anos={anos} parcial={parcial} />
        </>
      )}
      {children}
    </section>
  )
}
