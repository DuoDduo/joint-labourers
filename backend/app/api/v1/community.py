"""Contact form (routed by category) and the missionary directory, public + staff."""

import re
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.api.deps import SessionDep, require_roles
from app.api.v1.needs import _LIVE, _card_fields, _with_refs
from app.core.errors import ProblemError, not_found
from app.models.community import ContactMessage
from app.models.enums import ContactCategory, Role
from app.models.field import Media, Missionary, Region
from app.models.identity import AuditLog, User
from app.models.needs import Need
from app.schemas.common import Page, PageMeta
from app.schemas.community import (
    ContactAckOut,
    ContactIn,
    ContactMessageOut,
    ContactUpdateIn,
    MissionaryAdminOut,
    MissionaryCardOut,
    MissionaryDetailOut,
    MissionaryUpsertIn,
)
from app.schemas.public import NeedCardOut, RegionOut

router = APIRouter(tags=["community"])

# Who picks up each kind of message (shown to the sender, used for the inbox filter).
CONTACT_ROUTES: dict[ContactCategory, str] = {
    ContactCategory.GENERAL: "the JLICI office",
    ContactCategory.MISSIONARY_SEEKING_SUPPORT: "our field coordinators",
    ContactCategory.CHURCH_PARTNERSHIP: "our partnerships team",
    ContactCategory.MEDIA_TESTIMONIES: "our media team",
    ContactCategory.GIVING_QUESTION: "our finance team",
}
_INBOX_ROLES = (Role.SUPER_ADMIN, Role.ADMIN, Role.FIELD_COORDINATOR, Role.FINANCE)
_MISSIONARY_ROLES = (Role.SUPER_ADMIN, Role.ADMIN, Role.FIELD_COORDINATOR)


# ── Contact ─────────────────────────────────────────────────────────────────


@router.post("/contact", response_model=ContactAckOut, status_code=202)
async def send_contact(body: ContactIn, session: SessionDep) -> ContactAckOut:
    routed_to = CONTACT_ROUTES[body.category]
    if body.website:  # bot: look successful, store nothing
        return ContactAckOut(routed_to=routed_to)
    session.add(
        ContactMessage(
            category=body.category,
            name=body.name.strip(),
            email=str(body.email).lower(),
            phone=body.phone,
            subject=body.subject,
            message=body.message.strip(),
        )
    )
    await session.commit()
    return ContactAckOut(routed_to=routed_to)


@router.get("/admin/contact", response_model=Page[ContactMessageOut])
async def contact_inbox(
    session: SessionDep,
    _: Annotated[User, Depends(require_roles(*_INBOX_ROLES))],
    category: ContactCategory | None = None,
    resolved: bool = False,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(alias="pageSize", ge=1, le=100)] = 25,
) -> Page[ContactMessageOut]:
    where = [ContactMessage.is_resolved == resolved]
    if category:
        where.append(ContactMessage.category == category)
    total = await session.scalar(select(func.count(ContactMessage.id)).where(*where)) or 0
    rows = await session.scalars(
        select(ContactMessage)
        .where(*where)
        .order_by(ContactMessage.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return Page(
        data=[ContactMessageOut.model_validate(r) for r in rows],
        meta=PageMeta(page=page, page_size=page_size, total=total),
    )


@router.patch("/admin/contact/{message_id}", response_model=ContactMessageOut)
async def update_contact(
    message_id: str,
    body: ContactUpdateIn,
    session: SessionDep,
    user: Annotated[User, Depends(require_roles(*_INBOX_ROLES))],
) -> ContactMessage:
    msg = await session.get(ContactMessage, message_id)
    if msg is None:
        raise not_found("Message")
    msg.is_resolved = body.is_resolved
    msg.assigned_to = user.id
    session.add(
        AuditLog(
            actor_id=user.id,
            action="contact.resolve" if body.is_resolved else "contact.reopen",
            entity="contact_message",
            entity_id=msg.id,
        )
    )
    await session.commit()
    return msg


# ── Missionaries ────────────────────────────────────────────────────────────


def _summary(bio: str, limit: int = 160) -> str:
    text = re.sub(r"\s+", " ", bio).strip()
    return text if len(text) <= limit else text[: limit - 1].rsplit(" ", 1)[0] + "…"


def _card(m: Missionary, open_needs: int) -> dict[str, object]:
    return {
        "slug": m.slug,
        "public_name": m.public_name,
        "is_sensitive": m.is_sensitive,
        "public_location": m.public_location,
        "region": RegionOut.model_validate(m.region),
        "ministry_focus": m.ministry_focus,
        "summary": _summary(m.bio),
        # Never show a face for someone serving in a sensitive area.
        "photo": None if m.is_sensitive or m.photo is None else m.photo.url,
        "monthly_target_minor": m.monthly_target_minor,
        "monthly_target_currency": m.monthly_target_currency,
        "open_need_count": open_needs,
    }


async def _open_need_counts(session: SessionDep) -> dict[str, int]:
    rows = await session.execute(
        select(Need.missionary_id, func.count(Need.id))
        .where(Need.status.in_(_LIVE), Need.missionary_id.is_not(None))
        .group_by(Need.missionary_id)
    )
    return {mid: n for mid, n in rows.all()}


@router.get("/missionaries", response_model=list[MissionaryCardOut])
async def list_missionaries(
    session: SessionDep, region: str | None = None
) -> list[dict[str, object]]:
    stmt = (
        select(Missionary)
        .join(Region)
        .where(Missionary.is_active.is_(True))
        .options(selectinload(Missionary.region), selectinload(Missionary.photo))
        .order_by(Region.sort_order, Missionary.public_name)
    )
    if region:
        stmt = stmt.where(Region.slug == region)
    counts = await _open_need_counts(session)
    return [_card(m, counts.get(m.id, 0)) for m in await session.scalars(stmt)]


@router.get("/missionaries/{slug}", response_model=MissionaryDetailOut)
async def missionary_detail(slug: str, session: SessionDep) -> dict[str, object]:
    m = await session.scalar(
        select(Missionary)
        .where(Missionary.slug == slug, Missionary.is_active.is_(True))
        .options(selectinload(Missionary.region), selectinload(Missionary.photo))
    )
    if m is None:
        raise not_found("Missionary")
    needs = list(
        await session.scalars(
            select(Need)
            .where(Need.missionary_id == m.id, Need.status.in_(_LIVE))
            .options(*_with_refs())
            .order_by(Need.deadline_at.is_(None), Need.deadline_at)
        )
    )
    return {
        **_card(m, len(needs)),
        "bio": m.bio,
        "joined_at": m.joined_at,
        "needs": [NeedCardOut.model_validate(_card_fields(n)) for n in needs],
    }


def _slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:100] or "missionary"


async def _region_id(session: SessionDep, slug: str) -> str:
    rid = await session.scalar(select(Region.id).where(Region.slug == slug))
    if rid is None:
        raise ProblemError(422, "unknown-region", "Region not found")
    return rid


async def _photo_id(session: SessionDep, body: MissionaryUpsertIn) -> str | None:
    if body.photo_media_id is None:
        return None
    if body.is_sensitive:
        raise ProblemError(
            422, "protected-profile", "Protected profiles cannot have a photo. Remove it first"
        )
    media = await session.get(Media, body.photo_media_id)
    if media is None or media.kind != "image":
        raise ProblemError(422, "unknown-photo", "Photo not found")
    return media.id


async def _reload(session: SessionDep, missionary_id: str) -> Missionary:
    m = await session.scalar(
        select(Missionary)
        .where(Missionary.id == missionary_id)
        .options(selectinload(Missionary.region), selectinload(Missionary.photo))
        .execution_options(populate_existing=True)
    )
    assert m is not None
    return m


@router.get("/admin/missionaries", response_model=list[MissionaryAdminOut])
async def admin_missionaries(
    session: SessionDep, _: Annotated[User, Depends(require_roles(*_MISSIONARY_ROLES))]
) -> list[Missionary]:
    return list(
        await session.scalars(
            select(Missionary)
            .options(selectinload(Missionary.region), selectinload(Missionary.photo))
            .order_by(Missionary.is_active.desc(), Missionary.public_name)
        )
    )


@router.post("/admin/missionaries", response_model=MissionaryAdminOut, status_code=201)
async def create_missionary(
    body: MissionaryUpsertIn,
    session: SessionDep,
    user: Annotated[User, Depends(require_roles(*_MISSIONARY_ROLES))],
) -> Missionary:
    base = _slugify(body.public_name)
    slug, n = base, 2
    while await session.scalar(select(Missionary.id).where(Missionary.slug == slug)):
        slug, n = f"{base}-{n}", n + 1
    m = Missionary(
        slug=slug,
        public_name=body.public_name,
        region_id=await _region_id(session, body.region_slug),
        is_sensitive=body.is_sensitive,
        photo_media_id=await _photo_id(session, body),
        public_location=body.public_location,
        ministry_focus=body.ministry_focus,
        bio=body.bio,
        monthly_target_minor=body.monthly_target_minor,
        monthly_target_currency=body.monthly_target_currency,
        is_active=body.is_active,
    )
    session.add(m)
    await session.flush()
    session.add(
        AuditLog(actor_id=user.id, action="missionary.create", entity="missionary", entity_id=m.id)
    )
    await session.commit()
    return await _reload(session, m.id)


@router.patch("/admin/missionaries/{missionary_id}", response_model=MissionaryAdminOut)
async def update_missionary(
    missionary_id: str,
    body: MissionaryUpsertIn,
    session: SessionDep,
    user: Annotated[User, Depends(require_roles(*_MISSIONARY_ROLES))],
) -> Missionary:
    m = await session.get(Missionary, missionary_id)
    if m is None:
        raise not_found("Missionary")
    m.public_name = body.public_name
    m.region_id = await _region_id(session, body.region_slug)
    m.is_sensitive = body.is_sensitive
    m.photo_media_id = await _photo_id(session, body)
    m.public_location = body.public_location
    m.ministry_focus = body.ministry_focus
    m.bio = body.bio
    m.monthly_target_minor = body.monthly_target_minor
    m.monthly_target_currency = body.monthly_target_currency
    m.is_active = body.is_active
    session.add(
        AuditLog(actor_id=user.id, action="missionary.update", entity="missionary", entity_id=m.id)
    )
    await session.commit()
    return await _reload(session, m.id)
