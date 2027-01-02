import { describe, expect, it } from 'vitest'
import { fraseLegivel, nomeDoPartido, nomeLegivel } from './nomes'

describe('nomes em maiúsculas', () => {
  it.each([
    ['MINISTERIO DA SAUDE', 'Ministerio da Saude'],
    ['EMPRESA EXEMPLO LTDA', 'Empresa Exemplo Ltda'],
    ['LOCADORA MODELO LTDA-ME', 'Locadora Modelo Ltda-ME'],
    ['CONSTRUTORA MODELO LTDA.', 'Construtora Modelo Ltda.'],
    ['EMPREITEIRA MODELO SA', 'Empreiteira Modelo SA'],
    ['EMPREITEIRA MODELO S/A', 'Empreiteira Modelo S/A'],
    ['DIAGNOSTICOS EXEMPLO S.A.', 'Diagnosticos Exemplo S.A.'],
    ['ANA SA DO EXEMPLO', 'Ana Sá do Exemplo'],
    ['G&E CONSULTORIA', 'G&E Consultoria'],
    ['DNIT E IBAMA', 'DNIT e IBAMA'],
    ['UNIVERSIDADE FEDERAL MODELO - UFMOD', 'Universidade Federal Modelo - UFMOD'],
    ['CONSELHO REGIONAL DE EXEMPLO - RS', 'Conselho Regional de Exemplo - RS'],
    ['COLEGIO PEDRO II', 'Colegio Pedro II'],
    ['CLINICA DR. MODELO', 'Clinica Dr. Modelo'],
    ['JOAO D’EXEMPLO', 'Joao D’Exemplo'],
    ["JOAO D'EXEMPLO", "Joao D'Exemplo"],
    ['A EXEMPLO', 'A Exemplo'],
    ['DE EXEMPLO VEICULOS', 'De Exemplo Veiculos'],
    ['EMPRESA  COM   ESPACO ', 'Empresa com Espaco'],
    ['ÓTICA E CÂMERA', 'Ótica e Câmera'],
    ["EXEMPLO'S ENGENHARIA LTDA", "Exemplo's Engenharia Ltda"],
    ['CONSELHO DA 5A REGIAO', 'Conselho da 5a Regiao'],
    ['GOVERNO DO PARA', 'Governo do Para'],
    ['EQUIPAMENTOS PARA EXEMPLO', 'Equipamentos para Exemplo'],
    ['MODELO - LTDA', 'Modelo - Ltda'],
    ['COMISSAO DE EXEMPLO (CEX)', 'Comissao de Exemplo (CEX)'],
  ])('%s → %s', (original, esperado) => {
    expect(nomeLegivel(original)).toBe(esperado)
  })

  it('nome que já tem minúsculas fica como está', () => {
    expect(nomeLegivel('Ministério da SAÚDE - Unidades com vínculo')).toBe(
      'Ministério da SAÚDE - Unidades com vínculo',
    )
  })

  it('sem nome: vazio', () => {
    expect(nomeLegivel(null)).toBe('')
    expect(nomeLegivel('  ')).toBe('')
  })
})

describe('frases em maiúsculas', () => {
  it('só a primeira letra, sem o ponto do fim', () => {
    expect(fraseLegivel('DIVULGAÇÃO DA ATIVIDADE PARLAMENTAR.')).toBe(
      'Divulgação da atividade parlamentar',
    )
    expect(fraseLegivel('TELEFONIA ,CORREIOS')).toBe('Telefonia, correios')
    expect(fraseLegivel('SERVIÇO FORA DO DISTRITO FEDERAL.')).toBe(
      'Serviço fora do Distrito Federal',
    )
  })

  it('frase que já tem minúsculas só perde o ponto', () => {
    expect(fraseLegivel('Passagens aéreas da CGU.')).toBe('Passagens aéreas da CGU')
  })
})

describe('partido', () => {
  it('sigla fica; nome escrito por extenso perde as maiúsculas', () => {
    expect(nomeDoPartido('PSD')).toBe('PSD')
    expect(nomeDoPartido('PCdoB')).toBe('PCdoB')
    expect(nomeDoPartido('REPUBLICANOS')).toBe('Republicanos')
    expect(nomeDoPartido('UNIÃO')).toBe('União')
  })
})
