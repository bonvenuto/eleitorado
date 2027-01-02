import { NavLink } from 'react-router'

const PAGINAS = [
  { rota: '/', nome: 'Início' },
  { rota: '/alertas', nome: 'Alertas' },
  { rota: '/sobre', nome: 'Sobre' },
]

/** a marca da página atual fica do lado da borda: embaixo no topo, em cima na barra do celular */
const estiloLink = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 flex-1 items-center justify-center px-3.5 text-tinta no-underline max-md:border-t-3 max-md:text-apoio md:border-y-3 md:border-t-transparent ${
    isActive ? 'border-marca font-semibold' : 'border-transparent md:hover:border-b-borda'
  }`

/** no topo da página a partir de `md`; presa embaixo da tela no celular */
export function Navegacao() {
  return (
    <nav
      aria-label="Principal"
      className="max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:h-15 max-md:border-t max-md:border-linha max-md:bg-papel md:self-stretch print:hidden"
    >
      <ul className="flex h-full gap-1 max-md:gap-0">
        {PAGINAS.map(({ rota, nome }) => (
          <li key={rota} className="flex max-md:flex-1">
            <NavLink to={rota} end={rota === '/'} className={estiloLink}>
              {nome}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
