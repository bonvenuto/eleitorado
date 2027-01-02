import { Link } from 'react-router'
import { ListaAlertas } from '../componentes/Alertas'
import { CaixaBusca } from '../componentes/CaixaBusca'
import { AvisoErro, Carregando } from '../componentes/Estados'
import { Numero, Secao } from '../componentes/Secao'
import { rotaAlertas } from '../caminhos'
import { carregarResumo } from '../dados'
import {
  contar,
  formatarInteiro,
  formatarReaisCurto,
} from '../formato'
import type { Resumo } from '../tipos'
import { useDados } from '../useDados'
import { useTitulo } from '../useTitulo'

function Conteudo({ resumo }: { resumo: Resumo }) {
  const { totais } = resumo
  const tipos = [...resumo.alerta_tipos].sort((a, b) => a.ordem - b.ordem)
  return (
    <>
      <Secao titulo="Números gerais">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Numero rotulo="Cota parlamentar" valor={formatarReaisCurto(totais.cota)} />
          <Numero rotulo="Emendas pagas" valor={formatarReaisCurto(totais.emendas_pago)} />
          <Numero rotulo="Contratos federais" valor={formatarReaisCurto(totais.contratos)} />
          <Numero rotulo="Parlamentares" valor={formatarInteiro(totais.parlamentares)} />
          <Numero rotulo="Empresas" valor={formatarInteiro(totais.empresas)} />
        </dl>
      </Secao>

      <Secao titulo="Alertas por tipo">
        <ul className="flex flex-col">
          {tipos.map((t, i) => (
            <li key={t.tipo} className="border-b border-linha">
              <Link
                to={rotaAlertas(t.tipo)}
                className="flex items-baseline justify-between gap-4 py-3 no-underline hover:underline"
              >
                <span>{t.titulo}</span>
                <span className="shrink-0 text-tinta-2">
                  {contar(t.quantidade, 'alerta', 'alertas')}
                  <span aria-hidden="true" className="ml-4">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Secao>

      <Secao titulo="Alertas recentes">
        <ListaAlertas
          alertas={resumo.alertas_recentes}
          total={resumo.alertas_recentes.length}
          tipos={resumo.alerta_tipos}
          geradoEm={resumo.gerado_em}
          verTodos={false}
        />
        <p>
          <Link to="/alertas">Ver todos os alertas</Link>
        </p>
      </Secao>
    </>
  )
}

export function Inicio() {
  useTitulo()
  const resumo = useDados('resumo', carregarResumo)
  return (
    <>
      <section data-faixa className="bg-faixa text-faixa-tinta">
        <div className="largura pt-7 pb-8 md:pt-14 md:pb-16">
          <h1 className="titulo-capa">Para onde vai o dinheiro público</h1>
          <p className="mt-2.5 max-w-[56ch] text-faixa-tinta-2 md:mt-3.5 md:text-[18px]">
            Gastos de parlamentares, emendas e contratos federais, com alertas automáticos
            explicados.
          </p>
          <div className="mt-4 max-w-180 md:mt-6">
            <CaixaBusca variante="capa" />
          </div>
        </div>
      </section>
      <div className="largura">
        {resumo.estado === 'carregando' && (
          <div className="mt-10">
            <Carregando />
          </div>
        )}
        {resumo.estado === 'erro' && (
          <div className="mt-10">
            <AvisoErro erro={resumo.erro} tentarDeNovo={resumo.tentarDeNovo} />
          </div>
        )}
        {resumo.estado === 'ok' && <Conteudo resumo={resumo.dados} />}
      </div>
    </>
  )
}
