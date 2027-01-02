import { useState } from 'react'
import { mudarTema, temaAtual } from '../tema'

/** o texto diz para qual tema o botão muda */
export function BotaoTema() {
  const [tema, setTema] = useState(temaAtual)
  const outro = tema === 'claro' ? 'escuro' : 'claro'
  return (
    <button
      type="button"
      onClick={() => {
        mudarTema(outro)
        setTema(outro)
      }}
      className="-mr-3 min-h-11 rounded-campo px-3 text-apoio whitespace-nowrap text-tinta-2 hover:text-tinta"
    >
      Tema {outro}
    </button>
  )
}
