from fastapi import APIRouter

from app.schemas.health import HealthResponse

router = APIRouter()


@router.get("/health", operation_id="health")
def health() -> HealthResponse:
    """Liveness only: reports that the process is up, without checking the database."""
    return HealthResponse(status="ok")
