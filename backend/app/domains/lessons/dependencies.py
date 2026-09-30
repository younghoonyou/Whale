from typing import Annotated

from fastapi import Depends

from app.core.dependencies import DatabaseSession
from app.domains.lessons.service import LessonService


def get_lesson_service(session: DatabaseSession) -> LessonService:
    return LessonService(session)


LessonServiceDependency = Annotated[LessonService, Depends(get_lesson_service)]
