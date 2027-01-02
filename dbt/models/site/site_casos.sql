-- Um caso por linha (spec dos alertas por caso, seções 3 e 4.1): os documentos do mesmo tipo, com a
-- mesma empresa e a mesma contraparte. Um documento tem um alerta por sanção, então o valor e a
-- quantidade saem de uma linha por documento, nunca por alerta.
with por_documento as (
    select
        caso_id,
        documento_id,
        max(valor) as valor,
        max(data_fato) as data_fato,
        count(*) as alertas
    from {{ ref('site_alertas') }}
    group by caso_id, documento_id
),

totais as (
    select
        caso_id,
        count(*) as documentos,
        sum(valor) as valor,
        -- data futura é erro de digitação na fonte: não pode levar o caso ao topo da lista
        max(data_fato) filter (where data_fato <= current_date) as data,
        sum(alertas) as alertas
    from por_documento
    group by caso_id
),

-- no par de concorrentes, a empresa de menor raiz vem primeiro, como no `caso_id`
empresas as (
    select
        * replace (
            if(cnpj_raiz_2 < cnpj_raiz, cnpj_raiz_2, cnpj_raiz) as cnpj_raiz,
            if(cnpj_raiz_2 < cnpj_raiz, empresa_nome_2, empresa_nome) as empresa_nome,
            if(cnpj_raiz_2 < cnpj_raiz, cnpj_raiz, cnpj_raiz_2) as cnpj_raiz_2,
            if(cnpj_raiz_2 < cnpj_raiz, empresa_nome, empresa_nome_2) as empresa_nome_2
        ),
        -- desempate pelo alerta_id: a mesma entrada dá sempre o mesmo arquivo
        (coalesce(data_fato, date '1900-01-01'), alerta_id) as recencia
    from {{ ref('site_alertas') }}
),

descricoes as (
    select
        caso_id,
        any_value(aba) as aba,
        any_value(tipo) as tipo,
        any_value(parlamentar_id) as parlamentar_id,
        arg_max(parlamentar_nome, recencia) as parlamentar_nome,
        arg_max(orgao_nome, recencia) as orgao_nome,
        any_value(cnpj_raiz) as cnpj_raiz,
        arg_max(empresa_nome, recencia) as empresa_nome,
        any_value(cnpj_raiz_2) as cnpj_raiz_2,
        arg_max(empresa_nome_2, recencia) as empresa_nome_2,
        count(distinct sancao_id) as sancoes,
        bool_or(correspondencia = 'fraca') as fraca
    from empresas
    group by caso_id
)

select
    d.caso_id,
    d.aba,
    d.tipo,
    d.parlamentar_id,
    coalesce(p.nome, d.parlamentar_nome) as parlamentar_nome,
    p.casa,
    p.partido_sigla as partido,
    p.uf_sigla as uf,
    if(d.aba = 'orgaos', d.orgao_nome, null) as orgao_nome,
    d.cnpj_raiz,
    coalesce(e1.razao_social, d.empresa_nome) as empresa_nome,
    d.cnpj_raiz_2,
    coalesce(e2.razao_social, d.empresa_nome_2) as empresa_nome_2,
    t.documentos,
    d.sancoes,
    cast(t.valor as decimal(38, 2)) as valor,
    t.data,
    d.fraca,
    cast(t.alertas as bigint) as alertas
from descricoes as d
join totais as t on t.caso_id = d.caso_id
left join {{ ref('dim_parlamentar') }} as p on p.parlamentar_id = d.parlamentar_id
left join {{ ref('dim_empresa') }} as e1 on e1.cnpj_raiz = d.cnpj_raiz
left join {{ ref('dim_empresa') }} as e2 on e2.cnpj_raiz = d.cnpj_raiz_2
