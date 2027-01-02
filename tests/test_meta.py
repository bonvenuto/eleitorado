import json
from datetime import UTC, date, datetime

from coletor.competencias import Competencia
from coletor.lago import LagoWarehouse
from coletor.manifesto import RecursoCompleto
from coletor.meta import (
    SQL_HISTORICO,
    HistoricoColetas,
    RegistroColeta,
    RepositorioMeta,
    Sucesso,
)
from tests.amostras import recurso

HOJE = date(2026, 10, 3)


def _instante(dia: date) -> datetime:
    return datetime(dia.year, dia.month, dia.day, 11, 0, tzinfo=UTC)


def _ceap() -> RecursoCompleto:
    return RecursoCompleto(
        "camara",
        recurso(
            id="ceap",
            url="https://www.camara.leg.br/cotas/Ano-{ano}.csv.zip",
            publicacao="por_competencia",
            competencia={"tipo": "ano", "inicio": 2024},
            cadencia={"corrente": "diaria", "anteriores": "semanal"},
        ),
    )


def _sucesso(dia: date, competencia: date | None = None, colunas=None, sha="h") -> Sucesso:
    return Sucesso(_instante(dia), sha, competencia, colunas)


def test_colunas_de_referencia_usam_a_mesma_competencia_ou_a_anterior_mais_proxima():
    historico = HistoricoColetas(
        {
            ("camara.ceap", "2024"): _sucesso(HOJE, date(2024, 1, 1), [["A", "a"]]),
            ("camara.ceap", "2025"): _sucesso(HOJE, date(2025, 1, 1), [["B", "b"]]),
        }
    )
    assert historico.colunas_referencia("camara.ceap", Competencia.de_ano(2025)) == [["B", "b"]]
    assert historico.colunas_referencia("camara.ceap", Competencia.de_ano(2026)) == [["B", "b"]]
    assert historico.colunas_referencia("camara.ceap", Competencia.de_ano(2023)) is None


def _registro(status: str, colunas=None) -> RegistroColeta:
    registro = RegistroColeta.novo(
        "exec", _ceap(), Competencia.de_ano(2026), _instante(HOJE), "teste"
    )
    registro.sha256_conteudo = "novo"
    registro.colunas = colunas
    return registro.finalizar(status, _instante(HOJE))


def test_registrar_sem_alteracao_mantem_as_colunas_da_ultima_carga():
    historico = HistoricoColetas()
    historico.registrar(_registro("carregada", [["A", "a"]]))
    historico.registrar(_registro("sem_alteracao"))
    historico.registrar(_registro("falha"))
    assert historico.ultimo_sha("camara.ceap", "2026") == "novo"
    assert historico.colunas_referencia("camara.ceap", Competencia.de_ano(2026)) == [["A", "a"]]


def test_registrar_sem_alteracao_ou_recusada_mantem_as_linhas_da_ultima_carga():
    historico = HistoricoColetas()
    for status, linhas in [("carregada", 100), ("sem_alteracao", None), ("recusada", 40)]:
        registro = _registro(status)
        registro.linhas = linhas
        historico.registrar(registro)
    assert historico.linhas_referencia(_ceap(), Competencia.de_ano(2026)) == 100


def test_linha_de_coleta_serializa_json_e_datas():
    registro = _registro("carregada", [["A", "a"]])
    registro.parametros = {"x": 1}
    linha = registro.para_linha()
    assert json.loads(linha["parametros"]) == {"x": 1}
    assert json.loads(linha["colunas"]) == [["A", "a"]]
    assert linha["competencia_data"] == "2026-01-01"
    assert linha["iniciada_em"] == "2026-10-03T11:00:00+00:00"


def test_historico_e_montado_a_partir_da_consulta(warehouse):
    warehouse.resposta_consulta = [
        {
            "orgao": "camara",
            "recurso": "ceap",
            "competencia": "2025",
            "competencia_data": date(2025, 1, 1),
            "finalizada_em": _instante(HOJE),
            "sha256_conteudo": "abc",
            "colunas": '[["A", "a"]]',
            "linhas": 7,
        }
    ]
    historico = RepositorioMeta(warehouse).carregar_historico()
    assert historico.ultimo_sha("camara.ceap", "2025") == "abc"
    assert historico.ultima_data_sucesso("camara.ceap") == HOJE
    assert historico.linhas_referencia(_ceap(), Competencia.de_ano(2025)) == 7


def test_linhas_de_referencia_vem_da_ultima_carga_no_lago(tmp_path):
    repositorio = RepositorioMeta(LagoWarehouse(tmp_path, HOJE))
    repositorio.preparar()
    for dia, status, linhas in [
        (1, "carregada", 100),
        (2, "sem_alteracao", None),
        (3, "recusada", 40),
    ]:
        registro = _registro(status)
        registro.linhas = linhas
        repositorio.registrar_coleta(registro.finalizar(status, _instante(date(2026, 10, dia))))
    historico = repositorio.carregar_historico()
    assert historico.linhas_referencia(_ceap(), Competencia.de_ano(2026)) == 100
    assert historico.ultima_data_sucesso("camara.ceap") == date(2026, 10, 2)


def test_recarga_no_raw_passa_a_ser_a_referencia_de_deduplicacao():
    historico = HistoricoColetas()
    historico.registrar(_registro("carregada", [["A", "a"]]))
    recarga = RegistroColeta.novo(
        "exec", _ceap(), Competencia.de_ano(2026), _instante(HOJE), "teste", destino="raw"
    )
    recarga.sha256_conteudo = "antigo"
    historico.registrar(recarga.finalizar("recarregada", _instante(HOJE)))
    assert historico.ultimo_sha("camara.ceap", "2026") == "antigo"
    assert "'recarregada'" in SQL_HISTORICO


def test_recarga_no_replay_nao_afeta_a_deduplicacao():
    historico = HistoricoColetas()
    historico.registrar(_registro("carregada"))
    recarga = RegistroColeta.novo(
        "exec", _ceap(), Competencia.de_ano(2026), _instante(HOJE), "teste", destino="replay"
    )
    recarga.sha256_conteudo = "antigo"
    historico.registrar(recarga.finalizar("recarregada", _instante(HOJE)))
    assert historico.ultimo_sha("camara.ceap", "2026") == "novo"


def test_publicar_fontes_registra_grupo(warehouse):
    from coletor.manifesto import carregar_manifesto
    from tests.amostras import RAIZ

    manifesto = carregar_manifesto(RAIZ / "fontes")
    RepositorioMeta(warehouse).publicar_fontes(manifesto, _instante(HOJE))
    por_id = {linha["recurso_id"]: linha["grupo"] for linha in warehouse.linhas["meta/fontes"]}
    assert por_id["cgu.ceis"] == "diario"
    assert por_id["rfb.empresas"] == "receita"
    assert por_id["tse.candidaturas"] == "tse"
