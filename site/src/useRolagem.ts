import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { useLocation, useNavigationType } from 'react-router'

/** por quanto tempo esperar o conteúdo carregar para voltar à posição guardada */
const PRAZO_MS = 5000
const GESTOS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const

/** posição de cada entrada do histórico; só em memória (o navegador guarda só o tema, ver tema.ts) */
const posicoes = new Map<string, number>()

/** rola até `y` assim que a página tiver altura; desiste se a pessoa mexer na tela */
function voltarPara(y: number, restaurando: RefObject<boolean>): () => void {
  const prazo = performance.now() + PRAZO_MS
  let quadro = 0
  const parar = () => {
    cancelAnimationFrame(quadro)
    for (const gesto of GESTOS) window.removeEventListener(gesto, parar)
    restaurando.current = false
  }
  const tentar = () => {
    const cabe = document.documentElement.scrollHeight - window.innerHeight >= y
    if (!cabe && performance.now() < prazo) {
      quadro = requestAnimationFrame(tentar)
      return
    }
    window.scrollTo(0, y)
    parar()
  }
  restaurando.current = true
  for (const gesto of GESTOS) window.addEventListener(gesto, parar, { passive: true })
  quadro = requestAnimationFrame(tentar)
  return parar
}

/**
 * Página nova começa no topo; "voltar" e "avançar" recuperam a posição. O navegador não consegue
 * sozinho porque o conteúdo chega depois da navegação. Mudança só na consulta (`?pagina=`, `?q=`)
 * não rola aqui: quem muda decide.
 */
export function useRolagem(): void {
  const { key, pathname, search } = useLocation()
  const tipo = useNavigationType()
  const endereco = pathname + search
  const entrada = `${key} ${endereco}`
  const anterior = useRef<{ pathname: string; endereco: string } | null>(null)
  const restaurando = useRef(false)

  useEffect(() => {
    window.history.scrollRestoration = 'manual'
    return () => void (window.history.scrollRestoration = 'auto')
  }, [])

  useLayoutEffect(() => {
    // substituir a entrada troca a chave, mas a pessoa continua no mesmo lugar
    if (tipo === 'REPLACE') posicoes.set(entrada, window.scrollY)
    const guardar = () => {
      if (!restaurando.current) posicoes.set(entrada, window.scrollY)
    }
    window.addEventListener('scroll', guardar, { passive: true })
    return () => window.removeEventListener('scroll', guardar)
  }, [entrada, tipo])

  useLayoutEffect(() => {
    const antes = anterior.current
    anterior.current = { pathname, endereco }
    // primeira tela, ou só a âncora mudou ("Pular para o conteúdo")
    if (!antes || antes.endereco === endereco) return
    if (tipo === 'POP') return voltarPara(posicoes.get(entrada) ?? 0, restaurando)
    if (antes.pathname !== pathname) window.scrollTo(0, 0)
  }, [entrada, endereco, pathname, tipo])
}
