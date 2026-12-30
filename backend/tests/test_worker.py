import logging
import signal
import threading
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path
from types import FrameType

import pytest
from pydantic import ValidationError

from app.worker.main import main

SignalHandler = Callable[[int, FrameType | None], object]

FAKE_DATABASE_URL = "postgresql+psycopg://minimarket:Sup3rSecret@db.example.test:5432/minimarket"
FAKE_PASSWORD = "Sup3rSecret"

STARTUP_TIMEOUT_S = 2.0
SHUTDOWN_TIMEOUT_S = 2.0
# Más larga que el ciclo de espera del worker: si terminara solo tras un ciclo, se nota.
ALIVE_CHECK_S = 1.5


class SignalRecorder:
    """Reemplaza signal.signal: guarda los handlers y avisa cuando están los dos registrados."""

    def __init__(self) -> None:
        self.handlers: dict[int, SignalHandler] = {}
        self.both_registered = threading.Event()

    def __call__(self, signum: int, handler: SignalHandler) -> object:
        self.handlers[signum] = handler
        if signal.SIGTERM in self.handlers and signal.SIGINT in self.handlers:
            self.both_registered.set()
        return signal.SIG_DFL


@dataclass
class WorkerRun:
    thread: threading.Thread
    results: list[object] = field(default_factory=list)
    errors: list[BaseException] = field(default_factory=list)


@pytest.fixture(autouse=True)
def _isolated_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.chdir(tmp_path)


@pytest.fixture
def recorder(monkeypatch: pytest.MonkeyPatch) -> SignalRecorder:
    signal_recorder = SignalRecorder()
    monkeypatch.setattr(signal, "signal", signal_recorder)
    return signal_recorder


def _start_worker() -> WorkerRun:
    results: list[object] = []
    errors: list[BaseException] = []

    def target() -> None:
        try:
            results.append(main())
        except BaseException as exc:
            errors.append(exc)

    # daemon=True: si el worker se cuelga, no bloquea el cierre de pytest.
    thread = threading.Thread(target=target, name="worker-main", daemon=True)
    thread.start()
    return WorkerRun(thread=thread, results=results, errors=errors)


def test_f01_worker_fails_at_startup_without_database_url(recorder: SignalRecorder) -> None:
    run = _start_worker()
    run.thread.join(timeout=STARTUP_TIMEOUT_S)

    assert not run.thread.is_alive(), "main() no falló al arrancar sin DATABASE_URL"
    assert len(run.errors) == 1
    assert isinstance(run.errors[0], ValidationError)
    # Orden exigido: primero Settings, después los handlers. Si no hay config, no se registra nada.
    assert recorder.handlers == {}


@pytest.mark.parametrize(
    "signum",
    [signal.SIGTERM, signal.SIGINT],
    ids=["SIGTERM", "SIGINT"],
)
def test_f01_worker_stays_alive_until_signal_then_returns_cleanly(
    signum: int, recorder: SignalRecorder, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("DATABASE_URL", FAKE_DATABASE_URL)
    run = _start_worker()

    assert recorder.both_registered.wait(timeout=STARTUP_TIMEOUT_S), (
        "main() no registró handlers para SIGTERM y SIGINT"
    )
    assert signum in recorder.handlers

    run.thread.join(timeout=ALIVE_CHECK_S)
    assert run.thread.is_alive(), "el worker terminó antes de recibir la señal"
    assert run.errors == []

    recorder.handlers[signum](signum, None)
    run.thread.join(timeout=SHUTDOWN_TIMEOUT_S)

    assert not run.thread.is_alive(), "el worker no terminó tras disparar el handler"
    assert run.errors == []
    assert run.results == [None], "main() debe retornar None, no lanzar excepción"


def test_f01_worker_logs_do_not_expose_database_url(
    recorder: SignalRecorder,
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    caplog.set_level(logging.DEBUG)
    monkeypatch.setenv("DATABASE_URL", FAKE_DATABASE_URL)
    run = _start_worker()

    assert recorder.both_registered.wait(timeout=STARTUP_TIMEOUT_S)
    recorder.handlers[signal.SIGTERM](signal.SIGTERM, None)
    run.thread.join(timeout=SHUTDOWN_TIMEOUT_S)

    assert not run.thread.is_alive()
    assert run.errors == []
    # Sin esta guarda el test pasaría en verde si el worker no loguea nada.
    assert caplog.records, "el worker no registró logs de inicio ni de fin"
    assert FAKE_DATABASE_URL not in caplog.text
    assert FAKE_PASSWORD not in caplog.text
