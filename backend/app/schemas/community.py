"""Contact form and missionary directory schemas."""

from datetime import datetime

from pydantic import EmailStr, Field

from app.models.enums import ContactCategory, Currency
from app.schemas.common import Minor, Schema
from app.schemas.public import NeedCardOut, RegionOut


class ContactIn(Schema):
    category: ContactCategory = ContactCategory.GENERAL
    name: str = Field(min_length=2, max_length=160)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=32)
    subject: str | None = Field(default=None, max_length=200)
    message: str = Field(min_length=10, max_length=5000)
    # Honeypot: hidden from people, filled in by bots. Never stored.
    website: str | None = Field(default=None, max_length=200)


class ContactAckOut(Schema):
    received: bool = True
    routed_to: str


class ContactMessageOut(Schema):
    id: str
    category: ContactCategory
    name: str
    email: str
    phone: str | None
    subject: str | None
    message: str
    is_resolved: bool
    created_at: datetime


class ContactUpdateIn(Schema):
    is_resolved: bool


class MissionaryCardOut(Schema):
    slug: str
    public_name: str
    is_sensitive: bool
    public_location: str | None
    region: RegionOut
    ministry_focus: str | None
    summary: str
    photo: str | None
    monthly_target_minor: Minor
    monthly_target_currency: Currency
    open_need_count: int


class MissionaryDetailOut(MissionaryCardOut):
    bio: str
    joined_at: datetime | None
    needs: list[NeedCardOut]


class MissionaryPhotoOut(Schema):
    id: str
    url: str
    alt_text: str | None


class MissionaryAdminOut(Schema):
    id: str
    slug: str
    public_name: str
    is_sensitive: bool
    public_location: str | None
    region: RegionOut
    ministry_focus: str | None
    bio: str
    photo: MissionaryPhotoOut | None
    is_active: bool
    monthly_target_minor: Minor
    monthly_target_currency: Currency
    updated_at: datetime


class MissionaryUpsertIn(Schema):
    public_name: str = Field(min_length=2, max_length=120)
    region_slug: str
    # Protected unless staff say otherwise: JLICI's field is the Sahel.
    is_sensitive: bool = True
    photo_media_id: str | None = None
    public_location: str | None = Field(default=None, max_length=120)
    ministry_focus: str | None = Field(default=None, max_length=200)
    bio: str = Field(min_length=20, max_length=8000)
    monthly_target_minor: int = Field(default=0, ge=0)
    monthly_target_currency: Currency = Currency.NGN
    is_active: bool = True
