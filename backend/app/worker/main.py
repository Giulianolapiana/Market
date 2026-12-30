import logging
import signal
import time
from types import FrameType

from app.core.config import Settings

logger = logging.getLogger(__name__)


def main() -> None:
    logging.basicConfig(level=logging.INFO)
    Settings()  # Fail fast on missing configuration.

    stopping = False

    def request_stop(_signum: int, _frame: FrameType | None) -> None:
        # Only set a flag: taking a lock inside a signal handler could deadlock.
        nonlocal stopping
        stopping = True

    signal.signal(signal.SIGTERM, request_stop)
    signal.signal(signal.SIGINT, request_stop)

    logger.info("Worker started")
    while not stopping:
        time.sleep(1)
    logger.info("Worker stopped")


if __name__ == "__main__":
    main()
