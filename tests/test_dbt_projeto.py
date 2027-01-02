"""O projeto dbt resolve os schemas como a spec pede (sem conexão com o BigQuery)."""

import json
import shutil
import subprocess

import pytest

from tests.amostras import RAIZ


@pytest.fixture
def projeto(tmp_path):
    destino = tmp_path / "dbt"
    shutil.copytree(RAIZ / "dbt", destino, ignore=shutil.ignore_patterns("target", "logs"))
    modelos = destino / "models"
    (modelos / "com_schema.sql").write_text("{{ config(schema='staging') }} select 1 as a\n")
    (modelos / "sem_schema.sql").write_text("select 1 as a\n")
    return destino


def _schemas(projeto, target: str) -> dict[str, str]:
    # Listagem apenas compila: seleção sintética explícita mantém os gates produtivos.
    familias = [
        "candidaturas",
        "bens",
        "receitas",
        "contratadas",
        "pagamentos",
        "doador_originario",
    ]
    fontes = {familia: [(projeto / f"{familia}.parquet").as_posix()] for familia in familias}
    variaveis = {
        "tse_contexto": {"selecao_id": "a" * 64, "entradas_digest": "b" * 64},
        "tse_fontes": fontes,
        "tse_saida": (projeto / "saida-c2").as_posix(),
        "tse_proveniencia": {
            caminhos[0]: {
                "ano_arquivo": 2024,
                "versao_id": "a" * 64,
                "layout_id": f"tse:{familia}:2024:v1",
            }
            for familia, caminhos in fontes.items()
        },
    }
    saida = subprocess.run(
        [
            "dbt",
            "ls",
            "--project-dir",
            str(projeto),
            "--profiles-dir",
            str(projeto),
            "--target",
            target,
            "--vars",
            json.dumps(variaveis),
            "--resource-type",
            "model",
            "--output",
            "json",
            "--output-keys",
            "name",
            "schema",
            "--quiet",
        ],
        capture_output=True,
        text=True,
        check=True,
        env={**__import__("os").environ, "ELEITORADO_LAGO": str(projeto)},
    )
    linhas = [json.loads(linha) for linha in saida.stdout.splitlines() if linha.startswith("{")]
    return {
        linha["name"]: linha["schema"]
        for linha in linhas
        if linha["name"] in ("com_schema", "sem_schema")
    }


@pytest.mark.parametrize("target", ["prod", "dev", "ci"])
def test_schema_e_sempre_o_configurado(projeto, target):
    # cada target tem o próprio arquivo .duckdb: não há prefixo por usuário nem por ambiente
    assert _schemas(projeto, target) == {"com_schema": "staging", "sem_schema": "main"}


def test_targets_usam_duckdb_com_arquivos_separados():
    import yaml

    perfil = yaml.safe_load((RAIZ / "dbt" / "profiles.yml").read_text(encoding="utf-8"))
    saidas = perfil["eleitorado"]["outputs"]
    assert {nome: saida["type"] for nome, saida in saidas.items()} == {
        "dev": "duckdb",
        "prod": "duckdb",
        "agente": "duckdb",
        "ci": "duckdb",
    }
    assert len({saida["path"] for saida in saidas.values()}) == 4


def test_target_prod_parametriza_memoria_threads_e_desativa_insertion_order():
    import yaml

    perfil = yaml.safe_load((RAIZ / "dbt" / "profiles.yml").read_text(encoding="utf-8"))
    prod = perfil["eleitorado"]["outputs"]["prod"]
    assert "ELEITORADO_DUCKDB_THREADS" in str(prod["threads"])
    assert "ELEITORADO_DUCKDB_MEMORIA" in str(prod["settings"]["memory_limit"])
    assert prod["settings"]["preserve_insertion_order"] is False


def test_fontes_em_atraso_erro_so_falha_grupo_diario_sem_resposta_recente():
    import re

    import duckdb

    con = duckdb.connect()
    con.execute(
        """
        create table monitor_fontes as
        select * replace (
            current_timestamp - to_hours(ultima_resposta_sem_carga) as ultima_resposta_sem_carga
        )
        from (values
            ('cgu.ceis', 'diario', 'diaria', timestamp '2026-10-01 00:00:00', 100, 30, 54, null),
            ('cgu.cnep', 'diario', 'diaria', timestamp '2026-11-24 00:00:00', 10, 30, 54, null),
            ('camara.ceap', 'diario', 'diaria', timestamp '2026-10-01 00:00:00', 100, 30, 54, 3),
            ('senado.ceaps', 'diario', 'diaria', timestamp '2026-10-01 00:00:00', 100, 30, 54, 80),
            ('rfb.empresas', 'receita', 'mensal', timestamp '2026-10-01 00:00:00', 1200, 840, 960,
             null),
            ('tse.bens', 'tse', 'mensal', null, null, 840, 960, null)
        ) t(recurso_id, grupo, cadencia_corrente, ultimo_sucesso, atraso_horas,
            limite_aviso_horas, limite_erro_horas, ultima_resposta_sem_carga)
        """
    )

    def _rodar(caminho):
        sql = (RAIZ / caminho).read_text(encoding="utf-8")
        sql = re.sub(r"\{\{\s*config\([^)]*\)\s*\}\}", "", sql)
        sql = re.sub(r"\{\{\s*ref\('monitor_fontes'\)\s*\}\}", "monitor_fontes", sql)
        return [linha[0] for linha in con.execute(sql).fetchall()]

    assert _rodar("dbt/tests/fontes_em_atraso_erro.sql") == ["cgu.ceis", "senado.ceaps"]
    assert set(_rodar("dbt/tests/fontes_em_atraso_aviso.sql")) == {
        "cgu.ceis",
        "camara.ceap",
        "senado.ceaps",
        "rfb.empresas",
        "tse.bens",
    }
    con.close()


def test_sem_cpf_completo_ignora_uuid_em_id_documento_origem_e_coleta_id_antes(tmp_path):
    """UUIDs em colunas identificadoras que não terminam em `_id` não geram falso positivo."""
    import os

    import duckdb

    from coletor.esquemas import gerar_vazio

    lago = tmp_path / "lago"
    publico = tmp_path / "publico"
    (lago / "estado").mkdir(parents=True)
    (lago / "estado/tse/ci/marts").mkdir(parents=True)
    (publico / "marts").mkdir(parents=True)

    esquemas = json.loads((RAIZ / "dbt/tests/lago_vazio/esquemas.json").read_text(encoding="utf-8"))
    for tabela, colunas in esquemas.items():
        if tabela.startswith("raw/tse/"):
            continue
        gerar_vazio(lago / tabela / "vazio" / "vazio.parquet", colunas)

    # UUID cuja última parcela de 12 hex contém 11 dígitos consecutivos (padrão da Câmara em 2026)
    uuid_com_11_digitos = "9543EF51-2AE2-4028-BFBF-E12345678901"

    con = duckdb.connect()
    ceap_path = (lago / "raw/camara/ceap/vazio/vazio.parquet").as_posix()
    con.execute(
        f"""
        copy (
            select
                * replace (
                    'Deputado Exemplo' as txnomeparlamentar,
                    '1' as idecadastro,
                    'EMPRESA EXEMPLO LTDA' as txtfornecedor,
                    '11222333000181' as txtcnpjcpf,
                    '2026-12-01' as datemissao,
                    '100.00' as vlrdocumento,
                    '0.00' as vlrglosa,
                    '100.00' as vlrliquido,
                    '12' as nummes,
                    '2026' as numano,
                    '{uuid_com_11_digitos}' as idedocumento,
                    'coleta-teste' as _coleta_id,
                    '2026' as _competencia,
                    1::bigint as _linha
                )
            from (
                select * from read_parquet('{ceap_path}')
                union all
                select {",".join("null" for _ in esquemas["raw/camara/ceap"])}
            )
        ) to '{ceap_path}' (format parquet)
        """
    )

    coletas_path = (lago / "meta/coletas/vazio/vazio.parquet").as_posix()
    valores_coleta_1 = {
        "coleta_id": f"'{uuid_com_11_digitos}'",
        "recurso_id": "'camara.ceap'",
        "competencia": "'2026'",
        "destino": "'raw'",
        "status": "'carregada'",
        "linhas": "1000::bigint",
        "finalizada_em": "timestamptz '2026-12-24 10:00:00+00'",
    }
    valores_coleta_2 = {
        "coleta_id": "'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'",
        "recurso_id": "'camara.ceap'",
        "competencia": "'2026'",
        "destino": "'raw'",
        "status": "'carregada'",
        "linhas": "500::bigint",
        "finalizada_em": "timestamptz '2026-12-25 10:00:00+00'",
    }

    def _linha_sql(esquema, valores):
        return ", ".join(
            f"{valores.get(col, f'cast(null as {tipo})')} as {col}" for col, tipo in esquema.items()
        )

    con.execute(
        f"""
        copy (
            select {_linha_sql(esquemas["meta/coletas"], valores_coleta_1)}
            union all
            select {_linha_sql(esquemas["meta/coletas"], valores_coleta_2)}
        ) to '{coletas_path}' (format parquet)
        """
    )

    fontes_path = (lago / "meta/fontes/vazio/vazio.parquet").as_posix()
    valores_fonte = {
        "recurso_id": "'camara.ceap'",
        "publicacao": "'por_competencia'",
    }
    con.execute(
        f"""
        copy (
            select {_linha_sql(esquemas["meta/fontes"], valores_fonte)}
        ) to '{fontes_path}' (format parquet)
        """
    )
    con.close()

    alvo = tmp_path / "target"
    env = {
        **os.environ,
        "ELEITORADO_LAGO": lago.as_posix(),
        "ELEITORADO_PUBLICO": publico.as_posix(),
    }
    base_cmd = [
        "--project-dir",
        str(RAIZ / "dbt"),
        "--profiles-dir",
        str(RAIZ / "dbt"),
        "--target",
        "ci",
        "--target-path",
        str(alvo),
    ]
    run_res = subprocess.run(
        [
            "dbt",
            "run",
            *base_cmd,
            "--select",
            "+fct_despesa_cota_parlamentar",
            "+alerta_fonte_reduzida",
        ],
        capture_output=True,
        text=True,
        env=env,
    )
    assert run_res.returncode == 0, run_res.stdout + "\n" + run_res.stderr

    test_res = subprocess.run(
        [
            "dbt",
            "test",
            *base_cmd,
            "--select",
            "fct_despesa_cota_parlamentar,test_name:sem_cpf_completo",
            "alerta_fonte_reduzida,test_name:sem_cpf_completo",
        ],
        capture_output=True,
        text=True,
        env=env,
    )
    assert test_res.returncode == 0, test_res.stdout + "\n" + test_res.stderr
    assert "PASS sem_cpf_completo_fct_despesa_cota_parlamentar" in test_res.stdout
    assert "PASS sem_cpf_completo_alerta_fonte_reduzida" in test_res.stdout
