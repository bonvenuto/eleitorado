import { useState } from 'react'
import { Link } from 'react-router'
import { rotaAlertas } from '../caminhos'
import { filtrarCasos, rotuloDoTipo } from '../casos'
import { contar } from '../formato'
import type { AlertaTipo, Casos } from '../tipos'
import { CampoDeBusca, Selecao } from './Campos'
import { CasosPaginados } from './CasosPaginados'
import { Cautela } from './Cautela'
import { DadosEmFalta } from './Estados'

/** a partir daqui a lista ganha busca e filtro de motivo */
const MINIMO_COM_FILTRO = 10

interface Props {
  /** ausente enquanto o pipeline não publica os casos */
  casos: Casos | undefined
  colunas: 'sem-parlamentar' | 'sem-empresa'
  tipos: AlertaTipo[]
  geradoEm: string
  /** nome do parlamentar ou raiz da empresa: o que buscar em /alertas quando o arquivo não traz todos */
  consulta: string
}

/** os casos de um parlamentar ou de uma empresa, na própria página */
export function CasosDaPagina({ casos, colunas, tipos, geradoEm, consulta }: Props) {
  const [texto, setTexto] = useState('')
  const [tipo, setTipo] = useState('')
  const [aberto, setAberto] = useState<string | null>(null)
  if (!casos) return <DadosEmFalta />

  const { itens, total } = casos
  const filtrados = filtrarCasos(itens, { q: texto, tipo })
  const motivos = [...new Set(itens.map((c) => c.tipo))]
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-clip rounded-quadro border border-linha bg-papel">
        {itens.length > MINIMO_COM_FILTRO && (
          <div className="grid gap-2 px-4 pt-4 md:grid-cols-[minmax(0,1fr)_280px] lg:px-5">
            <CampoDeBusca
              rotulo={colunas === 'sem-empresa' ? 'Filtrar por parlamentar ou órgão' : 'Filtrar por empresa ou CNPJ'}
              valor={texto}
              aoMudar={setTexto}
            />
            <Selecao
              rotulo="Motivo"
              todos="Todos os motivos"
              valor={tipo}
              opcoes={motivos.map((t) => [t, rotuloDoTipo(t)])}
              aoMudar={setTipo}
            />
          </div>
        )}
        <div className="px-4 pt-4 pb-2 lg:px-5">
          <Cautela>
            <Link to="/alertas#como-funciona">Entenda</Link>
          </Cautela>
        </div>
        <p role="status" className={itens.length > MINIMO_COM_FILTRO ? 'px-4 pb-1 text-apoio text-tinta-2 lg:px-5' : 'sr-only'}>
          {contar(filtrados.length, 'caso', 'casos')}
        </p>
        {filtrados.length === 0 ? (
            <p className="px-4 pb-4 lg:px-5">Nenhum caso com esta busca.</p>
          ) : (
            <CasosPaginados
              key={`${texto}|${tipo}`}
              casos={filtrados}
              colunas={colunas}
              aberto={filtrados.find((c) => c.caso_id === aberto) ?? null}
              aoAlternar={(id) => setAberto(aberto === id ? null : id)}
              tipos={tipos}
              geradoEm={geradoEm}
              raizDaPagina={colunas === 'sem-empresa' ? consulta : undefined}
            />
          )}
      </div>
      {total > itens.length && (
        <p className="text-tinta-2">
          Aqui estão os {itens.length} casos mais recentes de {contar(total, 'caso', 'casos')}.{' '}
          <Link to={rotaAlertas({ aba: itens[0]?.aba, q: consulta })}>Ver todos em Alertas</Link>
        </p>
      )}
    </div>
  )
}
