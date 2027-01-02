import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router'

/** pausa na digitação antes de gravar a consulta no endereço */
const PAUSA_MS = 300

/**
 * O texto de uma busca, guardado em `?q=` para o "voltar" e os links a recuperarem. A digitação troca
 * a entrada do histórico em vez de criar outra; `gravar` antecipa a gravação antes de sair.
 * `descartar`: parâmetro que deixa de valer quando a busca muda.
 */
export function useConsultaNoEndereco(descartar?: string) {
  const navegar = useNavigate()
  const navegacao = useNavigationType()
  const { state } = useLocation() as { state: { daBusca?: boolean } | null }
  const [parametros] = useSearchParams()
  const q = parametros.get('q') ?? ''
  const [texto, setTexto] = useState(q)
  const [qAnterior, setQAnterior] = useState(q)
  if (q !== qAnterior) {
    setQAnterior(q)
    // a mudança veio de fora (voltar, link), não da própria digitação
    if (navegacao === 'POP' || !state?.daBusca) setTexto(q)
  }

  function gravar() {
    const consulta = texto.trim()
    if (consulta === q) return
    const novos = new URLSearchParams(parametros)
    if (consulta) novos.set('q', consulta)
    else novos.delete('q')
    if (descartar) novos.delete(descartar)
    void navegar({ search: novos.toString() }, { replace: true, state: { daBusca: true } })
  }

  // a gravação agendada usa o endereço do momento em que acontece: um filtro pode ter mudado antes
  const gravarAtual = useRef(gravar)
  useEffect(() => {
    gravarAtual.current = gravar
  })
  useEffect(() => {
    const espera = setTimeout(() => gravarAtual.current(), PAUSA_MS)
    return () => clearTimeout(espera)
  }, [texto])

  return { texto, setTexto, gravar }
}
