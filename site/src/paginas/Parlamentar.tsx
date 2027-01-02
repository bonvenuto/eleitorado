import { useParams } from 'react-router'
import { AnoAAno } from '../componentes/AnoAAno'
import { CasosDaPagina } from '../componentes/CasosDaPagina'
import { AvisoErro, Carregando } from '../componentes/Estados'
import { Ficha } from '../componentes/Ficha'
import { IndiceDaPagina } from '../componentes/IndiceDaPagina'
import { Moldura } from '../componentes/Layout'
import { Reguas } from '../componentes/Reguas'
import { Secao, Subtitulo } from '../componentes/Secao'
import { rotaEmpresa, urlDaFoto } from '../caminhos'
import { carregarParlamentar, carregarResumo } from '../dados'
import {
  TRACO,
  anoParcial,
  contar,
  formatarCnpj,
  formatarInteiro,
  formatarReais,
  formatarReaisResumido,
} from '../formato'
import { fraseLegivel, nomeDoPartido, nomeLegivel } from '../nomes'
import type { ArquivoParlamentar, Resumo } from '../tipos'
import { useDados } from '../useDados'
import { useTitulo } from '../useTitulo'

const CASA = { camara: 'Câmara dos Deputados', senado: 'Senado Federal' } as const
const lista = new Intl.ListFormat('pt-BR', { type: 'conjunction' })
const FOTO = 'h-24 w-19 shrink-0 rounded-campo bg-marca-clara md:h-33 md:w-26'

function iniciais(nome: string): string {
  return nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
}

function Foto({ nome, foto }: { nome: string; foto: string | null }) {
  const url = urlDaFoto(foto)
  if (!url) {
    return (
      <div
        aria-hidden="true"
        className={`flex items-center justify-center font-serif text-numero ${FOTO}`}
      >
        {iniciais(nome)}
      </div>
    )
  }
  return (
    <img
      src={url}
      alt={`Foto de ${nome}`}
      referrerPolicy="no-referrer"
      className={`object-cover ${FOTO}`}
    />
  )
}

/** CPF só aparece mascarado; empresa tem o CNPJ na própria página */
const documentoDaPessoa = (documento: string | null, raiz: string | null) =>
  raiz === null && documento ? formatarCnpj(documento) : null

const rotaDaRaiz = (raiz: string | null) => (raiz ? rotaEmpresa(raiz) : undefined)

function Conteudo({ arquivo, resumo }: { arquivo: ArquivoParlamentar; resumo: Resumo }) {
  const { parlamentar: p, cota, emendas, casos } = arquivo
  const nome = nomeLegivel(p.nome) || p.id
  const temCota = cota.por_ano.length > 0
  const temEmendas = emendas.por_ano.length > 0
  const temCasos = !casos || casos.total > 0
  const ate = resumo.dados_ate
  return (
    <>
      <Ficha titulo={nome} imagem={<Foto nome={nome} foto={p.foto} />}>
        <p className="mt-1.5 text-tinta-2">
          {[p.partido && nomeDoPartido(p.partido), p.uf, CASA[p.casa]].filter(Boolean).join(', ')}.
          {p.legislaturas.length > 0 &&
            ` ${p.legislaturas.length === 1 ? 'Legislatura' : 'Legislaturas'} ${lista.format(p.legislaturas.map(String))}.`}{' '}
          <a href={p.url_oficial} target="_blank" rel="noopener noreferrer" className="max-md:py-3.5">
            Página oficial
          </a>
        </p>
      </Ficha>
      <IndiceDaPagina
        itens={[
          {
            id: temCota ? 'cota' : null,
            rotulo: 'Cota usada',
            valor: temCota ? formatarReaisResumido(cota.total) : 'Nenhuma',
          },
          {
            id: temEmendas ? 'emendas' : null,
            rotulo: 'Emendas pagas',
            valor: temEmendas ? formatarReaisResumido(emendas.total_pago) : 'Nenhuma',
          },
          {
            id: temCasos ? 'casos' : null,
            rotulo: 'Casos de alerta',
            valor: !casos ? TRACO : casos.total > 0 ? formatarInteiro(casos.total) : 'Nenhum',
          },
        ]}
      />
      <div className="largura">
        {(temCota || temEmendas) && (
          <Secao titulo="Ano a ano">
            <AnoAAno
              series={[
                {
                  titulo: 'Cota usada',
                  anos: cota.por_ano,
                  parcial: anoParcial(ate.cota, resumo.gerado_em),
                },
                {
                  titulo: 'Emendas pagas',
                  anos: emendas.por_ano.map((a) => ({ ano: a.ano, valor: a.pago })),
                  parcial: anoParcial(ate.emendas, resumo.gerado_em),
                },
              ]}
            />
          </Secao>
        )}
        {temCota && (
          <Secao id="cota" titulo="Cota parlamentar">
            <p>
              Total: <strong className="font-semibold">{formatarReais(cota.total)}</strong>
            </p>
            <div className="grid grid-cols-1 gap-9 md:grid-cols-2 md:gap-14">
              <div className="flex flex-col gap-3.5">
                <Subtitulo>Em que foi gasta</Subtitulo>
                <Reguas
                  rotulo="Cota por categoria"
                  itens={cota.por_categoria.map((c) => ({
                    nome: fraseLegivel(c.categoria) || 'Sem categoria',
                    valor: c.valor,
                  }))}
                />
              </div>
              <div className="flex flex-col gap-3.5">
                <Subtitulo>Quem mais recebeu</Subtitulo>
                <Reguas
                  rotulo="Cota por fornecedor"
                  itens={cota.fornecedores.map((f) => ({
                    nome: nomeLegivel(f.nome) || formatarCnpj(f.documento),
                    detalhe: [
                      documentoDaPessoa(f.documento, f.cnpj_raiz),
                      contar(f.despesas, 'nota', 'notas'),
                    ]
                      .filter(Boolean)
                      .join(', '),
                    valor: f.valor,
                    para: rotaDaRaiz(f.cnpj_raiz),
                  }))}
                />
              </div>
            </div>
          </Secao>
        )}
        {temEmendas && (
          <Secao id="emendas" titulo="Emendas parlamentares">
            <p>
              Total pago: <strong className="font-semibold">{formatarReais(emendas.total_pago)}</strong>
            </p>
            <div className="flex flex-col gap-3.5">
              <Subtitulo>Quem recebeu as emendas</Subtitulo>
              <Reguas
                rotulo="Emendas por favorecido"
                duasColunas
                itens={emendas.favorecidos.map((f) => ({
                  nome: nomeLegivel(f.nome) || formatarCnpj(f.documento),
                  detalhe: documentoDaPessoa(f.documento, f.cnpj_raiz) ?? undefined,
                  valor: f.pago,
                  para: rotaDaRaiz(f.cnpj_raiz),
                }))}
              />
            </div>
          </Secao>
        )}
        {temCasos && (
          <Secao id="casos" titulo="Casos de alerta">
            <CasosDaPagina
              casos={casos}
              colunas="sem-parlamentar"
              tipos={resumo.alerta_tipos}
              geradoEm={resumo.gerado_em}
              consulta={p.nome ?? ''}
            />
          </Secao>
        )}
      </div>
    </>
  )
}

export function PaginaParlamentar() {
  const { slug = '' } = useParams()
  const estado = useDados(`parlamentar:${slug}`, () =>
    Promise.all([carregarParlamentar(slug), carregarResumo()]),
  )
  useTitulo(estado.estado === 'ok' ? nomeLegivel(estado.dados[0].parlamentar.nome) : null)
  if (estado.estado === 'ok') {
    const [arquivo, resumo] = estado.dados
    // outra pessoa, outra página: a lista e os filtros dos casos recomeçam
    return <Conteudo key={slug} arquivo={arquivo} resumo={resumo} />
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
