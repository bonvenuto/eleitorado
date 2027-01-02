{{ config(severity='warn') }}

-- Categoria da cota da Câmara que some (ou quase) de um ano para o outro: aviso no log, sem bloquear
-- a publicação. O arquivo de 2026 chegou incompleto por semanas, sem as passagens SIGEPA (27% das
-- linhas de 2025). A comparação com a carga anterior (alerta_fonte_reduzida) não vê um arquivo que
-- já começa incompleto.
-- Limites medidos em 2008-2026: peso de 0,2% das linhas no ano anterior e queda de 90% no peso só
-- acusam trocas reais de categoria. O ano precisa de 1.000 linhas para não acusar todo janeiro.
-- Não pega perda parcial: se a categoria veio em alguns meses e parou, o peso do ano cai menos.
-- Só os dois anos mais recentes: trocas antigas de categoria não interessam mais.
with contagem as (
    select ano, categoria, count(*) as linhas
    from {{ ref('stg_camara__ceap') }}
    where ano is not null and categoria is not null
    group by ano, categoria
),

pesos as (
    select
        *,
        sum(linhas) over (partition by ano) as linhas_ano,
        linhas / sum(linhas) over (partition by ano) as peso
    from contagem
),

anos as (
    select distinct ano, linhas_ano from pesos
)

select
    a.ano,
    antes.categoria,
    antes.linhas as linhas_ano_anterior,
    coalesce(agora.linhas, 0) as linhas_ano
from anos as a
join pesos as antes on antes.ano = a.ano - 1
left join pesos as agora on agora.ano = a.ano and agora.categoria = antes.categoria
where a.ano >= year(current_date) - 1
    and a.linhas_ano >= 1000
    and antes.peso >= 0.002
    and coalesce(agora.peso, 0) < 0.1 * antes.peso
