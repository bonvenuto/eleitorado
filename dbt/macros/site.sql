{#- Arquivos do site público (spec do site, seção 4). -#}

{#- Um alerta no formato comum do site (seção 4.3), a partir de uma linha de `site_alertas`. -#}
{% macro site_alerta_json() -%}
{
    'alerta_id': alerta_id,
    'tipo': tipo,
    'data': data_fato,
    'valor': valor,
    'parlamentar_id': parlamentar_id,
    'parlamentar_nome': parlamentar_nome,
    'cnpj_raiz': cnpj_raiz,
    'empresa_nome': empresa_nome,
    'cnpj_raiz_2': cnpj_raiz_2,
    'empresa_nome_2': empresa_nome_2,
    'descricao': descricao,
    'correspondencia': correspondencia,
    'regra': regra
}
{%- endmacro %}

{#- Ordem dos alertas em todas as listas do site: do mais recente ao mais antigo. -#}
{% macro site_ordem_alertas() -%}
data_fato desc nulls last, alerta_id
{%- endmacro %}

{% macro site_data(coluna) -%}
strftime({{ coluna }}, '%d/%m/%Y')
{%- endmacro %}

{#- Data de hoje; é uma macro para os testes unitários a fixarem. -#}
{% macro site_hoje() -%}
current_date
{%- endmacro %}

{#- Instante em UTC no formato ISO 8601 (`2026-10-07T10:00:00Z`). -#}
{% macro site_instante(coluna) -%}
strftime({{ coluna }} at time zone 'UTC', '%Y-%m-%dT%H:%M:%SZ')
{%- endmacro %}

{#- Frase dos alertas de sanção: "<prefixo> sancionado no CEIS por <órgão> desde <data>". -#}
{% macro site_sancao(prefixo) -%}
concat(
    {{ prefixo }}, ' sancionado no ', cadastro, ' por ' || orgao_sancionador,
    ' desde ' || {{ site_data('sancao_data_inicio') }}
)
{%- endmacro %}

{% macro site_origem(coluna) -%}
case {{ coluna }}
    when 'cota' then 'Despesa de cota'
    when 'emenda' then 'Pagamento de emenda'
    else 'Contrato'
end
{%- endmacro %}

{#- As colunas da sanção de um alerta `*_sancionado`, com os nomes do site. -#}
{% macro site_colunas_sancao() -%}
sancao_id,
        cadastro as sancao_cadastro,
        categoria_sancao as sancao_categoria,
        abrangencia as sancao_alcance,
        orgao_sancionador as sancao_orgao,
        sancao_data_inicio as sancao_inicio,
        sancao_data_fim as sancao_fim
{%- endmacro %}

{#- As mesmas colunas, nulas, nos tipos sem sanção. -#}
{% macro site_sem_sancao() -%}
null, null, null, null, null, null, null
{%- endmacro %}

{#- Página do contrato no PNCP a partir de `pncp:<cnpj>-<tipo>-<sequencial>/<ano>`; nulo para os
    contratos que só estão no Portal da Transparência. -#}
{% macro site_url_pncp(coluna) -%}
if(
    regexp_full_match({{ coluna }}, 'pncp:[0-9A-Z]{14}-[0-9]+-[0-9]+/[0-9]{4}'),
    regexp_replace(
        {{ coluna }}, '^pncp:([0-9A-Z]{14})-[0-9]+-0*([0-9]+)/([0-9]{4})$',
        'https://pncp.gov.br/app/contratos/\1/\3/\2'
    ),
    null
)
{%- endmacro %}

{#- Identificador estável do caso (spec dos alertas por caso, seção 3): tipo, contraparte e empresa.
    O par de concorrentes não depende da ordem; fornecedor sem CNPJ entra com o documento publicado
    (CPF mascarado) e o nome. -#}
{% macro site_caso_id() -%}
left(md5(concat_ws(
        '|',
        'caso',
        a.tipo,
        case
            when a.origem in ('contrato', 'licitacao')
                then 'orgao:' || {{ nome_normalizado('a.orgao_nome') }}
            when a.parlamentar_id is not null then 'parlamentar:' || a.parlamentar_id
            when a.autor_codigo is not null then 'autor:' || a.autor_codigo
            else 'nome:' || {{ nome_normalizado('a.nome_no_fato') }}
        end,
        case
            when a.cnpj_raiz_2 is not null
                then least(a.cnpj_raiz, a.cnpj_raiz_2) || '+' || greatest(a.cnpj_raiz, a.cnpj_raiz_2)
            when a.cnpj_raiz is not null then a.cnpj_raiz
            else concat(
                'sem_cnpj:', a.empresa_documento, ':', {{ nome_normalizado('a.empresa_nome') }}
            )
        end
    )), 12)
{%- endmacro %}

{#- Ordem dos casos em todas as listas do site: documento mais recente primeiro. -#}
{% macro site_ordem_casos() -%}
data desc nulls last, caso_id
{%- endmacro %}

{#- Um caso por extenso, a partir de uma linha de `site_casos` (parlamentar, empresa e início). -#}
{% macro site_caso_json() -%}
{
    'caso_id': caso_id,
    'aba': aba,
    'tipo': tipo,
    'parlamentar_id': parlamentar_id,
    'parlamentar_nome': parlamentar_nome,
    'casa': casa,
    'partido': partido,
    'uf': uf,
    'orgao_nome': orgao_nome,
    'cnpj_raiz': cnpj_raiz,
    'empresa_nome': empresa_nome,
    'cnpj_raiz_2': cnpj_raiz_2,
    'empresa_nome_2': empresa_nome_2,
    'documentos': documentos,
    'sancoes': sancoes,
    'valor': valor,
    'data': data,
    'fraca': fraca
}
{%- endmacro %}
