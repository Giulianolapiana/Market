import logging
import signal
import threading
from types import FrameType

from app.core.config import Settings

logger = logging.getLogger(__name__)


def main() -> None:
    logging.basicConfig(level=logging.INFO)
    Settings()  # Fail fast on missing configuration.

    stop = threading.Event()

    def request_stop(_signum: int, _frame: FrameType | None) -> None:
        stop.set()

    signal.signal(signal.SIGTERM, request_stop)
    signal.signal(signal.SIGINT, request_stop)

    logger.info("Worker started")
    # Waking up periodically lets Windows deliver Ctrl+C, which an untimed wait would block.
    while not stop.wait(timeout=1):
        pass
    logger.info("Worker stopped")


if __name__ == "__main__":
    main()
