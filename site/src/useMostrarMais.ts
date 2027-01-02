import { useEffect, useRef, useState, type RefObject } from 'react'

interface MostrarMais<T extends HTMLElement> {
  mostrados: number
  /** acrescenta itens e leva o foco ao primeiro novo */
  mostrar: (quantos: number) => void
  lista: RefObject<T | null>
}

/**
 * lista que cresce por botão; o foco vai para o primeiro item novo (o link ou botão dele, ou o
 * próprio item, que precisa de `tabIndex={-1}`)
 */
export function useMostrarMais<T extends HTMLElement>(
  inicial: number,
  aoMudar?: (mostrados: number) => void,
): MostrarMais<T> {
  const [mostrados, setMostrados] = useState(inicial)
  const lista = useRef<T>(null)
  const primeiroNovo = useRef<number | null>(null)

  useEffect(() => {
    if (primeiroNovo.current === null) return
    const item = lista.current?.children[primeiroNovo.current] as HTMLElement | undefined
    primeiroNovo.current = null
    const alvo = item?.querySelector<HTMLElement>('a, button') ?? item
    alvo?.focus()
  }, [mostrados])

  function mostrar(quantos: number) {
    primeiroNovo.current = lista.current?.children.length ?? null
    setMostrados(mostrados + quantos)
    aoMudar?.(mostrados + quantos)
  }
  return { mostrados, mostrar, lista }
}
