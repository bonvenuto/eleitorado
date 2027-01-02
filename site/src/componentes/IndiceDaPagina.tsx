import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useAncora } from '../useRolagem'

export interface ItemDoIndice {
  /** id da seção; nulo quando ela não existe na página */
  id: string | null
  rotulo: string
  valor: string
}

/** quanto do topo o índice ocupa, com folga */
const ALTURA = 130

/** seção que passa pelo topo da tela; nula antes da primeira */
function useSecaoVisivel(ids: string[]): string | null {
  const [visivel, setVisivel] = useState<string | null>(null)
  const chave = ids.join(' ')
  useEffect(() => {
    const medir = () => {
      const passou = chave
        .split(' ')
        .filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < ALTURA)
      setVisivel(passou.at(-1) ?? null)
    }
    window.addEventListener('scroll', medir, { passive: true })
    return () => window.removeEventListener('scroll', medir)
  }, [chave])
  return visivel
}

/** os números da página, presos ao topo; cada um leva à sua seção */
export function IndiceDaPagina({ itens }: { itens: ItemDoIndice[] }) {
  const { search } = useLocation()
  const ids = itens.flatMap((i) => i.id ?? [])
  const visivel = useSecaoVisivel(ids)
  useAncora(...ids)
  return (
    <nav
      aria-label="Nesta página"
      className="sticky top-0 z-20 border-b border-linha bg-papel print:static"
    >
      <ul className="largura flex">
        {itens.map(({ id, rotulo, valor }) => {
          const conteudo = (
            <>
              <span className="block text-[13px] leading-snug text-tinta-2 md:text-apoio">{rotulo}</span>{' '}
              <span className="block font-serif text-[18px] leading-tight font-semibold tabular-nums md:text-[24px]">
                {valor}
              </span>
            </>
          )
          const classe = 'block h-full border-b-3 py-2 pr-2 md:py-3 md:pr-6'
          return (
            <li
              key={rotulo}
              className="min-w-0 flex-1 [&+&]:border-l [&+&]:border-linha [&+&]:pl-3 md:[&+&]:pl-6"
            >
              {id ? (
                <Link
                  to={{ search, hash: id }}
                  replace
                  aria-current={visivel === id ? 'location' : undefined}
                  className={`${classe} text-tinta no-underline ${visivel === id ? 'border-marca' : 'border-transparent hover:border-borda'}`}
                >
                  {conteudo}
                </Link>
              ) : (
                <div className={`${classe} border-transparent`}>{conteudo}</div>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
