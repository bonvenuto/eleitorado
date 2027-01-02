import { useId, type Ref } from 'react'
import { quantidadeDeDocumentos, rotuloDoTipo } from '../casos'
import { formatarData, formatarInteiro, formatarReaisResumido } from '../formato'
import { nomeDoPartido, nomeLegivel } from '../nomes'
import type { AlertaTipo, Caso } from '../tipos'
import { DetalheCaso } from './DetalheCaso'

/** `completa` em /alertas; as páginas de pessoa e empresa escondem a própria coluna; `resumida` no início */
export type Colunas = 'completa' | 'sem-parlamentar' | 'sem-empresa' | 'resumida'

const CASA = { camara: 'Câmara', senado: 'Senado' } as const

export function nomeDaEmpresa(caso: Caso): string {
  const primeira = nomeLegivel(caso.empresa_nome) || 'Fornecedor sem nome'
  const segunda = nomeLegivel(caso.empresa_nome_2)
  return segunda ? `${primeira} e ${segunda}` : primeira
}

/** na página de uma empresa, a outra do caso (concorrentes com sócio em comum) */
function outraEmpresa(caso: Caso, raiz: string | undefined): string | null {
  if (!raiz || !caso.cnpj_raiz_2) return null
  return nomeLegivel(caso.cnpj_raiz === raiz ? caso.empresa_nome_2 : caso.empresa_nome) || null
}

function Quem({ caso, destaque }: { caso: Caso; destaque: boolean }) {
  const nome = nomeLegivel(caso.parlamentar_nome ?? caso.orgao_nome) || 'Autor não informado'
  const partido = caso.partido && nomeDoPartido(caso.partido)
  const casa = caso.casa ? CASA[caso.casa] : 'Autor da emenda'
  return (
    <span data-celula="quem">
      <span className="line-clamp-2">
        <span className={destaque ? 'font-semibold' : ''}>{nome}</span>{' '}
        {caso.parlamentar_nome && (partido || caso.uf) && (
          <span className="text-apoio text-tinta-2 lg:hidden">
            {[partido, caso.uf].filter(Boolean).join('-')}
          </span>
        )}
      </span>
      {caso.parlamentar_nome && (
        <span aria-hidden="true" className="block text-apoio text-tinta-2 max-lg:hidden">
          {[partido, caso.uf, casa].filter(Boolean).join(', ')}
        </span>
      )}
    </span>
  )
}

interface PropsCaso {
  caso: Caso
  colunas: Colunas
  aberto: boolean
  aoAlternar: () => void
  tipo: AlertaTipo | undefined
  geradoEm: string
  raizDaPagina: string | undefined
}

function ItemCaso({ caso, colunas, aberto, aoAlternar, tipo, geradoEm, raizDaPagina }: PropsCaso) {
  const idDetalhe = useId()
  const outra = outraEmpresa(caso, raizDaPagina)
  return (
    <li className="scroll-mt-14 border-t border-linha first:border-t-0">
      <h3>
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls={aberto ? idDetalhe : undefined}
          onClick={aoAlternar}
          data-colunas={colunas}
          className={`caso-linha text-left -outline-offset-3 hover:bg-fundo ${aberto ? 'bg-fundo' : ''}`}
        >
          {colunas !== 'sem-empresa' && (
            <span data-celula="empresa" className="line-clamp-2 font-semibold">
              {nomeDaEmpresa(caso)}
            </span>
          )}{' '}
          {colunas !== 'sem-parlamentar' && <Quem caso={caso} destaque={colunas === 'sem-empresa'} />}{' '}
          <span data-celula="motivo">
            {rotuloDoTipo(caso.tipo)}
            {outra && <span className="line-clamp-2 text-apoio text-tinta-2">com {outra}</span>}
            {caso.fraca && <span className="block text-apoio text-tinta-2">Correspondência fraca</span>}
          </span>{' '}
          <span data-celula="documentos">
            <span className="lg:hidden">{quantidadeDeDocumentos(caso.tipo, caso.documentos)}</span>
            <span aria-hidden="true" className="max-lg:hidden">
              {formatarInteiro(caso.documentos)}
            </span>
          </span>{' '}
          <span data-celula="valor">
            {caso.valor === null ? (
              <span className="text-apoio text-tinta-2">Sem valor na fonte</span>
            ) : (
              formatarReaisResumido(caso.valor)
            )}
          </span>{' '}
          <span data-celula="data">{caso.data ? formatarData(caso.data) : 'Sem data'}</span>
          <svg data-celula="seta" viewBox="0 0 12 8" aria-hidden="true" className={aberto ? 'rotate-180' : ''}>
            <path d="M1 1l5 5 5-5" />
          </svg>
        </button>
      </h3>
      {aberto && (
        <div id={idDetalhe} className="border-t border-linha bg-fundo px-4 pt-4 pb-5 lg:px-5">
          <DetalheCaso caso={caso} tipo={tipo} geradoEm={geradoEm} />
        </div>
      )}
    </li>
  )
}

interface Props {
  casos: Caso[]
  colunas?: Colunas
  /** `caso_id` do caso aberto */
  aberto: string | null
  aoAlternar: (casoId: string) => void
  tipos: AlertaTipo[]
  geradoEm: string
  /** raiz do CNPJ, na página de uma empresa */
  raizDaPagina?: string
  lista?: Ref<HTMLUListElement>
}

const TITULOS = [
  ['empresa', 'Empresa'],
  ['quem', 'Parlamentar ou órgão'],
  ['motivo', 'Motivo'],
  ['documentos', 'Doc.'],
  ['valor', 'Valor'],
  ['data', 'Mais recente'],
] as const

/** um caso por linha; clicar abre o detalhe no lugar */
export function ListaCasos({
  casos,
  colunas = 'completa',
  aberto,
  aoAlternar,
  tipos,
  geradoEm,
  raizDaPagina,
  lista,
}: Props) {
  const porTipo = new Map(tipos.map((t) => [t.tipo, t]))
  const escondida = { 'sem-empresa': 'empresa', 'sem-parlamentar': 'quem' }[colunas as string]
  return (
    <>
      {colunas !== 'resumida' && (
        // só para quem vê: cada linha já se explica ao leitor de tela
        <div
          aria-hidden="true"
          data-colunas={colunas}
          className="caso-linha caso-titulos border-b border-borda text-apoio text-tinta-2 max-lg:hidden"
        >
          {TITULOS.filter(([celula]) => celula !== escondida).map(([celula, titulo]) => (
            <span key={celula} data-celula={celula}>
              {titulo}
            </span>
          ))}
        </div>
      )}
      <ul ref={lista} aria-label="Casos">
        {casos.map((caso) => (
          <ItemCaso
            key={caso.caso_id}
            caso={caso}
            colunas={colunas}
            aberto={aberto === caso.caso_id}
            aoAlternar={() => aoAlternar(caso.caso_id)}
            tipo={porTipo.get(caso.tipo)}
            geradoEm={geradoEm}
            raizDaPagina={raizDaPagina}
          />
        ))}
      </ul>
    </>
  )
}
