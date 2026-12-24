"""Staff-managed content: page text, photo and PDF uploads, gallery albums, reports."""

import re
from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from pydantic import ValidationError
from sqlalchemy import delete, select

from app.api.deps import SessionDep, require_roles
from app.core.errors import ProblemError, not_found
from app.models.community import Album, AlbumItem, ContentBlock, Report
from app.models.enums import Role
from app.models.field import Media
from app.models.identity import AuditLog, User
from app.schemas.content import (
    CONTENT_SCHEMAS,
    AlbumOut,
    AlbumPhotoOut,
    AlbumUpsertIn,
    ContentBlockOut,
    ContentUpdateIn,
    MediaOut,
    ReportCreateIn,
    ReportOut,
    ReportUpdateIn,
)
from app.services.media import MAX_UPLOAD_BYTES, clean_upload, store

router = APIRouter(tags=["content"])

_EDITORS = (Role.SUPER_ADMIN, Role.ADMIN, Role.CONTENT_EDITOR)
Editor = Annotated[User, Depends(require_roles(*_EDITORS))]
# Field coordinators may upload (missionary photos) but not publish pages.
Uploader = Annotated[User, Depends(require_roles(*_EDITORS, Role.FIELD_COORDINATOR))]


def _audit(session: SessionDep, user: User, action: str, entity: str, entity_id: str) -> None:
    session.add(AuditLog(actor_id=user.id, action=action, entity=entity, entity_id=entity_id))


def _published(wanted: bool, current: datetime | None) -> datetime | None:
    """Keep the first publish date; clear it when unpublished."""
    return (current or datetime.now(UTC)) if wanted else None


# ── Page text ───────────────────────────────────────────────────────────────


@router.get("/admin/content", response_model=list[ContentBlockOut])
async def list_content(session: SessionDep, _: Editor) -> list[ContentBlock]:
    return list(
        await session.scalars(
            select(ContentBlock)
            .where(ContentBlock.key.in_(CONTENT_SCHEMAS))
            .order_by(ContentBlock.key)
        )
    )


@router.put("/admin/content/{key}", response_model=ContentBlockOut)
async def save_content(
    key: str, body: ContentUpdateIn, session: SessionDep, user: Editor
) -> ContentBlock:
    schema = CONTENT_SCHEMAS.get(key)
    if schema is None:
        raise not_found("Content")
    try:
        clean = schema.model_validate(body.data)
    except ValidationError as e:
        first = e.errors()[0]
        where = ".".join(str(p) for p in first["loc"])
        message = first["msg"].removeprefix("Value error, ")
        raise ProblemError(
            422, "invalid-content", f"{where}: {message}" if where else message
        ) from e
    data = clean.model_dump(by_alias=True, exclude_none=True)
    block = await session.get(ContentBlock, key)
    if block is None:
        block = ContentBlock(key=key)
        session.add(block)
    block.data = data
    block.updated_by = user.id
    _audit(session, user, "content.update", "content_block", key)
    await session.commit()
    return block


# ── Uploads ─────────────────────────────────────────────────────────────────


@router.get("/admin/media", response_model=list[MediaOut])
async def list_media(
    session: SessionDep,
    _: Uploader,
    kind: Annotated[str, Query(pattern="^(image|pdf)$")] = "image",
) -> list[Media]:
    return list(
        await session.scalars(
            select(Media).where(Media.kind == kind).order_by(Media.created_at.desc()).limit(200)
        )
    )


@router.post("/admin/media", response_model=MediaOut, status_code=201)
async def upload_media(
    session: SessionDep,
    user: Uploader,
    file: Annotated[UploadFile, File()],
    alt_text: Annotated[str, Form(alias="altText", min_length=3, max_length=300)],
) -> Media:
    raw = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(raw) > MAX_UPLOAD_BYTES:
        raise ProblemError(413, "file-too-large", "Files can be up to 15 MB")
    clean = await clean_upload(raw)
    saved = await store(clean)
    media = Media(
        provider=saved.provider,
        public_id=saved.public_id,
        url=saved.url,
        kind=clean.kind,
        width=clean.width,
        height=clean.height,
        bytes=len(clean.data),
        alt_text=alt_text.strip(),
        uploaded_by_id=user.id,
    )
    session.add(media)
    await session.flush()
    _audit(session, user, "media.upload", "media", media.id)
    await session.commit()
    return media


# ── Albums ──────────────────────────────────────────────────────────────────


async def _albums_out(session: SessionDep, albums: list[Album]) -> list[AlbumOut]:
    rows = await session.execute(
        select(AlbumItem, Media)
        .join(Media, Media.id == AlbumItem.media_id)
        .where(AlbumItem.album_id.in_([a.id for a in albums]))
        .order_by(AlbumItem.sort_order)
    )
    photos: dict[str, list[AlbumPhotoOut]] = {}
    for item, media in rows.all():
        photos.setdefault(item.album_id, []).append(
            AlbumPhotoOut(
                media_id=media.id,
                url=media.url,
                width=media.width,
                height=media.height,
                alt=media.alt_text or item.caption or "",
                caption=item.caption,
            )
        )
    return [
        AlbumOut(
            id=a.id,
            slug=a.slug,
            title=a.title,
            category=a.category,
            description=a.description,
            published_at=a.published_at,
            photos=photos.get(a.id, []),
        )
        for a in albums
    ]


async def _fill_album(session: SessionDep, album: Album, body: AlbumUpsertIn) -> None:
    ids = [i.media_id for i in body.items]
    found = set(
        await session.scalars(select(Media.id).where(Media.id.in_(ids), Media.kind == "image"))
    )
    if set(ids) - found:
        raise ProblemError(422, "unknown-photo", "One of the photos could not be found")
    album.title = body.title.strip()
    album.category = body.category.strip()
    album.description = body.description
    album.cover_media_id = ids[0] if ids else None
    album.published_at = _published(body.is_published, album.published_at)
    await session.execute(delete(AlbumItem).where(AlbumItem.album_id == album.id))
    session.add_all(
        AlbumItem(album_id=album.id, media_id=i.media_id, caption=i.caption, sort_order=n)
        for n, i in enumerate(body.items)
    )


@router.get("/albums", response_model=list[AlbumOut])
async def published_albums(session: SessionDep) -> list[AlbumOut]:
    albums = await session.scalars(
        select(Album).where(Album.published_at.is_not(None)).order_by(Album.published_at.desc())
    )
    return await _albums_out(session, list(albums))


@router.get("/admin/albums", response_model=list[AlbumOut])
async def admin_albums(session: SessionDep, _: Editor) -> list[AlbumOut]:
    albums = await session.scalars(select(Album).order_by(Album.title))
    return await _albums_out(session, list(albums))


@router.post("/admin/albums", response_model=AlbumOut, status_code=201)
async def create_album(body: AlbumUpsertIn, session: SessionDep, user: Editor) -> AlbumOut:
    base = re.sub(r"[^a-z0-9]+", "-", body.title.lower()).strip("-")[:140] or "album"
    slug, n = base, 2
    while await session.scalar(select(Album.id).where(Album.slug == slug)):
        slug, n = f"{base}-{n}", n + 1
    album = Album(title=body.title, slug=slug, category=body.category)
    session.add(album)
    await session.flush()
    await _fill_album(session, album, body)
    _audit(session, user, "album.create", "album", album.id)
    await session.commit()
    return (await _albums_out(session, [album]))[0]


@router.patch("/admin/albums/{album_id}", response_model=AlbumOut)
async def update_album(
    album_id: str, body: AlbumUpsertIn, session: SessionDep, user: Editor
) -> AlbumOut:
    album = await session.get(Album, album_id)
    if album is None:
        raise not_found("Album")
    await _fill_album(session, album, body)
    _audit(session, user, "album.update", "album", album.id)
    await session.commit()
    return (await _albums_out(session, [album]))[0]


# ── Reports ─────────────────────────────────────────────────────────────────


@router.get("/reports", response_model=list[ReportOut])
async def published_reports(session: SessionDep) -> list[Report]:
    return list(
        await session.scalars(
            select(Report).where(Report.published_at.is_not(None)).order_by(Report.period.desc())
        )
    )


@router.get("/admin/reports", response_model=list[ReportOut])
async def admin_reports(session: SessionDep, _: Editor) -> list[Report]:
    return list(await session.scalars(select(Report).order_by(Report.period.desc())))


@router.post("/admin/reports", response_model=ReportOut, status_code=201)
async def create_report(body: ReportCreateIn, session: SessionDep, user: Editor) -> Report:
    media = await session.get(Media, body.media_id)
    if media is None or media.kind != "pdf":
        raise ProblemError(422, "unknown-file", "Choose an uploaded PDF")
    report = Report(
        title=body.title.strip(),
        period=body.period,
        file_url=media.url,
        published_at=_published(body.is_published, None),
    )
    session.add(report)
    await session.flush()
    _audit(session, user, "report.create", "report", report.id)
    await session.commit()
    return report


@router.patch("/admin/reports/{report_id}", response_model=ReportOut)
async def update_report(
    report_id: str, body: ReportUpdateIn, session: SessionDep, user: Editor
) -> Report:
    report = await session.get(Report, report_id)
    if report is None:
        raise not_found("Report")
    report.title = body.title.strip()
    report.period = body.period
    report.published_at = _published(body.is_published, report.published_at)
    _audit(session, user, "report.update", "report", report.id)
    await session.commit()
    return report
