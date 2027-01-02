import { Link, useLocation } from 'react-router'
import { BotaoTema } from './BotaoTema'
import { BuscaDoTopo } from './CaixaBusca'
import { Navegacao } from './Navegacao'

function Lupa() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 fill-none stroke-tinta-2 stroke-2">
      <circle cx="8.5" cy="8.5" r="5.5" />
      <path d="M12.8 12.8 18 18" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Barra do topo: rola com a página. A busca some no início, que tem a grande; abaixo de `lg` ela não
 * cabe, e a lupa leva à do início.
 */
export function Topo() {
  const { pathname } = useLocation()
  const noInicio = pathname === '/'
  return (
    <header className="relative z-30 border-b border-linha bg-papel print:hidden">
      <div className="largura flex h-14 items-center gap-2 md:h-16 md:gap-6">
        <Link
          to="/"
          className="flex min-h-11 items-center font-serif text-[22px] font-semibold text-tinta no-underline"
        >
          Eleitorado
        </Link>
        <Navegacao />
        <div className="ml-auto flex items-center gap-1 lg:gap-3">
          {!noInicio && (
            <>
              <BuscaDoTopo key={pathname} />
              <Link
                to="/"
                state={{ focarBusca: true }}
                aria-label="Buscar"
                className="flex size-11 items-center justify-center rounded-campo lg:hidden"
              >
                <Lupa />
              </Link>
            </>
          )}
          <BotaoTema />
        </div>
      </div>
    </header>
  )
}
