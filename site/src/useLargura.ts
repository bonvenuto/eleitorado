import { useCallback, useState, type RefCallback } from 'react'

/** largura do contêiner, acompanhando mudanças (o jsdom não mede: fica em 640) */
export function useLargura(): [number, RefCallback<HTMLElement>] {
  const [largura, setLargura] = useState(640)
  const medir = useCallback((elemento: HTMLElement | null) => {
    if (!elemento) return
    const guardar = (medida: number) => {
      if (medida > 0) setLargura(Math.floor(medida))
    }
    // já na montagem, para o gráfico não trocar de forma depois de aparecer
    guardar(elemento.getBoundingClientRect().width)
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(([entrada]) => guardar(entrada?.contentRect.width ?? 0))
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])
  return [largura, medir]
}
