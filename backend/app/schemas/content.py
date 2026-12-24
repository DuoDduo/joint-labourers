"""Editable content, media, albums and reports."""

from datetime import datetime
from typing import Any, Self

from pydantic import Field, model_validator

from app.schemas.common import Schema


class HomeHeroData(Schema):
    title: str = Field(min_length=3, max_length=80)
    accent: str = Field(default="", max_length=40)
    intro: str = Field(min_length=20, max_length=300)


class BreakdownItem(Schema):
    label: str = Field(min_length=2, max_length=80)
    percent: int = Field(ge=0, le=100)


class MoneyBreakdownData(Schema):
    items: list[BreakdownItem] = Field(min_length=1, max_length=8)
    note: str | None = Field(default=None, max_length=300)

    @model_validator(mode="after")
    def _adds_up(self) -> Self:
        if sum(i.percent for i in self.items) != 100:
            raise ValueError("The percentages must add up to 100")
        return self


class WelfareProgressData(Schema):
    families_covered: int = Field(ge=0)
    families_target: int = Field(gt=0, le=100_000)
    ngn_per_usd: int = Field(gt=0, le=100_000)

    @model_validator(mode="after")
    def _within_target(self) -> Self:
        if self.families_covered > self.families_target:
            raise ValueError("Families covered cannot be more than the target")
        return self


CONTENT_SCHEMAS: dict[str, type[Schema]] = {
    "home.hero": HomeHeroData,
    "give.money_breakdown": MoneyBreakdownData,
    "welfare.progress": WelfareProgressData,
}


class ContentBlockOut(Schema):
    key: str
    data: dict[str, Any]
    updated_at: datetime


class ContentUpdateIn(Schema):
    data: dict[str, Any]


class MediaOut(Schema):
    id: str
    url: str
    kind: str
    width: int | None
    height: int | None
    alt_text: str | None
    created_at: datetime


class AlbumItemIn(Schema):
    media_id: str
    caption: str | None = Field(default=None, max_length=300)


class AlbumUpsertIn(Schema):
    title: str = Field(min_length=3, max_length=160)
    category: str = Field(min_length=2, max_length=80)
    description: str | None = Field(default=None, max_length=1000)
    items: list[AlbumItemIn] = Field(default_factory=list, max_length=100)
    is_published: bool = False

    @model_validator(mode="after")
    def _items_make_sense(self) -> Self:
        ids = [i.media_id for i in self.items]
        if len(ids) != len(set(ids)):
            raise ValueError("The same photo is in the album twice")
        if self.is_published and not ids:
            raise ValueError("Add at least one photo before publishing")
        return self


class AlbumPhotoOut(Schema):
    media_id: str
    url: str
    width: int | None
    height: int | None
    alt: str
    caption: str | None


class AlbumOut(Schema):
    id: str
    slug: str
    title: str
    category: str
    description: str | None
    published_at: datetime | None
    photos: list[AlbumPhotoOut]


class ReportOut(Schema):
    id: str
    title: str
    period: str
    file_url: str
    published_at: datetime | None


class ReportUpdateIn(Schema):
    title: str = Field(min_length=3, max_length=160)
    period: str = Field(pattern=r"^20\d{2}-Q[1-4]$")
    is_published: bool = False


class ReportCreateIn(ReportUpdateIn):
    media_id: str
