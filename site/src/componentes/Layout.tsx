import type { ReactNode } from 'react'
import { Outlet } from 'react-router'
import { useRolagem } from '../useRolagem'
import { FaixaDesatualizada } from './FaixaDesatualizada'
import { Rodape } from './Rodape'
import { Topo } from './Topo'

export function Layout() {
  useRolagem()

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-campo focus:bg-marca focus:px-4 focus:py-3 focus:text-papel"
      >
        Pular para o conteúdo
      </a>
      <Topo />
      <FaixaDesatualizada />
      <main id="conteudo" tabIndex={-1} className="flex-1 pb-18 outline-none">
        <Outlet />
      </main>
      <Rodape />
    </div>
  )
}

/** largura e respiro do conteúdo */
export function Moldura({ children }: { children: ReactNode }) {
  return <div className="largura pt-7 md:pt-10">{children}</div>
}

/** páginas de coluna única; início, parlamentar e empresa têm faixas na largura toda */
export function PaginaComum() {
  return (
    <Moldura>
      <Outlet />
    </Moldura>
  )
}
