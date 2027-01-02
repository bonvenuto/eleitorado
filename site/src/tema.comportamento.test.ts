import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mudarTema, temaAtual } from './tema'
import { SITE } from './teste/arquivos'

const script = readFileSync(path.join(SITE, 'public', 'tema.js'), 'utf-8')
/** o que o navegador faz ao abrir a página, antes de desenhar */
const abrirPagina = () => {
  delete document.documentElement.dataset.tema
  new Function(script)()
}

beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.tema
})
afterEach(() => {
  delete document.documentElement.dataset.tema
})

describe('tema claro e escuro', () => {
  it('o claro é o padrão, e abrir a página não grava nada', () => {
    abrirPagina()
    expect(temaAtual()).toBe('claro')
    expect(localStorage).toHaveLength(0)
  })

  it('o escuro é lembrado na próxima visita', () => {
    mudarTema('escuro')
    expect(temaAtual()).toBe('escuro')
    abrirPagina()
    expect(temaAtual()).toBe('escuro')
  })

  it('grava só a palavra "escuro", e voltar ao claro apaga', () => {
    mudarTema('escuro')
    expect({ ...localStorage }).toEqual({ tema: 'escuro' })
    mudarTema('claro')
    expect(temaAtual()).toBe('claro')
    expect(localStorage).toHaveLength(0)
  })

  it('valor estranho gravado: fica no claro', () => {
    localStorage.setItem('tema', '"><script>')
    abrirPagina()
    expect(temaAtual()).toBe('claro')
  })

  it('navegador que bloqueia a gravação: a página abre e o tema muda até recarregar', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new DOMException('bloqueado', 'SecurityError')
      },
      setItem: () => {
        throw new DOMException('bloqueado', 'SecurityError')
      },
    })
    expect(abrirPagina).not.toThrow()
    expect(() => mudarTema('escuro')).not.toThrow()
    expect(temaAtual()).toBe('escuro')
  })

  it('o script vem antes do código do site, num arquivo próprio (a CSP não aceita script no HTML)', () => {
    const html = readFileSync(path.join(SITE, 'index.html'), 'utf-8')
    const cabeca = html.slice(0, html.indexOf('</head>'))
    expect(cabeca).toMatch(/<script src="\/tema\.js"><\/script>/)
    expect(html).not.toMatch(/<script(?![^>]*\bsrc=)/)
  })
})
