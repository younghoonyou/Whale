"""Dependency injection for the coaches domain."""

from typing import Annotated

from fastapi import Depends

from app.core.dependencies import AppSettings, DatabaseSession
from app.domains.coaches.service import CoachService
from app.services.storage import get_storage_service, StorageService


def get_coach_service(
    session: DatabaseSession,
    storage: Annotated[StorageService, Depends(get_storage_service)],
    settings: AppSettings,
) -> CoachService:
    del settings
    return CoachService(session, storage)


CoachServiceDependency = Annotated[CoachService, Depends(get_coach_service)]
