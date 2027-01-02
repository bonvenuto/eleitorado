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

function irParaSecao(id: string): void {
  const secao = document.getElementById(id)
  secao?.scrollIntoView()
  secao?.focus({ preventScroll: true })
}

/** para seções que só aparecem depois dos dados: leva a tela à do endereço (`#id`), se for uma delas */
export function useAncora(...ids: string[]): void {
  const { hash } = useLocation()
  useEffect(() => {
    if (ids.includes(hash.slice(1))) irParaSecao(hash.slice(1))
    // só quando as seções aparecem; depois disso, useRolagem cuida
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

/**
 * Página nova começa no topo; "voltar" e "avançar" recuperam a posição. O navegador não consegue
 * sozinho porque o conteúdo chega depois da navegação. Mudança só na consulta (`?pagina=`, `?q=`)
 * não rola aqui: quem muda decide.
 */
export function useRolagem(): void {
  const { key, pathname, search, hash } = useLocation()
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
    if (!antes) return
    if (antes.endereco === endereco) {
      // a mesma página: um link para uma seção dela, ou a volta dele
      if (tipo === 'POP') {
        const y = posicoes.get(entrada)
        return y === undefined ? undefined : voltarPara(y, restaurando)
      }
      if (hash) irParaSecao(hash.slice(1))
      return
    }
    if (tipo === 'POP') return voltarPara(posicoes.get(entrada) ?? 0, restaurando)
    if (antes.pathname !== pathname) window.scrollTo(0, 0)
  }, [entrada, endereco, hash, pathname, tipo])
}
