-- Índice dos casos de cada aba (`casos/indice-<aba>.json`) e detalhe em 256 blocos pelos 2 primeiros
-- caracteres do `caso_id` (`casos/detalhe/<xx>.json`); spec dos alertas por caso, seção 4.2.
-- O índice é em colunas, com tipos, parlamentares, órgãos e empresas em listas à parte e
-- citados pela posição: por extenso, passaria do limite de 2 MB. Sai sempre, mesmo sem caso nenhum.
with abas as (
    select unnest(['parlamentares', 'orgaos']) as aba
),

casos as (
    select
        *,
        -- autor sem parlamentar identificado só tem o nome
        coalesce(parlamentar_id, 'nome:' || parlamentar_nome) as chave_parlamentar,
        concat(cnpj_raiz, '|', empresa_nome) as chave_empresa,
        if(cnpj_raiz_2 is null, null, concat(cnpj_raiz_2, '|', empresa_nome_2)) as chave_empresa_2
    from {{ ref('site_casos') }}
),

tipos as (
    select
        aba, tipo, row_number() over (partition by aba order by tipo) - 1 as posicao
    from casos
    group by aba, tipo
),

parlamentares as (
    select
        aba,
        chave_parlamentar,
        any_value(parlamentar_id) as parlamentar_id,
        any_value(parlamentar_nome) as nome,
        any_value(casa) as casa,
        any_value(partido) as partido,
        any_value(uf) as uf,
        row_number() over (partition by aba order by chave_parlamentar) - 1 as posicao
    from casos
    where chave_parlamentar is not null
    group by aba, chave_parlamentar
),

orgaos as (
    select
        aba,
        orgao_nome,
        row_number() over (partition by aba order by orgao_nome) - 1 as posicao
    from casos
    where orgao_nome is not null
    group by aba, orgao_nome
),

empresas as (
    select
        aba,
        chave,
        any_value(raiz) as raiz,
        any_value(nome) as nome,
        row_number() over (partition by aba order by chave) - 1 as posicao
    from (
        select aba, chave_empresa as chave, cnpj_raiz as raiz, empresa_nome as nome from casos
        union all
        select aba, chave_empresa_2, cnpj_raiz_2, empresa_nome_2 from casos
        where chave_empresa_2 is not null
    )
    group by aba, chave
),

listas_tipos as (
    select aba, list(tipo order by posicao) as itens from tipos group by aba
),

listas_parlamentares as (
    select
        aba,
        list(
            {
                'parlamentar_id': parlamentar_id, 'nome': nome, 'casa': casa, 'partido': partido,
                'uf': uf
            }
            order by posicao
        ) as itens
    from parlamentares
    group by aba
),

listas_orgaos as (
    select aba, list(orgao_nome order by posicao) as itens from orgaos group by aba
),

listas_empresas as (
    select aba, list({'raiz': raiz, 'nome': nome} order by posicao) as itens
    from empresas
    group by aba
),

{%- set ordem = site_ordem_casos() %}

colunas as (
    select
        c.aba,
        count(*) as total,
        {
            'caso_id': list(c.caso_id order by {{ ordem }}),
            'tipo': list(t.posicao order by {{ ordem }}),
            'parlamentar': list(p.posicao order by {{ ordem }}),
            'orgao': list(o.posicao order by {{ ordem }}),
            'empresa': list(e1.posicao order by {{ ordem }}),
            'empresa_2': list(e2.posicao order by {{ ordem }}),
            'documentos': list(c.documentos order by {{ ordem }}),
            'sancoes': list(c.sancoes order by {{ ordem }}),
            'valor': list(c.valor order by {{ ordem }}),
            'data': list(c.data order by {{ ordem }}),
            'fraca': list(c.fraca order by {{ ordem }})
        } as casos
    from casos as c
    join tipos as t on t.aba = c.aba and t.tipo = c.tipo
    left join parlamentares as p on p.aba = c.aba and p.chave_parlamentar = c.chave_parlamentar
    left join orgaos as o on o.aba = c.aba and o.orgao_nome = c.orgao_nome
    left join empresas as e1 on e1.aba = c.aba and e1.chave = c.chave_empresa
    left join empresas as e2 on e2.aba = c.aba and e2.chave = c.chave_empresa_2
    group by c.aba
),

indices as (
    select
        'casos/indice-' || a.aba || '.json' as caminho,
        to_json({
            'esquema': 1,
            'aba': a.aba,
            'total': coalesce(c.total, 0),
            'tipos': coalesce(lt.itens, []),
            'parlamentares': coalesce(lp.itens, []),
            'orgaos': coalesce(lo.itens, []),
            'empresas': coalesce(le.itens, []),
            'casos': coalesce(
                c.casos,
                {
                    'caso_id': [], 'tipo': [], 'parlamentar': [], 'orgao': [], 'empresa': [],
                    'empresa_2': [], 'documentos': [], 'sancoes': [], 'valor': [], 'data': [],
                    'fraca': []
                }
            )
        })::varchar as conteudo
    from abas as a
    left join colunas as c on c.aba = a.aba
    left join listas_tipos as lt on lt.aba = a.aba
    left join listas_parlamentares as lp on lp.aba = a.aba
    left join listas_orgaos as lo on lo.aba = a.aba
    left join listas_empresas as le on le.aba = a.aba
),

documentos as (
    select
        caso_id,
        documento_id,
        any_value(origem) as origem,
        max(data_fato) as data,
        max(valor) as valor,
        any_value(url_documento) as url,
        if(bool_or(correspondencia = 'forte'), 'forte', 'fraca') as correspondencia,
        min(periodo_inicio) as periodo_inicio,
        -- com sanção, a frase repetiria o que a lista de sanções já diz
        min(if(sancao_id is null, descricao, null)) as descricao,
        list({'alerta_id': alerta_id, 'sancao_id': sancao_id} order by alerta_id) as alertas
    from {{ ref('site_alertas') }}
    group by caso_id, documento_id
),

documentos_do_caso as (
    select
        caso_id,
        list(
            {
                'documento_id': documento_id, 'origem': origem, 'data': data, 'valor': valor,
                'url': url, 'correspondencia': correspondencia, 'periodo_inicio': periodo_inicio,
                'descricao': descricao, 'alertas': alertas
            }
            order by data desc nulls last, documento_id
        ) as itens
    from documentos
    group by caso_id
),

-- a mesma sanção pode ter versões diferentes (o fim mudou): vale a do documento mais recente
sancoes as (
    select
        caso_id,
        sancao_id,
        arg_max(
            {
                'sancao_id': sancao_id, 'cadastro': sancao_cadastro, 'categoria': sancao_categoria,
                'orgao': sancao_orgao, 'inicio': sancao_inicio, 'fim': sancao_fim,
                'alcance': sancao_alcance
            },
            (coalesce(data_fato, date '1900-01-01'), alerta_id)
        ) as sancao
    from {{ ref('site_alertas') }}
    where sancao_id is not null
    group by caso_id, sancao_id
),

sancoes_do_caso as (
    select
        caso_id,
        list(sancao order by sancao.inicio desc nulls last, sancao_id) as itens
    from sancoes
    group by caso_id
),

detalhes as (
    select
        'casos/detalhe/' || left(d.caso_id, 2) || '.json' as caminho,
        to_json({
            'esquema': 1,
            'bloco': left(d.caso_id, 2),
            'casos': map_from_entries(list(
                (d.caso_id, {'documentos': d.itens, 'sancoes': coalesce(s.itens, [])})
                order by d.caso_id
            ))
        })::varchar as conteudo
    from documentos_do_caso as d
    left join sancoes_do_caso as s on s.caso_id = d.caso_id
    group by left(d.caso_id, 2)
)

select caminho, conteudo from indices
union all
select caminho, conteudo from detalhes
