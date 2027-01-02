import type { ErroDados } from '../dados'
import { NaoEncontrada } from '../paginas/NaoEncontrada'

export function Carregando() {
  return (
    <p role="status" className="text-tinta-2">
      Carregando…
    </p>
  )
}

/** dado que o site já espera, mas o pipeline ainda não publicou */
export function DadosEmFalta() {
  return <p className="quadro">Dados indisponíveis no momento.</p>
}

interface PropsErro {
  erro: ErroDados
  tentarDeNovo: () => void
  /** a página existe de qualquer jeito: um arquivo em falta é falha, não endereço errado */
  paginaExiste?: boolean
}

export function AvisoErro({ erro, tentarDeNovo, paginaExiste = false }: PropsErro) {
  if (erro.motivo === 'nao_encontrado' && !paginaExiste) return <NaoEncontrada />
  if (erro.motivo === 'esquema') {
    return (
      <div role="alert" className="quadro">
        <p>
          Os dados mudaram de formato e este site precisa ser atualizado. Tente recarregar a página
          mais tarde.
        </p>
      </div>
    )
  }
  return (
    <div role="alert" className="flex flex-col items-start gap-3 quadro">
      <p>Dados indisponíveis no momento.</p>
      <button
        type="button"
        onClick={tentarDeNovo}
        className="botao"
      >
        Tentar de novo
      </button>
    </div>
  )
}
