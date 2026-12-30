from pathlib import Path

import pytest
from pydantic import ValidationError

from app.core.config import Settings

FAKE_DATABASE_URL = "postgresql+psycopg://minimarket:Sup3rSecret@db.example.test:5432/minimarket"


@pytest.fixture(autouse=True)
def _isolated_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    # Sin DATABASE_URL heredada del entorno y con un cwd vacío, para que
    # ningún .env real del desarrollador influya en el resultado.
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.chdir(tmp_path)


def test_f01_settings_reads_database_url_from_environment(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("DATABASE_URL", FAKE_DATABASE_URL)

    settings = Settings()

    assert settings.database_url == FAKE_DATABASE_URL


def test_f01_settings_without_database_url_raises_validation_error() -> None:
    with pytest.raises(ValidationError):
        Settings()


def test_f01_settings_does_not_read_dotenv_file(tmp_path: Path) -> None:
    # Una regla de negocio explícita: la configuración sale del entorno, no de un .env.
    (tmp_path / ".env").write_text(f"DATABASE_URL={FAKE_DATABASE_URL}\n", encoding="utf-8")

    with pytest.raises(ValidationError):
        Settings()


# Caso borde no pedido en la interfaz acordada: una URL vacía no es una configuración válida.
# Este test falla hasta que Settings rechace strings vacíos o solo con espacios.
@pytest.mark.parametrize("blank_value", ["", "   "])
def test_f01_settings_rejects_blank_database_url(
    blank_value: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("DATABASE_URL", blank_value)

    with pytest.raises(ValidationError):
        Settings()
