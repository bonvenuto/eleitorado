import { useState } from 'react'
import { Link } from 'react-router'
import { rotaAlertas } from '../caminhos'
import { CaixaBusca } from '../componentes/CaixaBusca'
import { Cautela } from '../componentes/Cautela'
import { AvisoErro, Carregando, DadosEmFalta } from '../componentes/Estados'
import { ListaCasos } from '../componentes/ListaCasos'
import { QuadroDeTotal } from '../componentes/QuadroDeTotal'
import { Reguas } from '../componentes/Reguas'
import { Secao } from '../componentes/Secao'
import { carregarResumo } from '../dados'
import { anoParcial, contar, formatarInteiro } from '../formato'
import type { Resumo, ValorDoAno } from '../tipos'
import { useDados } from '../useDados'
import { useTitulo } from '../useTitulo'

/** em janeiro o ano novo ainda não tem dado nenhum: a série termina no último que tem */
function ateOAno(anos: ValorDoAno[], ultimo: number): ValorDoAno[] {
  return anos.filter((a) => a.ano <= ultimo || a.valor !== 0)
}

const somar = (anos: ValorDoAno[]) => anos.reduce((soma, a) => soma + a.valor, 0)

function Totais({ resumo }: { resumo: Resumo }) {
  const { totais, series, dados_ate: ate, gerado_em } = resumo
  const quadros = [
    { titulo: 'Emendas pagas', total: totais.emendas_pago, serie: series?.emendas, ate: ate.emendas },
    { titulo: 'Cota parlamentar', total: totais.cota, serie: series?.cota, ate: ate.cota },
  ]
  return (
    <div className="relative -mt-15 grid divide-linha rounded-quadro border border-linha bg-papel max-md:divide-y md:-mt-16 md:grid-cols-3 md:divide-x">
      {quadros.map(({ titulo, total, serie, ate: ateQuando }) => {
        const parcial = anoParcial(ateQuando, gerado_em)
        const anos = serie && ateOAno(serie, parcial)
        // com barras, o número é a soma delas: os dois precisam bater
        return (
          <QuadroDeTotal
            key={titulo}
            titulo={titulo}
            total={anos ? somar(anos) : total}
            anos={anos}
            parcial={parcial}
          />
        )
      })}
      <QuadroDeTotal titulo="Contratos federais" total={totais.contratos}>
        {series && (
          <>
            <p className="text-apoio text-tinta-2">publicados desde {series.contratos.desde}</p>
            <p className="mt-3">
              {contar(series.contratos.quantidade, 'contrato', 'contratos')} com{' '}
              {contar(series.contratos.empresas, 'empresa', 'empresas')}.
            </p>
            <p className="mt-1.5 text-apoio text-tinta-2">
              Sem gráfico por ano: a partir de 2021 entrou uma segunda fonte, e os anos não se
              comparam.
            </p>
          </>
        )}
      </QuadroDeTotal>
    </div>
  )
}

function CasosRecentes({ resumo }: { resumo: Resumo }) {
  const [aberto, setAberto] = useState<string | null>(null)
  const casos = resumo.casos_recentes
  return (
    <Secao titulo="Casos recentes">
      {casos ? (
        <div className="overflow-clip rounded-quadro border border-linha bg-papel">
          <div className="px-4 pt-4 pb-2 lg:px-5">
            <Cautela>
              <Link to="/alertas#como-funciona">Entenda</Link>
            </Cautela>
          </div>
          <ListaCasos
            casos={casos}
            colunas="resumida"
            aberto={aberto}
            aoAlternar={(id) => setAberto(aberto === id ? null : id)}
            tipos={resumo.alerta_tipos}
            geradoEm={resumo.gerado_em}
          />
        </div>
      ) : (
        <DadosEmFalta />
      )}
      <p>
        <Link to="/alertas" className="botao">
          Ver todos os casos
        </Link>
      </p>
    </Secao>
  )
}

function CasosPorMotivo({ resumo }: { resumo: Resumo }) {
  const tipos = resumo.alerta_tipos.filter((t) => t.casos)
  if (tipos.length === 0) return null
  return (
    <Secao titulo="Casos por motivo">
      <Reguas
        rotulo="Casos por motivo"
        itens={tipos
          .sort((a, b) => (b.casos ?? 0) - (a.casos ?? 0))
          .map((t) => ({
            nome: t.titulo,
            valor: t.casos ?? 0,
            escrito: formatarInteiro(t.casos),
            para: rotaAlertas({ tipo: t.tipo }),
          }))}
      />
    </Secao>
  )
}

export function Inicio() {
  useTitulo()
  const resumo = useDados('resumo', carregarResumo)
  return (
    <>
      <section data-faixa className="bg-faixa text-faixa-tinta">
        <div className="largura pt-7 pb-21 md:pt-14 md:pb-28">
          <h1 className="titulo-capa">Para onde vai o dinheiro público</h1>
          <p className="mt-2.5 max-w-[56ch] text-faixa-tinta-2 md:mt-3.5 md:text-[18px]">
            Veja quanto cada parlamentar gastou, para quem foram as emendas e quem assinou contrato
            com o governo federal.
          </p>
          <div className="mt-4 max-w-180 md:mt-6">
            <CaixaBusca variante="capa" />
          </div>
        </div>
      </section>
      <div className="largura">
        {resumo.estado === 'ok' ? (
          <>
            <Totais resumo={resumo.dados} />
            <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_344px] lg:gap-14">
              <CasosRecentes resumo={resumo.dados} />
              <CasosPorMotivo resumo={resumo.dados} />
            </div>
          </>
        ) : (
          <div className="quadro relative -mt-15 md:-mt-16">
            {resumo.estado === 'carregando' ? (
              <Carregando />
            ) : (
              <AvisoErro erro={resumo.erro} tentarDeNovo={resumo.tentarDeNovo} paginaExiste />
            )}
          </div>
        )}
      </div>
    </>
  )
}
