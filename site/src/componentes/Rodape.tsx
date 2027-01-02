import { Link } from 'react-router'
import { carregarResumo } from '../dados'
import { formatarCompetencia, formatarData, formatarInstante } from '../formato'
import { useDados } from '../useDados'

function DatasDosDados() {
  const resumo = useDados('resumo', carregarResumo)
  if (resumo.estado !== 'ok') return null
  const { gerado_em, dados_ate: ate } = resumo.dados
  return (
    <>
      <p>Dados atualizados em {formatarInstante(gerado_em)}.</p>
      <p>
        Cota até {formatarData(ate.cota)}, emendas até {formatarData(ate.emendas)}, contratos até{' '}
        {formatarData(ate.contratos)}; Receita Federal: {formatarCompetencia(ate.receita)}.
      </p>
    </>
  )
}

export function Rodape() {
  return (
    <footer className="border-t border-linha bg-papel text-apoio text-tinta-2 max-md:pb-15">
      <div className="largura flex flex-col gap-1.5 pt-6 pb-8">
        <p>
          Dados públicos oficiais: Câmara, Senado, CGU, PNCP, IBGE e Receita Federal. Sem cookies e
          sem rastreamento. <Link to="/sobre">Sobre o site</Link>
        </p>
        <DatasDosDados />
      </div>
    </footer>
  )
}
