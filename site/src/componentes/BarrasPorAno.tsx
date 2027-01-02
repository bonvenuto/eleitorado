import { formatarCurto } from '../formato'
import type { ValorDoAno } from '../tipos'

/** passo mínimo entre barras para escrever o valor em cima de cada uma e o ano com 4 dígitos */
const PASSO_COM_VALOR = 56
const PASSO_COM_ANO = 40
const LARGURA_MAXIMA_BARRA = 56
/** espaço do valor escrito e do ano */
const LINHA = 22

interface Props {
  anos: ValorDoAno[]
  largura: number
  /** altura da maior barra */
  altura: number
  /** ano que ainda não fechou nos dados: sai em claro, com contorno */
  parcial?: number
  /** escreve o valor em cima das barras */
  comValores?: boolean
  /** anos embaixo: todos, só o primeiro e o último, ou nenhum (gráficos empilhados) */
  eixo?: 'todos' | 'pontas' | 'nenhum'
}

/** uma barra em pé por ano, sem eixo de valores. Quem usa dá os números em texto ou tabela. */
export function BarrasPorAno({
  anos,
  largura,
  altura: alturaMaxima,
  parcial,
  comValores = false,
  eixo = 'todos',
}: Props) {
  const valores = anos.map((a) => a.valor)
  const maximo = Math.max(0, ...valores)
  const minimo = Math.min(0, ...valores)
  const faixa = maximo - minimo || 1
  const passo = largura / anos.length
  const larguraBarra = Math.min(passo * 0.76, LARGURA_MAXIMA_BARRA)
  const folgaDoValor = comValores ? LINHA : 1
  const zero = folgaDoValor + (maximo / faixa) * alturaMaxima
  const base = folgaDoValor + alturaMaxima + (comValores && minimo < 0 ? LINHA : 0)
  const modulos = valores.map(Math.abs)
  const maior = modulos.indexOf(Math.max(...modulos))
  return (
    <svg
      width={largura}
      height={base + (eixo === 'nenhum' ? 2 : LINHA)}
      aria-hidden="true"
      className="block fill-tinta-2 text-apoio tabular-nums"
    >
      {anos.map(({ ano, valor }, i) => {
        const altura = (Math.abs(valor) / faixa) * alturaMaxima
        const meio = passo * (i + 0.5)
        const ponta = i === 0 || i === anos.length - 1
        // nas pontas o ano encosta na margem da barra, para caber inteiro
        const ancora = eixo === 'todos' ? 'middle' : i === 0 ? 'start' : 'end'
        const xDoAno = meio + { start: -larguraBarra / 2, middle: 0, end: larguraBarra / 2 }[ancora]
        return (
          <g key={ano}>
            <rect
              x={meio - larguraBarra / 2}
              y={valor >= 0 ? zero - altura : zero}
              width={larguraBarra}
              height={altura}
              className={ano === parcial ? 'fill-marca-clara stroke-marca' : 'fill-marca'}
            />
            {(eixo === 'todos' || (eixo === 'pontas' && ponta)) && (
              <text x={xDoAno} y={base + LINHA - 4} textAnchor={ancora}>
                {eixo === 'pontas' || passo >= PASSO_COM_ANO ? ano : `’${String(ano).slice(-2)}`}
              </text>
            )}
          </g>
        )
      })}
      {comValores &&
        anos.map(({ ano, valor }, i) => {
          // sem espaço para todos, só o maior: dá a escala do gráfico
          if (valor === 0 || (passo < PASSO_COM_VALOR && i !== maior)) return null
          const altura = (Math.abs(valor) / faixa) * alturaMaxima
          const texto = formatarCurto(valor)
          // meia largura do texto (~8,4 px por letra): o valor da ponta não sai do gráfico
          const folga = texto.length * 4.2
          const meio = Math.min(Math.max(passo * (i + 0.5), folga), largura - folga)
          return (
            <text
              key={ano}
              x={meio}
              y={valor >= 0 ? zero - altura - 6 : zero + altura + 16}
              textAnchor="middle"
            >
              {texto}
            </text>
          )
        })}
      <line x1={0} x2={largura} y1={zero} y2={zero} className="stroke-borda" />
    </svg>
  )
}
