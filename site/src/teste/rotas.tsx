import { fireEvent, render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { Rotas } from '../Rotas'

function LocalAtual() {
  const local = useLocation()
  return (
    <span hidden data-testid="local">
      {local.pathname + local.search}
    </span>
  )
}

/** faz o papel do botão "voltar" do navegador */
function BotaoVoltar() {
  const navegar = useNavigate()
  return (
    <button type="button" hidden data-testid="voltar" onClick={() => void navegar(-1)}>
      voltar
    </button>
  )
}

/** renderiza `ui` num roteador de memória em `rota`; `local()` diz onde a navegação parou */
export function renderizarComRotas(ui: ReactNode, rota = '/') {
  const usuario = userEvent.setup()
  const resultado = render(
    <MemoryRouter initialEntries={[rota]}>
      {ui}
      <LocalAtual />
      <BotaoVoltar />
    </MemoryRouter>,
  )
  return {
    usuario,
    ...resultado,
    local: () => resultado.getByTestId('local').textContent,
    voltar: () => fireEvent.click(resultado.getByTestId('voltar')),
  }
}

/** o site inteiro, aberto em `rota` */
export function renderizarSite(rota: string) {
  return renderizarComRotas(<Rotas />, rota)
}
