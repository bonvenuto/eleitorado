import { useId, type ReactNode, type Ref } from 'react'

interface PropsSecao {
  titulo: string
  children: ReactNode
  /** para levar o foco e a tela ao título */
  refTitulo?: Ref<HTMLHeadingElement>
}

/** seção de página: vira região com o nome do título (h2) */
export function Secao({ titulo, children, refTitulo }: PropsSecao) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="mt-16 flex flex-col gap-6">
      <h2
        id={id}
        ref={refTitulo}
        tabIndex={refTitulo ? -1 : undefined}
        className="scroll-mt-6 font-geist text-heading-sm font-semibold sm:scroll-mt-24"
      >
        {titulo}
      </h2>
      {children}
    </section>
  )
}

/** subtítulo dentro de uma seção */
export function Subtitulo({ children }: { children: ReactNode }) {
  return <h3 className="font-geist text-subheading font-medium">{children}</h3>
}

interface PropsTabela {
  titulo: string
  colunas: string[]
  /** colunas alinhadas à direita (números), pelo índice */
  direita?: number[]
  linhas: { chave: string; celulas: ReactNode[] }[]
}

/**
 * Tabela com legenda (para leitores de tela) e cabeçalhos com escopo. No celular cada linha vira um
 * bloco, sem rolagem lateral: primeira e última colunas em cima, as do meio embaixo com o nome da
 * coluna (o `before` quebra a linha). Os papéis ARIA ficam explícitos porque `display: flex` tira a semântica de tabela em
 * alguns navegadores.
 */
export function Tabela({ titulo, colunas, direita = [], linhas }: PropsTabela) {
  const ultima = colunas.length - 1
  const alinhar = (i: number) => (direita.includes(i) ? 'text-right tabular-nums' : 'text-left')
  const posicao = (i: number) => {
    if (i === 0) return 'max-sm:flex-1'
    if (i === ultima) return 'max-sm:order-1 max-sm:text-right'
    return 'max-sm:order-3 max-sm:text-caption max-sm:text-ash'
  }
  return (
    <table role="table" className="w-full border-collapse max-sm:block">
      <caption className="sr-only">{titulo}</caption>
      <thead role="rowgroup" className="max-sm:sr-only">
        <tr role="row" className="border-b border-hairline/20 text-caption text-ash">
          {colunas.map((c, i) => (
            <th
              key={c}
              role="columnheader"
              scope="col"
              className={`py-2 font-normal ${i < ultima ? 'pr-4' : ''} ${alinhar(i)}`}
            >
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="max-sm:block">
        {linhas.map((linha) => (
          <tr
            key={linha.chave}
            role="row"
            className="border-b border-hairline/10 max-sm:flex max-sm:flex-wrap max-sm:justify-between max-sm:gap-x-4 max-sm:py-3 max-sm:before:order-2 max-sm:before:h-1 max-sm:before:basis-full"
          >
            {linha.celulas.map((celula, i) => (
              <td
                key={i}
                role="cell"
                className={`align-top sm:py-2 ${i < ultima ? 'sm:pr-4' : ''} ${i > 0 ? 'whitespace-nowrap' : 'min-w-0 wrap-anywhere'} ${alinhar(i)} ${posicao(i)}`}
              >
                {i > 0 && i < ultima && (
                  <span aria-hidden="true" className="sm:hidden">
                    {colunas[i]}:{' '}
                  </span>
                )}
                {celula}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** número em destaque com rótulo */
export function Numero({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-cartao bg-graphite p-7">
      <dt className="text-caption text-ash">{rotulo}</dt>
      <dd className="font-geist text-heading-sm font-medium">{valor}</dd>
    </div>
  )
}
