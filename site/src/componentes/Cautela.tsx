import type { ReactNode } from 'react'

/** faixa que acompanha toda lista de casos (DESIGN.md: o único lugar com fundo âmbar) */
export function Cautela({ children }: { children?: ReactNode }) {
  return (
    <p className="flex items-baseline gap-2.5 rounded-campo bg-alerta-fundo px-3.5 py-2.5 text-apoio leading-snug md:text-[15px]">
      <span aria-hidden="true" className="size-2.25 shrink-0 rounded-full bg-alerta" />
      <span>
        <span className="max-md:hidden">Cada caso é um indício a verificar, não uma acusação. </span>
        <span className="md:hidden">Indício a verificar, não acusação. </span>
        {children}
      </span>
    </p>
  )
}
