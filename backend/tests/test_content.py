import io
from pathlib import Path

import pytest
from httpx import AsyncClient, Response
from PIL import Image

from app.core.config import get_settings
from app.services.media import cloudinary_signature
from tests.conftest import login, make_user

GPS_IFD, MAKE = 0x8825, 0x010F


def _photo(size: tuple[int, int] = (640, 480)) -> bytes:
    """A JPEG with a camera name and a GPS position, like a phone would save."""
    exif = Image.Exif()
    exif[MAKE] = "SecretPhone"
    exif.get_ifd(GPS_IFD).update({1: "N", 2: (13.0, 30.0, 0.0), 3: "E", 4: (2.0, 6.0, 0.0)})
    out = io.BytesIO()
    Image.new("RGB", size, "navy").save(out, "JPEG", exif=exif)
    return out.getvalue()


async def _upload(
    client: AsyncClient, data: bytes, name: str = "a.jpg", alt: str = "A well"
) -> Response:
    return await client.post("/admin/media", files={"file": (name, data)}, data={"altText": alt})


@pytest.fixture(autouse=True)
def media_dir(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    monkeypatch.setattr(get_settings(), "media_dir", str(tmp_path))
    return tmp_path


async def test_photo_upload_strips_location(client: AsyncClient, media_dir: Path) -> None:
    raw = _photo((3000, 1500))
    before = Image.open(io.BytesIO(raw)).getexif()
    assert before.get_ifd(GPS_IFD) and before[MAKE] == "SecretPhone"

    await make_user("media-editor@example.org", ["CONTENT_EDITOR"])
    await login(client, "media-editor@example.org")
    r = await _upload(client, raw)
    assert r.status_code == 201, r.text
    assert (r.json()["width"], r.json()["height"]) == (2400, 1200)

    saved = media_dir / r.json()["url"].rsplit("/", 1)[1]
    assert not dict(Image.open(saved).getexif())
    assert b"SecretPhone" not in saved.read_bytes()


async def test_upload_rejects_bad_files(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    assert (await _upload(client, _photo())).status_code == 401
    await make_user("media-reject@example.org", ["CONTENT_EDITOR"])
    await login(client, "media-reject@example.org")
    fake = await _upload(client, b"<script>alert(1)</script>", "photo.jpg")
    assert fake.status_code == 422
    assert (await _upload(client, _photo()[:400])).status_code == 422  # cut off mid-file
    with monkeypatch.context() as m:
        m.setattr("app.api.v1.content.MAX_UPLOAD_BYTES", 100)
        assert (await _upload(client, _photo())).status_code == 413
    with monkeypatch.context() as m:
        m.setattr(get_settings(), "app_env", "staging")
        assert (await _upload(client, _photo())).status_code == 503


async def test_album_is_public_only_when_published(client: AsyncClient) -> None:
    await make_user("album-editor@example.org", ["CONTENT_EDITOR"])
    await login(client, "album-editor@example.org")
    a = (await _upload(client, _photo())).json()["id"]
    b = (await _upload(client, _photo(), alt="A school")).json()["id"]
    body = {"title": "Field visit", "category": "Outreach", "isPublished": True}
    assert (await client.post("/admin/albums", json=body)).status_code == 422  # no photos

    body |= {"items": [{"mediaId": b, "caption": "Class"}, {"mediaId": a}], "isPublished": False}
    album = (await client.post("/admin/albums", json=body)).json()
    assert [p["mediaId"] for p in album["photos"]] == [b, a]
    assert album["slug"] not in [x["slug"] for x in (await client.get("/albums")).json()]

    body |= {"items": [{"mediaId": a}], "isPublished": True}
    r = await client.patch(f"/admin/albums/{album['id']}", json=body)
    assert r.status_code == 200, r.text
    [live] = [x for x in (await client.get("/albums")).json() if x["slug"] == album["slug"]]
    assert [p["alt"] for p in live["photos"]] == ["A well"]

    bad = {**body, "items": [{"mediaId": "nope"}]}
    assert (await client.patch(f"/admin/albums/{album['id']}", json=bad)).status_code == 422


async def test_reports_need_a_pdf(client: AsyncClient) -> None:
    await make_user("report-editor@example.org", ["ADMIN"])
    await login(client, "report-editor@example.org")
    photo = (await _upload(client, _photo())).json()["id"]
    pdf = (await _upload(client, b"%PDF-1.4 sample", "r.pdf", "Bulletin")).json()["id"]
    body = {"title": "Harvest Bulletin", "period": "2026-Q4"}
    wrong = await client.post("/admin/reports", json={**body, "mediaId": photo})
    assert wrong.status_code == 422
    report = (await client.post("/admin/reports", json={**body, "mediaId": pdf})).json()
    assert report["id"] not in [x["id"] for x in (await client.get("/reports")).json()]
    await client.patch(f"/admin/reports/{report['id']}", json={**body, "isPublished": True})
    assert report["id"] in [x["id"] for x in (await client.get("/reports")).json()]


async def test_content_is_checked_before_saving(client: AsyncClient) -> None:
    await make_user("text-editor@example.org", ["CONTENT_EDITOR"])
    await login(client, "text-editor@example.org")
    key = "/admin/content/give.money_breakdown"
    bad = [{"label": "Field workers", "percent": 95}, {"label": "Operations", "percent": 10}]
    r = await client.put(key, json={"data": {"items": bad}})
    assert r.status_code == 422 and "100" in r.json()["title"]
    good = [{"label": "Field workers", "percent": 95}, {"label": "Operations", "percent": 5}]
    assert (await client.put(key, json={"data": {"items": good}})).status_code == 200
    live = (await client.get("/content/give.money_breakdown")).json()
    assert live["data"]["items"] == good

    over = {"familiesCovered": 201, "familiesTarget": 200, "ngnPerUsd": 1400}
    r = await client.put("/admin/content/welfare.progress", json={"data": over})
    assert r.status_code == 422
    assert (await client.put("/admin/content/other", json={"data": {}})).status_code == 404


async def test_content_is_closed_to_other_staff(client: AsyncClient) -> None:
    await make_user("coordinator-only@example.org", ["FIELD_COORDINATOR"])
    await login(client, "coordinator-only@example.org")
    for path in ("/admin/content", "/admin/albums", "/admin/reports"):
        assert (await client.get(path)).status_code == 403


async def test_protected_missionary_never_has_a_photo(client: AsyncClient) -> None:
    await make_user("photo-coordinator@example.org", ["FIELD_COORDINATOR"])
    await login(client, "photo-coordinator@example.org")
    photo = (await _upload(client, _photo(), alt="Portrait")).json()
    body = {
        "publicName": "Brother P.",
        "regionSlug": "central-sahel",
        "bio": "Teaches trades and shares the Scriptures with young people.",
        "photoMediaId": photo["id"],
    }
    refused = await client.post("/admin/missionaries", json=body)  # protected by default
    assert refused.status_code == 422
    made = (await client.post("/admin/missionaries", json={**body, "isSensitive": False})).json()
    assert (await client.get("/missionaries/brother-p")).json()["photo"] == photo["url"]
    # Turning protection on detaches the photo, not just hides it.
    protect = {**body, "isSensitive": True, "photoMediaId": None}
    r = await client.patch(f"/admin/missionaries/{made['id']}", json=protect)
    assert r.json()["photo"] is None


def test_cloudinary_signature_matches_their_documented_example() -> None:
    params = {
        "eager": "w_400,h_300,c_pad|w_260,h_200,c_crop",
        "public_id": "sample_image",
        "timestamp": "1315060510",
    }
    assert cloudinary_signature(params, "abcd") == "bfd09f95f331f558cbd1320e67aa8d488770583e"
