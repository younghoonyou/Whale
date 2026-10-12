"""S3-backed object storage service (boto3 async wrapper).

Responsibilities:
  - Generate pre-signed PUT URLs for client-side uploads (video, certs).
  - Generate pre-signed GET URLs for protected playback / download.
  - Never store bucket credentials in application state beyond Settings.

All upload and download operations use pre-signed URLs so the mobile client
transfers bytes directly to/from S3, keeping the API server stateless.
"""

from __future__ import annotations

import asyncio
from functools import lru_cache
from typing import TYPE_CHECKING

from fastapi import Depends

from app.core.config import Settings, get_settings

if TYPE_CHECKING:
    import boto3 as boto3_type  # only used for type hints


class StorageService:
    """Thin async façade over boto3 S3 client."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self._client: object | None = None  # lazy-initialised

    def _s3(self) -> "boto3_type.client":  # type: ignore[return-value]
        if self._client is None:
            import boto3  # noqa: PLC0415

            kwargs: dict = {
                "region_name": self.settings.aws_region,
            }
            if self.settings.aws_access_key_id:
                kwargs["aws_access_key_id"] = (
                    self.settings.aws_access_key_id.get_secret_value()
                )
            if self.settings.aws_secret_access_key:
                kwargs["aws_secret_access_key"] = (
                    self.settings.aws_secret_access_key.get_secret_value()
                )
            self._client = boto3.client("s3", **kwargs)
        return self._client  # type: ignore[return-value]

    async def presigned_upload_url(
        self,
        bucket: str,
        key: str,
        content_type: str = "application/octet-stream",
        ttl: int | None = None,
    ) -> tuple[str, int]:
        """Return (upload_url, ttl_seconds).

        The client must PUT the file directly to upload_url with the
        matching Content-Type header.
        """
        effective_ttl = ttl or self.settings.s3_presigned_url_ttl_seconds
        loop = asyncio.get_running_loop()
        url: str = await loop.run_in_executor(
            None,
            lambda: self._s3().generate_presigned_url(
                "put_object",
                Params={
                    "Bucket": bucket,
                    "Key": key,
                    "ContentType": content_type,
                    "ContentLength": self.settings.s3_video_max_bytes,
                },
                ExpiresIn=effective_ttl,
            ),
        )
        return url, effective_ttl

    async def presigned_download_url(
        self,
        bucket: str,
        key: str,
        ttl: int | None = None,
    ) -> tuple[str, int]:
        """Return (download_url, ttl_seconds)."""
        effective_ttl = ttl or self.settings.s3_presigned_url_ttl_seconds
        loop = asyncio.get_running_loop()
        url: str = await loop.run_in_executor(
            None,
            lambda: self._s3().generate_presigned_url(
                "get_object",
                Params={"Bucket": bucket, "Key": key},
                ExpiresIn=effective_ttl,
            ),
        )
        return url, effective_ttl


@lru_cache(maxsize=1)
def _build_storage(settings: Settings) -> StorageService:
    return StorageService(settings)


def get_storage_service(settings: Settings = Depends(get_settings)) -> StorageService:
    return _build_storage(settings)
