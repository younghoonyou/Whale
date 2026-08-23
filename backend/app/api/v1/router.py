from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()


class ApiVersionResponse(BaseModel):
    name: str
    version: str


@router.get("", response_model=ApiVersionResponse, tags=["meta"])
async def api_version() -> ApiVersionResponse:
    return ApiVersionResponse(name="Whale API", version="v1")
