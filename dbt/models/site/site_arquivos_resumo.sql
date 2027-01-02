-- `resumo.json` (spec do site, seção 4.2): números da capa, tipos de alerta com o texto do seed e a
-- quantidade, os 20 alertas mais recentes de correspondência forte, os 10 casos mais recentes da
-- aba de parlamentares, a cota e as emendas por ano, a situação das fontes e as fontes que
-- encolheram. É o único arquivo com `gerado_em`.
with casos_por_tipo as (
    select tipo, count(*) as casos, sum(documentos)::bigint as documentos
    from {{ ref('site_casos') }}
    group by tipo
),

tipos as (
    select
        t.tipo,
        t.titulo,
        t.explicacao,
        t.cautela,
        t.ordem,
        count(a.alerta_id) as quantidade,
        coalesce(any_value(c.casos), 0) as casos,
        coalesce(any_value(c.documentos), 0) as documentos,
        min(a.regra) as regra
    from {{ ref('site_alerta_tipos') }} as t
    left join {{ ref('site_alertas') }} as a on a.tipo = t.tipo
    left join casos_por_tipo as c on c.tipo = t.tipo
    group by t.tipo, t.titulo, t.explicacao, t.cautela, t.ordem
),

recentes as (
    select *
    from {{ ref('site_alertas') }}
    where correspondencia = 'forte' and data_fato <= current_date
    order by {{ site_ordem_alertas() }}
    limit 20
),

casos_recentes as (
    select *
    from {{ ref('site_casos') }}
    where aba = 'parlamentares' and not fraca and data is not null
    order by {{ site_ordem_casos() }}
    limit 10
),

-- De 2016 ao ano em curso, sem buraco: antes disso as emendas têm quase nada, e ano futuro é erro
-- de digitação na fonte.
por_ano as (
    select
        a.ano::integer as ano,
        coalesce(c.valor, 0) as cota,
        coalesce(e.valor, 0) as emendas
    from range(2016, year({{ site_hoje() }}) + 1) as a (ano)
    left join (
        select ano, sum(valor) as valor from {{ ref('site_cota') }} group by ano
    ) as c on c.ano = a.ano
    left join (
        select ano, sum(pago) as valor from {{ ref('site_emendas') }} group by ano
    ) as e on e.ano = a.ano
),

-- Sem série por ano: a partir de 2021 o valor passa a vir do PNCP, e os anos não se comparam (spec
-- do redesenho, seção 5.1). 2013 é o início da coleta do Portal da Transparência.
contratos as (
    select
        2013 as desde,
        coalesce(sum(contratos), 0)::bigint as quantidade,
        count(distinct cnpj_raiz) as empresas
    from {{ ref('site_contratos') }}
)

select
    'resumo.json' as caminho,
    to_json({
        'esquema': 1,
        'gerado_em': {{ site_instante('now()') }},
        'dados_ate': {
            'cota': (select max(data_competencia) from {{ ref('fct_despesa_cota_parlamentar') }}),
            'emendas': (
                select max(data_documento) from {{ ref('fct_emenda_pagamento') }}
                where data_documento <= current_date
            ),
            'contratos': (
                select max(data_assinatura) from {{ ref('fct_contrato_federal') }}
                where data_assinatura <= current_date
            ),
            'receita': (select max(competencia_receita) from {{ ref('dim_empresa') }})
        },
        'totais': {
            'cota': (select coalesce(sum(valor), 0) from {{ ref('site_cota') }}),
            'emendas_pago': (select coalesce(sum(pago), 0) from {{ ref('site_emendas') }}),
            'contratos': (select coalesce(sum(valor), 0) from {{ ref('site_contratos') }}),
            'parlamentares': (select count(*) from {{ ref('dim_parlamentar') }}),
            'empresas': (select count(*) from {{ ref('dim_empresa') }})
        },
        'alerta_tipos': (
            select coalesce(
                list(
                    {
                        'tipo': tipo, 'titulo': titulo, 'explicacao': explicacao,
                        'cautela': cautela, 'ordem': ordem, 'quantidade': quantidade,
                        'casos': casos, 'documentos': documentos, 'regra': regra
                    }
                    order by ordem
                ),
                []
            )
            from tipos
        ),
        'alertas_recentes': (
            select coalesce(list({{ site_alerta_json() }} order by {{ site_ordem_alertas() }}), [])
            from recentes
        ),
        'casos_recentes': (
            select coalesce(list({{ site_caso_json() }} order by {{ site_ordem_casos() }}), [])
            from casos_recentes
        ),
        'series': {
            'cota': (select list({'ano': ano, 'valor': cota} order by ano) from por_ano),
            'emendas': (select list({'ano': ano, 'valor': emendas} order by ano) from por_ano),
            'contratos': (
                select {'desde': desde, 'quantidade': quantidade, 'empresas': empresas}
                from contratos
            )
        },
        'fontes': (
            select coalesce(
                list(
                    {
                        'recurso_id': recurso_id,
                        'cadencia': cadencia_corrente,
                        'ultimo_sucesso': {{ site_instante('ultimo_sucesso') }},
                        'status': status_ultima_coleta,
                        'atraso_horas': atraso_horas,
                        'situacao': case
                            when atraso_horas is null or atraso_horas >= limite_erro_horas
                                then 'erro'
                            when atraso_horas >= limite_aviso_horas then 'aviso'
                            else 'ok'
                        end
                    }
                    order by recurso_id
                ),
                []
            )
            from {{ ref('monitor_fontes') }}
        ),
        'fontes_reduzidas': (
            select coalesce(
                list(
                    {
                        'recurso_id': recurso_id,
                        'competencia': competencia,
                        'coletada_em': {{ site_instante('coletada_em') }},
                        'linhas_antes': linhas_antes,
                        'linhas_depois': linhas_depois,
                        'variacao_pct': variacao_pct,
                        'recusada': carga_recusada
                    }
                    order by coletada_em desc, recurso_id
                ),
                []
            )
            from {{ ref('alerta_fonte_reduzida') }}
        )
    })::varchar as conteudo,
    (
        select string_agg(caso_id, ' ' order by {{ site_ordem_casos() }}) from casos_recentes
    ) as casos_recentes,
    (
        select string_agg(concat_ws(' ', tipo, quantidade, documentos, casos), ', ' order by ordem)
        from tipos
    ) as totais_por_tipo,
    (
        select string_agg(
            concat_ws(' ', ano, cota::double::bigint, emendas::double::bigint), ', ' order by ano
        )
        from por_ano
    ) as series_por_ano,
    (select concat_ws(' ', desde, quantidade, empresas) from contratos) as series_contratos
