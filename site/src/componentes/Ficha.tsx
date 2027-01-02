import type { ReactNode } from 'react'

/** faixa branca do alto das páginas de parlamentar e de empresa */
export function Ficha({ imagem, titulo, children }: { imagem?: ReactNode; titulo: string; children: ReactNode }) {
  return (
    <header className="border-b border-linha bg-papel">
      <div className="largura flex items-center gap-4 pt-5 pb-4 md:gap-6 md:pt-8 md:pb-6">
        {imagem}
        <div className="min-w-0">
          <h1 className="titulo-pagina wrap-anywhere">{titulo}</h1>
          {children}
        </div>
      </div>
    </header>
  )
}
