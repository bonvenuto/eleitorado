-- Os alertas de fatos num formato comum para o site (spec do site, seção 4.3) e o caso de cada um
-- (spec dos alertas por caso, seção 3): os alertas do mesmo tipo, com a mesma empresa e a mesma
-- contraparte (parlamentar, autor da emenda ou órgão). Correspondência `fraca`: sanção casada só
-- pela raiz do CNPJ (outra filial) e senador sócio só pelo nome. `alerta_fonte_reduzida` fica de
-- fora: é sobre os dados, não sobre parlamentar ou empresa.
with alertas as (
    select
        alerta_id,
        'cota_fornecedor_sancionado' as tipo,
        'cota' as origem,
        despesa_id as documento_id,
        data_emissao as data_fato,
        valor_reembolsado as valor,
        parlamentar_id,
        nome_beneficiario as parlamentar_nome,
        cast(null as varchar) as autor_codigo,
        cast(null as varchar) as orgao_nome,
        {{ cnpj_raiz('fornecedor_documento') }} as cnpj_raiz,
        fornecedor_nome as empresa_nome,
        cast(null as varchar) as cnpj_raiz_2,
        cast(null as varchar) as empresa_nome_2,
        fornecedor_documento as empresa_documento,
        {{ site_sancao("'Despesa de cota com fornecedor'") }} as descricao,
        if(tipo_correspondencia = 'cnpj_raiz', 'fraca', 'forte') as correspondencia,
        regra,
        {{ site_colunas_sancao() }},
        cast(null as date) as periodo_inicio
    from {{ ref('alerta_cota_fornecedor_sancionado') }}

    union all
    select
        alerta_id,
        'cota_documento_invalido',
        'cota',
        despesa_id,
        data_emissao,
        valor_reembolsado,
        parlamentar_id,
        nome_beneficiario,
        null,
        null,
        null,
        fornecedor_nome,
        null,
        null,
        documento_publicado,
        concat(
            'Despesa de cota com documento de fornecedor inválido (',
            if(motivo = 'tamanho', 'tamanho', 'dígito verificador'), ')'
        ),
        'forte',
        regra,
        {{ site_sem_sancao() }},
        null
    from {{ ref('alerta_cota_documento_invalido') }}

    union all
    select
        alerta_id,
        'emenda_favorecido_sancionado',
        'emenda',
        pagamento_linha_id,
        data_documento,
        valor_pago,
        null,
        null,
        autor_codigo,
        null,
        {{ cnpj_raiz('favorecido_documento') }},
        favorecido_nome,
        null,
        null,
        favorecido_documento,
        {{ site_sancao("fase_despesa || ' de emenda a favorecido'") }},
        if(tipo_correspondencia = 'cnpj_raiz', 'fraca', 'forte'),
        regra,
        {{ site_colunas_sancao() }},
        null
    from {{ ref('alerta_emenda_favorecido_sancionado') }}

    union all
    select
        alerta_id,
        'contrato_fornecedor_sancionado',
        'contrato',
        contrato_id,
        data_assinatura,
        valor_final,
        null,
        null,
        null,
        orgao_nome,
        {{ cnpj_raiz('fornecedor_documento') }},
        fornecedor_nome,
        null,
        null,
        fornecedor_documento,
        {{ site_sancao("concat('Contrato', ' de ' || orgao_nome, ' com fornecedor')") }},
        if(tipo_correspondencia = 'cnpj_raiz', 'fraca', 'forte'),
        regra,
        {{ site_colunas_sancao() }},
        null
    from {{ ref('alerta_contrato_fornecedor_sancionado') }}

    union all
    select
        alerta_id,
        'licitacao_vencedor_sancionado',
        'licitacao',
        licitacao_id,
        data_licitacao,
        null,
        null,
        null,
        null,
        orgao_nome,
        {{ cnpj_raiz('participante_documento') }},
        participante_nome,
        null,
        null,
        participante_documento,
        {{ site_sancao("concat('Vencedor de licitação', ' de ' || orgao_nome)") }},
        if(tipo_correspondencia = 'cnpj_raiz', 'fraca', 'forte'),
        regra,
        {{ site_colunas_sancao() }},
        null
    from {{ ref('alerta_licitacao_vencedor_sancionado') }}

    union all
    select
        alerta_id,
        'pagamento_empresa_irregular',
        origem,
        fato_id,
        data_fato,
        valor,
        parlamentar_id,
        null,
        null,
        null,
        {{ cnpj_raiz('cnpj') }},
        razao_social,
        null,
        null,
        cnpj,
        concat(
            {{ site_origem('origem') }}, ' com empresa ', lower(situacao), ' na Receita desde ',
            {{ site_data('data_situacao') }}
        ),
        'forte',
        regra,
        {{ site_sem_sancao() }},
        data_situacao
    from {{ ref('alerta_pagamento_empresa_irregular') }}

    union all
    select
        alerta_id,
        'empresa_recem_aberta',
        origem,
        fato_id,
        data_fato,
        valor,
        parlamentar_id,
        null,
        null,
        null,
        {{ cnpj_raiz('cnpj') }},
        razao_social,
        null,
        null,
        cnpj,
        if(
            tipo = 'fato_antes_da_abertura',
            concat(
                {{ site_origem('origem') }}, ' anterior à abertura da empresa (',
                {{ site_data('data_abertura') }}, ')'
            ),
            concat(
                {{ site_origem('origem') }}, ' com empresa aberta ', dias_desde_a_abertura,
                ' dias antes'
            )
        ),
        'forte',
        regra,
        {{ site_sem_sancao() }},
        data_abertura
    from {{ ref('alerta_empresa_recem_aberta') }}

    union all
    select
        alerta_id,
        'licitacao_socios_em_comum',
        'licitacao',
        licitacao_id,
        data_licitacao,
        null,
        null,
        null,
        null,
        orgao_nome,
        participante_a_cnpj_raiz,
        participante_a_nome,
        participante_b_cnpj_raiz,
        participante_b_nome,
        null,
        concat(
            'Participantes da mesma licitação', ' de ' || orgao_nome, ' com ',
            coalesce(socios_pessoa_fisica, 0) + coalesce(socios_empresa, 0), ' sócio(s) em comum'
        ),
        'forte',
        regra,
        {{ site_sem_sancao() }},
        null
    from {{ ref('alerta_licitacao_socios_em_comum') }}

    union all
    select
        alerta_id,
        'parlamentar_socio_fornecedor',
        'sociedade',
        alerta_id,
        data_entrada,
        null,
        parlamentar_id,
        parlamentar_nome,
        null,
        null,
        cnpj_raiz,
        razao_social,
        null,
        null,
        cnpj_raiz,
        concat('Parlamentar sócio da empresa', ' desde ' || {{ site_data('data_entrada') }}),
        if(correspondencia = 'só nome', 'fraca', 'forte'),
        regra,
        {{ site_sem_sancao() }},
        null
    from {{ ref('alerta_parlamentar_socio_fornecedor') }}
),

-- o que os alertas não trazem: a nota e o beneficiário da cota, o autor da emenda, o órgão
despesas as (
    select
        despesa_id,
        nome_beneficiario,
        -- só o endereço oficial da Câmara (o Senado não publica a nota)
        if(starts_with(url_documento, 'https://www.camara.leg.br/'), url_documento, null) as url
    from {{ ref('fct_despesa_cota_parlamentar') }}
    where despesa_id in (select documento_id from alertas where origem = 'cota')
),

pagamentos as (
    select pagamento_linha_id, autor_codigo
    from {{ ref('fct_emenda_pagamento') }}
    where pagamento_linha_id in (select documento_id from alertas where origem = 'emenda')
),

contratos as (
    select contrato_id, orgao_nome
    from {{ ref('fct_contrato_federal') }}
    where contrato_id in (select documento_id from alertas where origem = 'contrato')
),

completos as (
    select
        a.alerta_id,
        a.tipo,
        a.origem,
        a.documento_id,
        a.data_fato,
        cast(a.valor as decimal(38, 2)) as valor,
        coalesce(a.parlamentar_id, au.parlamentar_id) as parlamentar_id,
        coalesce(a.parlamentar_nome, au.autor_nome, d.nome_beneficiario) as nome_no_fato,
        coalesce(a.autor_codigo, pg.autor_codigo) as autor_codigo,
        coalesce(a.orgao_nome, c.orgao_nome) as orgao_nome,
        a.* exclude (
            alerta_id, tipo, origem, documento_id, data_fato, valor, parlamentar_id,
            parlamentar_nome, autor_codigo, orgao_nome
        ),
        case
            when a.origem = 'cota' then d.url
            when a.origem = 'contrato' then {{ site_url_pncp('a.documento_id') }}
        end as url_documento
    from alertas as a
    left join despesas as d on a.origem = 'cota' and d.despesa_id = a.documento_id
    left join pagamentos as pg on a.origem = 'emenda' and pg.pagamento_linha_id = a.documento_id
    left join contratos as c on a.origem = 'contrato' and c.contrato_id = a.documento_id
    left join {{ ref('dim_autor_emenda') }} as au
        on au.autor_codigo = coalesce(a.autor_codigo, pg.autor_codigo)
)

select
    a.alerta_id,
    a.tipo,
    a.data_fato,
    a.valor,
    a.parlamentar_id,
    coalesce(a.nome_no_fato, p.nome) as parlamentar_nome,
    a.cnpj_raiz,
    a.empresa_nome,
    a.cnpj_raiz_2,
    a.empresa_nome_2,
    a.descricao,
    a.correspondencia,
    a.regra,
    {{ site_caso_id() }} as caso_id,
    if(a.origem in ('contrato', 'licitacao'), 'orgaos', 'parlamentares') as aba,
    a.origem,
    a.documento_id,
    a.url_documento,
    a.autor_codigo,
    a.orgao_nome,
    a.sancao_id,
    a.sancao_cadastro,
    a.sancao_categoria,
    a.sancao_alcance,
    a.sancao_orgao,
    a.sancao_inicio,
    a.sancao_fim,
    a.periodo_inicio
from completos as a
left join {{ ref('dim_parlamentar') }} as p on p.parlamentar_id = a.parlamentar_id
