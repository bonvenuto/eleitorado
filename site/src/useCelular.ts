import { useSyncExternalStore } from 'react'

/** o mesmo ponto em que o layout vira o de celular (`md` do Tailwind) */
const CONSULTA = '(width < 48rem)'
const consultar = () => (typeof window.matchMedia === 'function' ? window.matchMedia(CONSULTA) : null)

/** só para o que o CSS não resolve, como quantos itens uma lista mostra */
export function useCelular(): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const consulta = consultar()
      consulta?.addEventListener('change', avisar)
      return () => consulta?.removeEventListener('change', avisar)
    },
    () => consultar()?.matches ?? false,
  )
}
