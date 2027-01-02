import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { SITE, arquivosDoCodigo } from './teste/arquivos'

const css = readFileSync(path.join(SITE, 'src', 'index.css'), 'utf-8')

type Tema = 'claro' | 'escuro'
const TEMAS: Tema[] = ['claro', 'escuro']

function declaradas(bloco: string): Map<string, string> {
  const mapa = new Map<string, string>()
  for (const [, nome, valor] of bloco.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    if (nome && valor) mapa.set(nome, valor.toLowerCase())
  }
  return mapa
}

const bloco = (inicio: RegExp) => inicio.exec(css)?.[1] ?? ''
const CLARO = declaradas(bloco(/@theme \{([^}]*)\}/))
const ESCURO = declaradas(bloco(/\[data-tema='escuro'\] \{([^}]*)\}/))

/** as cores de um tema: o escuro troca só as que declara */
const cores = (tema: Tema) => (tema === 'claro' ? CLARO : new Map([...CLARO, ...ESCURO]))

function cor(tema: Tema, nome: string): string {
  const valor = cores(tema).get(nome)
  if (!valor) throw new Error(`a cor ${nome} não está no tema`)
  return valor
}

function canais(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]
}

function luminancia(hex: string): number {
  const [r, g, b] = canais(hex).map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  ) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contraste(a: string, b: string): number {
  const [clara, escura] = [luminancia(a), luminancia(b)].sort((x, y) => y - x) as [number, number]
  return (clara + 0.05) / (escura + 0.05)
}

function matizESaturacao(hex: string): { matiz: number; saturacao: number } {
  const [r, g, b] = canais(hex)
  const maior = Math.max(r, g, b)
  const menor = Math.min(r, g, b)
  const delta = maior - menor
  const luz = (maior + menor) / 2
  const saturacao = delta === 0 ? 0 : delta / (1 - Math.abs(2 * luz - 1))
  let matiz = 0
  if (delta !== 0) {
    if (maior === r) matiz = 60 * (((g - b) / delta) % 6)
    else if (maior === g) matiz = 60 * ((b - r) / delta + 2)
    else matiz = 60 * ((r - g) / delta + 4)
  }
  return { matiz: (matiz + 360) % 360, saturacao }
}

const TEXTO: [string, string][] = [
  ['tinta', 'fundo'],
  ['tinta', 'papel'],
  ['tinta', 'alerta-fundo'],
  ['tinta', 'marca-clara'],
  ['tinta-2', 'fundo'],
  ['tinta-2', 'papel'],
  ['marca', 'fundo'],
  ['marca', 'papel'],
  ['papel', 'marca'],
  ['faixa-tinta', 'faixa'],
  ['faixa-tinta-2', 'faixa'],
  ['acao-tinta', 'acao'],
  ['acao-tinta', 'faixa-tinta'],
]
/** bordas de campo, barras, marcas e anel de foco */
const GRAFICO: [string, string][] = [
  ['borda', 'papel'],
  ['borda', 'fundo'],
  ['marca', 'marca-clara'],
  ['alerta', 'papel'],
  ['alerta', 'fundo'],
  ['alerta', 'alerta-fundo'],
  ['periodo', 'papel'],
  ['periodo', 'fundo'],
]

describe('tema (site/DESIGN.md)', () => {
  it('a paleta, os tamanhos e os raios padrão do Tailwind saem inteiros', () => {
    for (const grupo of ['color', 'text', 'radius', 'shadow']) {
      expect(css).toContain(`--${grupo}-*: initial;`)
    }
  })

  it('tem as cores da spec nos dois temas', () => {
    expect(cor('claro', 'fundo')).toBe('#f2f6f7')
    expect(cor('claro', 'marca')).toBe('#0d5869')
    expect(cor('claro', 'alerta')).toBe('#c26a0a')
    expect(cor('escuro', 'fundo')).toBe('#0e181c')
    expect(cor('escuro', 'marca')).toBe('#73c3d3')
    expect(cor('escuro', 'alerta')).toBe('#f2a65a')
  })

  it('o escuro só troca cores que existem no claro', () => {
    expect(ESCURO.size).toBeGreaterThan(0)
    for (const nome of ESCURO.keys()) expect(CLARO.has(nome), nome).toBe(true)
  })

  it('o escuro vale só na tela: a impressão sai no claro', () => {
    expect(css).toMatch(/@media screen \{\s*\[data-tema='escuro'\]/)
  })

  it.each(TEMAS)('nenhuma cor do tema %s é vermelha', (tema) => {
    for (const [nome, valor] of cores(tema)) {
      const { matiz, saturacao } = matizESaturacao(valor)
      const vermelha = saturacao > 0.3 && (matiz < 15 || matiz >= 345)
      expect(vermelha, `${nome}: ${valor}`).toBe(false)
    }
  })

  describe.each(TEMAS)('contraste no tema %s', (tema) => {
    it.each(TEXTO)('texto %s sobre %s: AA (4,5:1)', (texto, fundo) => {
      expect(contraste(cor(tema, texto), cor(tema, fundo))).toBeGreaterThanOrEqual(4.5)
    })

    it.each(GRAFICO)('borda ou marca %s sobre %s: 3:1', (marca, fundo) => {
      expect(contraste(cor(tema, marca), cor(tema, fundo))).toBeGreaterThanOrEqual(3)
    })
  })

  it('nenhuma classe ou cor vermelha no código', () => {
    for (const arquivo of arquivosDoCodigo()) {
      const conteudo = readFileSync(arquivo, 'utf-8')
      expect(conteudo, arquivo).not.toMatch(
        /\b(?:text|bg|border|fill|stroke|outline|ring|decoration|from|via|to)-(?:red|rose|pink)-\d/,
      )
      expect(conteudo, arquivo).not.toMatch(/#(?:f00|ff0000)\b|:\s*red\b|['"]red['"]/i)
    }
  })

  it('cor só nos tokens, e nada do visual antigo', () => {
    for (const arquivo of arquivosDoCodigo()) {
      const conteudo = readFileSync(arquivo, 'utf-8')
      if (!arquivo.endsWith('index.css')) {
        expect(conteudo, arquivo).not.toMatch(/#[0-9a-f]{6}\b|\brgba?\(/i)
      }
      expect(conteudo, arquivo).not.toMatch(/DM Sans|Geist|@observablehq/i)
      expect(conteudo, arquivo).not.toMatch(
        /\b(?:graphite|bone|ash|hairline|snow-white|void-canvas|slate|smoke)\b/,
      )
    }
  })
})
