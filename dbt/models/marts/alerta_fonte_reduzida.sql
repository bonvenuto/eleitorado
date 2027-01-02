-- Carga com pelo menos 10% menos linhas que a carga anterior: a fonte encolheu (ou foi
-- reprocessada). Recursos por competência comparam a mesma competência; snapshots comparam com o
-- snapshot anterior do recurso. É um indício para investigar: os originais das duas versões
-- ficam arquivados no bucket.
-- Entram também as cargas que o coletor recusou (status `recusada`): a comparação é sempre com a
-- última carga que valeu, e a mesma recusa repetida a cada dia aparece uma vez só.
with cargas as (
    select
        c.coleta_id,
        c.recurso_id,
        c.competencia,
        c.finalizada_em,
        c.linhas,
        c.sha256_conteudo,
        c.status = 'recusada' as carga_recusada,
        if(f.publicacao = 'snapshot', c.recurso_id, concat(c.recurso_id, '|', c.competencia))
            as serie
    from {{ ref('stg_meta__coletas') }} as c
    left join {{ ref('stg_meta__fontes') }} as f
        on f.recurso_id = c.recurso_id
    where c.destino = 'raw' and c.status in ('carregada', 'recusada')
        and c.linhas is not null
),

comparadas as (
    select
        *,
        last_value(if(carga_recusada, null, linhas) ignore nulls) over janela as linhas_antes,
        last_value(if(carga_recusada, null, coleta_id) ignore nulls) over janela
            as coleta_id_antes
    from cargas
    window janela as (
        partition by serie
        order by finalizada_em
        rows between unbounded preceding and 1 preceding
    )
)

select
    md5(concat('fonte_reduzida|', coleta_id)) as alerta_id,
    recurso_id,
    competencia,
    coleta_id,
    coleta_id_antes,
    finalizada_em as coletada_em,
    linhas_antes,
    linhas as linhas_depois,
    round(100.0 * (linhas - linhas_antes) / linhas_antes, 1) as variacao_pct,
    carga_recusada,
    'Carga com pelo menos 10% menos linhas que a carga anterior da mesma série' as regra
from comparadas
where linhas_antes > 0 and linhas <= 0.9 * linhas_antes
qualify not carga_recusada
    or row_number() over (
        partition by serie, coleta_id_antes, carga_recusada, sha256_conteudo
        order by finalizada_em
    ) = 1
