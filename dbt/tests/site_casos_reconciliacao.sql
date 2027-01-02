-- Agrupar não pode esconder nada (spec dos alertas por caso, seção 8): os pares alerta e sanção
-- lidos de volta do JSON do detalhe são exatamente os de `site_alertas`, cada um uma vez, e os
-- índices trazem todos os casos. Falha com cada diferença.
with blocos as (
    select unnest(json_extract(conteudo, '$.casos.*')) as caso
    from {{ ref('site_arquivos_casos') }}
    where caminho like 'casos/detalhe/%'
),

documentos as (
    select unnest(json_extract(caso, '$.documentos[*]')) as documento, caso from blocos
),

pares as (
    select
        unnest(json_extract(documento, '$.alertas[*]')) as par,
        documento ->> '$.documento_id' as documento_id,
        json_extract_string(caso, '$.sancoes[*].sancao_id') as sancoes
    from documentos
),

publicados as (
    select
        par ->> '$.alerta_id' as alerta_id,
        par ->> '$.sancao_id' as sancao_id,
        documento_id,
        sancoes
    from pares
),

esperados as (
    select alerta_id, sancao_id, documento_id from {{ ref('site_alertas') }}
),

indices as (
    select unnest(json_extract_string(conteudo, '$.casos.caso_id[*]')) as caso_id
    from {{ ref('site_arquivos_casos') }}
    where caminho like 'casos/indice-%'
)

(
    select 'falta no detalhe' as problema, alerta_id as id from (
        from esperados except all select alerta_id, sancao_id, documento_id from publicados
    )
)
union all
(
    select 'sobra no detalhe', alerta_id from (
        select alerta_id, sancao_id, documento_id from publicados except all from esperados
    )
)
union all
select 'sanção citada sem descrição', alerta_id
from publicados
where sancao_id is not null and not list_contains(sancoes, sancao_id)
union all
(
    select 'caso fora do índice', caso_id from (
        select caso_id from {{ ref('site_casos') }} except all from indices
    )
)
union all
(
    select 'caso a mais no índice', caso_id from (
        from indices except all select caso_id from {{ ref('site_casos') }}
    )
)
