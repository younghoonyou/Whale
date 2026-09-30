from fastapi import APIRouter
from pydantic import BaseModel

from app.domains.auth.router import router as auth_router
from app.domains.lessons.router import router as lessons_router
from app.domains.payments.router import router as payments_router

router = APIRouter()
router.include_router(auth_router)
router.include_router(lessons_router)
router.include_router(payments_router)


class ApiVersionResponse(BaseModel):
    name: str
    version: str


@router.get("", response_model=ApiVersionResponse, tags=["meta"])
async def api_version() -> ApiVersionResponse:
    return ApiVersionResponse(name="Whale API", version="v1")
