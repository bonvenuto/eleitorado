import { carregarResumo } from '../dados'
import { dadosDesatualizados, formatarInstante } from '../formato'
import { useDados } from '../useDados'

export function AvisoDadosAntigos({ geradoEm, agora }: { geradoEm: string; agora?: Date }) {
  if (!dadosDesatualizados(geradoEm, agora)) return null
  return (
    <div role="status" className="largura flex flex-wrap items-center gap-x-3 pt-4">
      <span className="selo-alerta shrink-0" aria-hidden="true">
        Dados antigos
      </span>
      <p>Atenção: os dados não são atualizados desde {formatarInstante(geradoEm)}.</p>
    </div>
  )
}

export function FaixaDesatualizada() {
  const resumo = useDados('resumo', carregarResumo)
  if (resumo.estado !== 'ok') return null
  return <AvisoDadosAntigos geradoEm={resumo.dados.gerado_em} />
}
