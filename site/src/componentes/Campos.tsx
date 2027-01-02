const CAMPO = 'h-12 w-full min-w-0 rounded-campo border border-borda bg-papel px-3.5 text-tinta'

interface PropsBusca {
  rotulo: string
  valor: string
  aoMudar: (valor: string) => void
}

/** campo que filtra a lista logo abaixo, enquanto a pessoa digita */
export function CampoDeBusca({ rotulo, valor, aoMudar }: PropsBusca) {
  return (
    <input
      type="search"
      aria-label={rotulo}
      placeholder={rotulo}
      value={valor}
      onChange={(evento) => aoMudar(evento.target.value)}
      autoComplete="off"
      spellCheck={false}
      className={`${CAMPO} text-ellipsis placeholder:text-tinta-2`}
    />
  )
}

interface PropsSelecao {
  rotulo: string
  /** texto da opção sem filtro */
  todos: string
  valor: string
  opcoes: [valor: string, texto: string][]
  aoMudar: (valor: string) => void
}

export function Selecao({ rotulo, todos, valor, opcoes, aoMudar }: PropsSelecao) {
  // um valor do endereço que não existe nos dados precisa aparecer, ou o filtro ficaria invisível
  const todas = valor && !opcoes.some(([v]) => v === valor) ? [...opcoes, [valor, valor]] : opcoes
  return (
    <select
      aria-label={rotulo}
      value={valor}
      onChange={(evento) => aoMudar(evento.target.value)}
      className={CAMPO}
    >
      <option value="">{todos}</option>
      {todas.map(([v, texto]) => (
        <option key={v} value={v}>
          {texto}
        </option>
      ))}
    </select>
  )
}
