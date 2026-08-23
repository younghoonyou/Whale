from httpx import AsyncClient

from app.core.exceptions import AppError


async def test_common_error_response_includes_request_id(
    test_app,
    client: AsyncClient,
) -> None:
    @test_app.get("/test-error")
    async def test_error() -> None:
        raise AppError(
            code="RESOURCE_NOT_FOUND",
            message="The requested resource was not found.",
            status_code=404,
        )

    response = await client.get(
        "/test-error",
        headers={"X-Request-ID": "error-request-123"},
    )

    assert response.status_code == 404
    assert response.json() == {
        "error": {
            "code": "RESOURCE_NOT_FOUND",
            "message": "The requested resource was not found.",
            "details": None,
            "requestId": "error-request-123",
        }
    }
