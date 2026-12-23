"""Checks and stores the photos hosts add."""

import asyncio
from pathlib import Path
from typing import Protocol

from app.core.config import get_settings

MAX_BYTES = 4_000_000
MIN_LONG_EDGE, MAX_LONG_EDGE = 800, 4096
START_OF_SCAN, END_OF_IMAGE = 0xDA, 0xD9
COMMENT, APP0, APP15 = 0xFE, 0xE0, 0xEF
# Needed to show the right colours. Every other extra may hold where or when a photo was taken.
COLOUR_PROFILE, ADOBE = 0xE2, 0xEE


class BadPhotoError(Exception):
    """The message is written for the person adding the photo."""


def clean_jpeg(data: bytes) -> bytes:
    """Returns the picture without hidden details, such as the place it was taken.

    A phone photo often holds the exact spot, which would give away a home's address.
    """
    broken = BadPhotoError("That file isn't a photo we can read. Try a JPEG, PNG or WebP.")
    if not data.startswith(b"\xff\xd8"):
        raise broken
    kept = bytearray(b"\xff\xd8")
    at, long_edge = 2, 0
    while at + 4 <= len(data) and data[at] == 0xFF:
        marker = data[at + 1]
        if marker == 0xFF:  # Padding.
            at += 1
            continue
        end = at + 2 + int.from_bytes(data[at + 2 : at + 4])
        if end > len(data) or end < at + 4:
            raise broken
        is_size = 0xC0 <= marker <= 0xCF and marker not in {0xC4, 0xC8, 0xCC}
        if is_size and end >= at + 9:
            height, width = (int.from_bytes(data[i : i + 2]) for i in (at + 5, at + 7))
            long_edge = max(height, width)
        if marker == START_OF_SCAN:
            end = _find_scan_end(data, end)
        if not _is_extra(marker, data[at + 4 : end]):
            kept += data[at:end]
        at = end
        if data[at : at + 2] == bytes([0xFF, END_OF_IMAGE]):
            _check_size(long_edge)
            # Anything after the picture is left behind.
            return bytes(kept) + data[at : at + 2]
    raise broken


def _is_extra(marker: int, body: bytes) -> bool:
    if marker == COLOUR_PROFILE:
        return not body.startswith(b"ICC_PROFILE\0")
    return marker == COMMENT or (APP0 < marker <= APP15 and marker != ADOBE)


def _find_scan_end(data: bytes, at: int) -> int:
    """The next real marker. Inside a scan, FF 00 is plain data and FF D0 to D7 are restarts."""
    while (at := data.find(b"\xff", at)) != -1 and at + 1 < len(data):
        if data[at + 1] == 0 or 0xD0 <= data[at + 1] <= 0xD7:
            at += 2
        elif data[at + 1] == 0xFF:
            at += 1
        else:
            return at
    return len(data)


def _check_size(long_edge: int) -> None:
    if long_edge < MIN_LONG_EDGE:
        raise BadPhotoError(
            f"That photo is too small. Use one at least {MIN_LONG_EDGE} pixels wide."
        )
    if long_edge > MAX_LONG_EDGE:
        raise BadPhotoError(f"That photo is too large. Use one under {MAX_LONG_EDGE} pixels wide.")


class PhotoStore(Protocol):
    async def save(self, name: str, data: bytes) -> None: ...

    async def read(self, name: str) -> bytes | None: ...

    async def delete(self, name: str) -> None: ...


class FolderStore:
    """For one computer. Hosting needs shared storage instead, behind the same three calls."""

    def __init__(self, folder: Path) -> None:
        self._folder = folder

    async def save(self, name: str, data: bytes) -> None:
        def write() -> None:
            self._folder.mkdir(parents=True, exist_ok=True)
            (self._folder / name).write_bytes(data)

        await asyncio.to_thread(write)

    async def read(self, name: str) -> bytes | None:
        try:
            return await asyncio.to_thread((self._folder / name).read_bytes)
        except FileNotFoundError:
            return None

    async def delete(self, name: str) -> None:
        await asyncio.to_thread((self._folder / name).unlink, missing_ok=True)


def get_photo_store() -> PhotoStore:
    return FolderStore(get_settings().photo_dir)
