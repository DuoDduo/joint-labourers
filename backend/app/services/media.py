"""Uploads. Every photo is decoded and re-encoded, so EXIF (GPS position, device, time) never
reaches storage: a photo's hidden location could expose a missionary in a sensitive area."""

import hashlib
import io
import time
import warnings
from dataclasses import dataclass
from pathlib import Path
from uuid import uuid4

import httpx
from anyio import to_thread
from PIL import Image, ImageOps, UnidentifiedImageError

from app.core.config import get_settings
from app.core.errors import ProblemError

MAX_UPLOAD_BYTES = 15 * 1024 * 1024
MAX_PIXELS = 50_000_000
MAX_SIDE = 2400
_FORMATS = ("JPEG", "PNG", "WEBP")


@dataclass(frozen=True)
class CleanFile:
    data: bytes
    kind: str  # image | pdf
    ext: str
    width: int | None = None
    height: int | None = None


@dataclass(frozen=True)
class StoredFile:
    provider: str
    public_id: str
    url: str


def _clean_image(raw: bytes) -> CleanFile:
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", Image.DecompressionBombWarning)
            img = Image.open(io.BytesIO(raw), formats=_FORMATS)
        if img.width * img.height > MAX_PIXELS:
            raise ProblemError(422, "image-too-large", "This photo has too many pixels")
        turned = ImageOps.exif_transpose(img)
        turned.thumbnail((MAX_SIDE, MAX_SIDE))
        # A fresh canvas carries pixels only: no EXIF, XMP or comments.
        clean = Image.new("RGB", turned.size, "white")
        rgba = turned.convert("RGBA")
        clean.paste(rgba, mask=rgba.getchannel("A"))
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, SyntaxError) as e:
        raise ProblemError(
            422, "unsupported-file", "Upload a JPEG, PNG or WebP photo, or a PDF"
        ) from e
    out = io.BytesIO()
    clean.save(out, "JPEG", quality=85, optimize=True, progressive=True)
    return CleanFile(out.getvalue(), "image", "jpg", clean.width, clean.height)


async def clean_upload(raw: bytes) -> CleanFile:
    if raw.startswith(b"%PDF-"):
        return CleanFile(raw, "pdf", "pdf")
    return await to_thread.run_sync(_clean_image, raw)


def cloudinary_signature(params: dict[str, str], secret: str) -> str:
    joined = "&".join(f"{k}={params[k]}" for k in sorted(params))
    # SHA-1 is what Cloudinary's upload API specifies.
    return hashlib.sha1(f"{joined}{secret}".encode()).hexdigest()  # noqa: S324


async def store(file: CleanFile) -> StoredFile:
    s = get_settings()
    name = uuid4().hex
    if s.cloudinary_cloud_name and s.cloudinary_api_key and s.cloudinary_api_secret:
        resource = "raw" if file.kind == "pdf" else "image"
        params = {
            "folder": "jlici",
            "public_id": f"{name}.pdf" if file.kind == "pdf" else name,
            "timestamp": str(int(time.time())),
        }
        signature = cloudinary_signature(params, s.cloudinary_api_secret)
        try:
            async with httpx.AsyncClient(timeout=60) as http:
                r = await http.post(
                    f"https://api.cloudinary.com/v1_1/{s.cloudinary_cloud_name}/{resource}/upload",
                    data={**params, "api_key": s.cloudinary_api_key, "signature": signature},
                    files={"file": (f"{name}.{file.ext}", file.data)},
                )
                r.raise_for_status()
                body = r.json()
        except httpx.HTTPError as e:
            raise ProblemError(502, "storage-failed", "Could not store the file. Try again") from e
        return StoredFile("cloudinary", body["public_id"], body["secure_url"])

    if s.app_env not in {"development", "test"}:
        # Hosted disks are wiped on every deploy, so never pretend a local save is safe there.
        raise ProblemError(503, "storage-not-configured", "File storage is not set up yet")
    filename = f"{name}.{file.ext}"
    folder = Path(s.media_dir)
    await to_thread.run_sync(lambda: folder.mkdir(parents=True, exist_ok=True))
    await to_thread.run_sync((folder / filename).write_bytes, file.data)
    return StoredFile("local", filename, f"{s.media_base_url}/{filename}")
