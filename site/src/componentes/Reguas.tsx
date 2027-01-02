import { Link } from 'react-router'
import { contar, formatarReaisResumido } from '../formato'
import { useMostrarMais } from '../useMostrarMais'

export interface ItemDaRegua {
  nome: string
  /** texto menor depois do nome: documento, quantidade */
  detalhe?: string
  valor: number
  /** o que escrever no lugar do valor em reais */
  escrito?: string
  /** rota do nome */
  para?: string
}

interface Props {
  /** nome da lista, para leitores de tela */
  rotulo: string
  itens: ItemDaRegua[]
  limite?: number
  /** a partir de 768px, metade dos itens em cada coluna */
  duasColunas?: boolean
}

/** nome à esquerda, valor à direita e a barra embaixo: a mesma forma em toda lista com valor */
export function Reguas({ rotulo, itens, limite = 10, duasColunas = false }: Props) {
  const { mostrados, mostrar, lista } = useMostrarMais<HTMLUListElement>(limite)
  const visiveis = itens.slice(0, mostrados)
  const restantes = itens.length - visiveis.length
  const maximo = Math.max(0, ...itens.map((i) => i.valor)) || 1
  return (
    <div>
      <ul
        ref={lista}
        aria-label={rotulo}
        style={{ '--linhas': `repeat(${Math.ceil(visiveis.length / 2)}, auto)` } as object}
        className={`grid grid-cols-1 gap-y-4.5 ${duasColunas ? 'md:grid-flow-col md:grid-cols-2 md:grid-rows-(--linhas) md:gap-x-14' : ''}`}
      >
        {visiveis.map((item, i) => (
          <li key={i} tabIndex={-1} className="self-end">
            <div className="flex items-baseline justify-between gap-5">
              <span className="line-clamp-2 min-w-0 leading-snug wrap-anywhere" title={item.nome}>
                {item.para ? (
                  <Link to={item.para} className="text-tinta decoration-borda max-md:py-3 hover:text-marca">
                    {item.nome}
                  </Link>
                ) : (
                  item.nome
                )}
                {item.detalhe && (
                  <span className="text-apoio text-tinta-2"> {item.detalhe}</span>
                )}
              </span>{' '}
              <span className="whitespace-nowrap tabular-nums">
                {item.escrito ?? formatarReaisResumido(item.valor)}
              </span>
            </div>
            <span aria-hidden="true" className="mt-1.5 block h-1.5 rounded-[1px] bg-marca-clara">
              {/* estorno maior que o gasto: o valor aparece com sinal e a régua fica vazia */}
              <span
                data-barra
                className="block h-full min-w-0 rounded-[1px] bg-marca"
                style={{ width: `${Math.max(0, item.valor / maximo) * 100}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
      {restantes > 0 && (
        <button
          type="button"
          onClick={() => mostrar(restantes)}
          className="mt-3 min-h-11 text-marca underline underline-offset-3"
        >
          Mostrar mais {contar(restantes, 'item', 'itens')}
          <span className="sr-only">: {rotulo}</span>
        </button>
      )}
    </div>
  )
}
