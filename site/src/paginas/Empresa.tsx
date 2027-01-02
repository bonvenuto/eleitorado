import type { ReactNode } from 'react'
import { Navigate, useParams } from 'react-router'
import { CasosDaPagina } from '../componentes/CasosDaPagina'
import { AvisoErro, Carregando } from '../componentes/Estados'
import { Ficha } from '../componentes/Ficha'
import { IndiceDaPagina, type ItemDoIndice } from '../componentes/IndiceDaPagina'
import { Moldura } from '../componentes/Layout'
import { Reguas } from '../componentes/Reguas'
import { Secao, Subtitulo } from '../componentes/Secao'
import { rotaEmpresa, rotaParlamentar } from '../caminhos'
import { carregarEmpresa, carregarResumo } from '../dados'
import {
  TRACO,
  contar,
  formatarCnpj,
  formatarCompetencia,
  formatarData,
  formatarInteiro,
  formatarReais,
  formatarReaisResumido,
  formatarSimNao,
} from '../formato'
import { fraseLegivel, nomeLegivel } from '../nomes'
import type { Cadastro, Empresa, Resumo, Sancao } from '../tipos'
import { useDados } from '../useDados'
import { useTitulo } from '../useTitulo'

const municipio = (c: Cadastro) => [nomeLegivel(c.municipio), c.uf].filter(Boolean).join(', ')

function situacao(c: Cadastro): string {
  const desde = c.data_situacao ? ` desde ${formatarData(c.data_situacao)}` : ''
  const temMotivo = c.motivo_situacao && c.motivo_situacao !== 'SEM MOTIVO'
  const motivo = temMotivo ? ` (${fraseLegivel(c.motivo_situacao).toLowerCase()})` : ''
  return `${fraseLegivel(c.situacao) || TRACO}${desde}${motivo}`
}

function CadastroReceita({ c }: { c: Cadastro }) {
  const pares: [string, ReactNode][] = [
    ['Situação', situacao(c)],
    ['Atividade principal', c.atividade ?? TRACO],
    ['Abertura', formatarData(c.abertura)],
    ['Porte', fraseLegivel(c.porte) || TRACO],
    ['Natureza jurídica', c.natureza_juridica ?? TRACO],
    ['Capital social', formatarReais(c.capital_social)],
    ['Estabelecimentos', formatarInteiro(c.estabelecimentos)],
    ['Sócios', `${formatarInteiro(c.socios)} (os nomes não são publicados)`],
    ['Optante pelo Simples', formatarSimNao(c.optante_simples)],
    ['MEI', formatarSimNao(c.optante_mei)],
  ]
  return (
    <section aria-labelledby="titulo-cadastro" className="quadro">
      <h2 id="titulo-cadastro" className="titulo-secao">
        Cadastro
      </h2>
      <dl className="mt-3.5 grid gap-3">
        {pares.map(([rotulo, valor]) => (
          <div key={rotulo}>
            <dt className="text-apoio text-tinta-2">{rotulo}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3.5 text-apoio text-tinta-2">
        Receita Federal, {formatarCompetencia(c.competencia_receita)}.
      </p>
    </section>
  )
}

function periodo(s: Sancao): string {
  const inicio = s.inicio ? `De ${formatarData(s.inicio)}` : 'Sem data de início'
  return s.fim ? `${inicio} a ${formatarData(s.fim)}` : `${inicio}, sem data final`
}

function GrupoSancoes({ titulo, sancoes }: { titulo: string; sancoes: Sancao[] }) {
  if (sancoes.length === 0) return null
  return (
    <div className="mt-3.5">
      <Subtitulo>{titulo}</Subtitulo>
      <ul aria-label={titulo}>
        {sancoes.map((s) => (
          <li key={s.sancao_id} className="border-t border-linha py-2.5 first:border-t-0">
            <p className="font-semibold">{nomeLegivel(s.orgao) || 'Órgão não informado'}</p>
            <p className="text-apoio text-tinta-2">
              {s.categoria ?? 'Sanção'}
              {s.cadastro && ` (${s.cadastro})`}. {periodo(s)}.
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Sancoes({ sancoes }: { sancoes: Sancao[] }) {
  return (
    <section aria-labelledby="titulo-sancoes" className="quadro">
      <h2 id="titulo-sancoes" className="titulo-secao">
        Sanções
      </h2>
      {sancoes.length === 0 ? (
        <p className="mt-3.5 text-tinta-2">Nenhuma sanção no CEIS ou no CNEP nos dados.</p>
      ) : (
        <>
          <GrupoSancoes titulo="Vigentes" sancoes={sancoes.filter((s) => s.vigente)} />
          <GrupoSancoes titulo="Encerradas" sancoes={sancoes.filter((s) => !s.vigente)} />
        </>
      )}
    </section>
  )
}

function itensDoIndice({ contratos, emendas, cota, casos }: Empresa): ItemDoIndice[] {
  const temEmendas = emendas.autores.length > 0
  return [
    {
      id: contratos.quantidade > 0 ? 'contratos' : null,
      rotulo: 'Contratos',
      valor: contratos.quantidade > 0 ? formatarReaisResumido(contratos.total) : 'Nenhum',
    },
    {
      id: temEmendas ? 'emendas' : null,
      rotulo: 'De emendas',
      valor: temEmendas ? formatarReaisResumido(emendas.total_pago) : 'Nada',
    },
    // a maioria das empresas não recebe da cota: o item só aparece quando há o que mostrar
    ...(cota.parlamentares.length > 0
      ? [{ id: 'cota', rotulo: 'Da cota', valor: formatarReaisResumido(cota.total) }]
      : []),
    {
      id: !casos || casos.total > 0 ? 'casos' : null,
      rotulo: 'Casos de alerta',
      valor: !casos ? TRACO : casos.total > 0 ? formatarInteiro(casos.total) : 'Nenhum',
    },
  ]
}

function Recebimentos({ e }: { e: Empresa }) {
  const nada =
    e.contratos.quantidade === 0 && e.emendas.autores.length === 0 && e.cota.parlamentares.length === 0
  return (
    <div>
      {nada && (
        <p className="mt-10 text-tinta-2 md:mt-14">
          Nenhum contrato, pagamento de emenda ou despesa de cota nos dados.
        </p>
      )}
      {e.contratos.quantidade > 0 && (
        <Secao id="contratos" titulo="Órgãos que contrataram">
          <p>
            <strong className="font-semibold">{formatarReais(e.contratos.total)}</strong> em{' '}
            {contar(e.contratos.quantidade, 'contrato', 'contratos')}.
          </p>
          <Reguas
            rotulo="Contratos por órgão"
            itens={e.contratos.orgaos.map((o) => ({
              nome: nomeLegivel(o.orgao) || 'Órgão não informado',
              detalhe: contar(o.contratos, 'contrato', 'contratos'),
              valor: o.valor,
            }))}
          />
        </Secao>
      )}
      {e.emendas.autores.length > 0 && (
        <Secao id="emendas" titulo="Emendas que pagaram a empresa">
          <p>
            Total pago: <strong className="font-semibold">{formatarReais(e.emendas.total_pago)}</strong>
          </p>
          <Reguas
            rotulo="Emendas por autor"
            itens={e.emendas.autores.map((a) => ({
              nome: nomeLegivel(a.autor) || 'Autor não informado',
              valor: a.pago,
              para: a.parlamentar_id ? rotaParlamentar(a.parlamentar_id) : undefined,
            }))}
          />
        </Secao>
      )}
      {e.cota.parlamentares.length > 0 && (
        <Secao id="cota" titulo="Parlamentares que usaram a cota aqui">
          <p>
            Total: <strong className="font-semibold">{formatarReais(e.cota.total)}</strong>
          </p>
          <Reguas
            rotulo="Cota por parlamentar"
            itens={e.cota.parlamentares.map((p) => ({
              nome: nomeLegivel(p.nome) || p.parlamentar_id,
              valor: p.valor,
              para: rotaParlamentar(p.parlamentar_id),
            }))}
          />
        </Secao>
      )}
      {e.licitacoes.vencidas > 0 && (
        <p className="mt-6">
          {contar(e.licitacoes.vencidas, 'licitação federal vencida', 'licitações federais vencidas')}.
        </p>
      )}
    </div>
  )
}

function Conteudo({ raiz, e, resumo }: { raiz: string; e: Empresa; resumo: Resumo }) {
  const c = e.cadastro
  const ficha = [
    `CNPJ ${formatarCnpj(c.matriz_cnpj ?? raiz)}`,
    municipio(c),
    c.situacao && `Situação na Receita: ${c.situacao.toLowerCase()}`,
  ].filter(Boolean)
  return (
    <>
      <Ficha titulo={nomeLegivel(c.razao_social) || `Empresa ${formatarCnpj(raiz)}`}>
        <p className="mt-1.5 text-tinta-2">
          {ficha.join('. ')}.{' '}
          {c.url_portal && (
            <a href={c.url_portal} target="_blank" rel="noopener noreferrer" className="max-md:py-3.5">
              Ver no Portal da Transparência
            </a>
          )}
        </p>
      </Ficha>
      <IndiceDaPagina itens={itensDoIndice(e)} />
      <div className="largura">
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_344px] lg:gap-14">
          <Recebimentos e={e} />
          <aside aria-label="Cadastro e sanções" className="mt-10 flex flex-col gap-6 md:mt-14">
            <CadastroReceita c={c} />
            <Sancoes sancoes={e.sancoes} />
          </aside>
        </div>
        {(!e.casos || e.casos.total > 0) && (
          <Secao id="casos" titulo="Casos de alerta">
            <CasosDaPagina
              casos={e.casos}
              colunas="sem-empresa"
              tipos={resumo.alerta_tipos}
              geradoEm={resumo.gerado_em}
              consulta={raiz}
            />
          </Secao>
        )}
      </div>
    </>
  )
}

export function PaginaEmpresa() {
  const { raiz = '' } = useParams()
  const estado = useDados(`empresa:${raiz}`, () =>
    Promise.all([carregarEmpresa(raiz), carregarResumo()]),
  )
  useTitulo(estado.estado === 'ok' ? nomeLegivel(estado.dados[0].cadastro.razao_social) : null)
  // CNPJ alfanumérico: o endereço canônico é em maiúsculas
  if (raiz !== raiz.toUpperCase()) return <Navigate replace to={rotaEmpresa(raiz.toUpperCase())} />
  if (estado.estado === 'ok') {
    const [empresa, resumo] = estado.dados
    return <Conteudo key={raiz} raiz={raiz} e={empresa} resumo={resumo} />
  }
  return (
    <Moldura>
      {estado.estado === 'carregando' ? (
        <Carregando />
      ) : (
        <AvisoErro erro={estado.erro} tentarDeNovo={estado.tentarDeNovo} />
      )}
    </Moldura>
  )
}
