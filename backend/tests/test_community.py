from httpx import AsyncClient

from tests.conftest import login, make_user

_MSG = {
    "name": "Ada Obi",
    "email": "Ada@Example.org",
    "category": "CHURCH_PARTNERSHIP",
    "message": "Our church would like to adopt a missionary family.",
}


async def test_contact_is_routed_and_lands_in_the_inbox(client: AsyncClient) -> None:
    r = await client.post("/contact", json=_MSG)
    assert r.status_code == 202
    assert r.json() == {"received": True, "routedTo": "our partnerships team"}

    await make_user("inbox-admin@example.org", ["ADMIN"])
    await login(client, "inbox-admin@example.org")
    inbox = (await client.get("/admin/contact", params={"category": "CHURCH_PARTNERSHIP"})).json()
    assert inbox["meta"]["total"] >= 1
    msg = inbox["data"][0]
    assert msg["email"] == "ada@example.org"
    assert msg["isResolved"] is False

    done = await client.patch(f"/admin/contact/{msg['id']}", json={"isResolved": True})
    assert done.status_code == 200 and done.json()["isResolved"] is True
    still_open = (await client.get("/admin/contact")).json()["data"]
    assert msg["id"] not in [m["id"] for m in still_open]


async def test_contact_honeypot_and_validation(client: AsyncClient) -> None:
    bot = await client.post("/contact", json={**_MSG, "name": "Bot", "website": "http://spam"})
    assert bot.status_code == 202  # looks fine to the bot …

    await make_user("inbox-check@example.org", ["ADMIN"])
    await login(client, "inbox-check@example.org")
    inbox = (await client.get("/admin/contact", params={"pageSize": 100})).json()["data"]
    assert all(m["name"] != "Bot" for m in inbox)  # … but nothing is stored

    short = await client.post("/contact", json={**_MSG, "message": "hi"})
    assert short.status_code == 422


async def test_inbox_is_staff_only(client: AsyncClient) -> None:
    assert (await client.get("/admin/contact")).status_code == 401
    await make_user("prayer-only@example.org", ["PRAYER_COORDINATOR"])
    await login(client, "prayer-only@example.org")
    assert (await client.get("/admin/contact")).status_code == 403


async def test_missionary_directory_and_profile(client: AsyncClient) -> None:
    listing = (await client.get("/missionaries")).json()
    assert len(listing) >= 3
    sensitive = next(m for m in listing if m["isSensitive"])
    assert sensitive["photo"] is None
    assert "legalNameEnc" not in sensitive and "fieldLocationEnc" not in sensitive

    one = (await client.get(f"/missionaries/{sensitive['slug']}")).json()
    assert one["openNeedCount"] == len(one["needs"])
    assert all(n["status"] in ("OPEN", "PARTIALLY_FUNDED") for n in one["needs"])

    region = listing[0]["region"]["slug"]
    filtered = (await client.get("/missionaries", params={"region": region})).json()
    assert filtered and all(m["region"]["slug"] == region for m in filtered)

    assert (await client.get("/missionaries/no-such-person")).status_code == 404


async def test_missionary_admin_create_update(client: AsyncClient) -> None:
    await make_user("field-lead@example.org", ["FIELD_COORDINATOR"])
    await login(client, "field-lead@example.org")
    body = {
        "publicName": "Sister T.",
        "regionSlug": "western-sahel",
        "isSensitive": True,
        "publicLocation": "Western Sahel",
        "bio": "Serves among unreached villages, teaching literacy and the Scriptures.",
        "monthlyTargetMinor": 12000000,
    }
    created = await client.post("/admin/missionaries", json=body)
    assert created.status_code == 201, created.text
    m = created.json()
    assert m["slug"] == "sister-t" and m["monthlyTargetMinor"] == "12000000"

    updated = await client.patch(f"/admin/missionaries/{m['id']}", json={**body, "isActive": False})
    assert updated.json()["isActive"] is False
    assert (await client.get("/missionaries/sister-t")).status_code == 404  # inactive is hidden
