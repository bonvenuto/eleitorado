import { useEffect, useState, type ComponentProps } from 'react'
import { contar, formatarInteiro } from '../formato'
import type { Caso } from '../tipos'
import { useMostrarMais } from '../useMostrarMais'
import { ListaCasos } from './ListaCasos'

export const CASOS_POR_VEZ = 40

interface Props extends Omit<ComponentProps<typeof ListaCasos>, 'lista' | 'aberto'> {
  /** pode não estar em `casos` (escondido pelos filtros do endereço) */
  aberto: Caso | null
  mostradosNoInicio?: number
  aoMudar?: (mostrados: number) => void
}

/** 40 casos por vez; o aberto que não está entre eles vai para o topo */
export function CasosPaginados({
  casos,
  aberto,
  mostradosNoInicio = CASOS_POR_VEZ,
  aoMudar,
  ...resto
}: Props) {
  const { mostrados, mostrar, lista } = useMostrarMais<HTMLUListElement>(mostradosNoInicio, aoMudar)
  const visiveis = casos.slice(0, mostrados)
  // fica no topo mesmo depois de fechado, para a linha não sumir debaixo do foco
  const [destacado, setDestacado] = useState<Caso | null>(null)
  if (aberto && aberto !== destacado && !visiveis.includes(aberto)) setDestacado(aberto)
  const linhas =
    destacado && !visiveis.includes(destacado) ? [destacado, ...visiveis] : visiveis
  const restantes = casos.length - visiveis.length

  useEffect(() => {
    // link para um caso do meio da lista: leva a tela até ele
    const botao = lista.current?.querySelector('[aria-expanded="true"]')
    if (botao && botao.getBoundingClientRect().top > window.innerHeight * 0.7) {
      botao.closest('li')?.scrollIntoView()
    }
    // só ao abrir a página
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <ListaCasos {...resto} casos={linhas} aberto={aberto?.caso_id ?? null} lista={lista} />
      {restantes > 0 && (
        <p className="border-t border-linha px-4 py-4 text-center">
          <button type="button" onClick={() => mostrar(CASOS_POR_VEZ)} className="botao">
            Mostrar mais {contar(Math.min(CASOS_POR_VEZ, restantes), 'caso', 'casos')}
          </button>
          <span className="mt-2 block text-apoio text-tinta-2">
            Mostrando {formatarInteiro(visiveis.length)} de {formatarInteiro(casos.length)}
          </span>
        </p>
      )}
    </>
  )
}
