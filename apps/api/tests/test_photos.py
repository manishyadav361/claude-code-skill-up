from pathlib import Path

import pytest

from app.core.photos import BadPhotoError, clean_jpeg

SAMPLE = Path(__file__).parents[2] / "web/public/samples/lake-house.jpg"


@pytest.fixture(scope="module")
def photo() -> bytes:
    return SAMPLE.read_bytes()


def add_segment(photo: bytes, marker: int, body: bytes) -> bytes:
    size = (len(body) + 2).to_bytes(2)
    return photo[:2] + bytes([0xFF, marker]) + size + body + photo[2:]


def test_removes_the_place_a_photo_was_taken(photo: bytes) -> None:
    tagged = add_segment(photo, 0xE1, b"Exif\0\0GPS 9.6177,76.4301")
    tagged = add_segment(tagged, 0xFE, b"secret comment") + b"trailing secret"
    cleaned = clean_jpeg(tagged)
    assert b"GPS" not in cleaned
    assert b"secret" not in cleaned
    assert cleaned == clean_jpeg(photo)
    assert cleaned.endswith(b"\xff\xd9")


def test_keeps_the_colour_profile(photo: bytes) -> None:
    assert b"ICC_PROFILE\0abc" in clean_jpeg(add_segment(photo, 0xE2, b"ICC_PROFILE\0abc"))


@pytest.mark.parametrize("cut", [0, 2, 50, 5000])
def test_refuses_half_a_file(photo: bytes, cut: int) -> None:
    with pytest.raises(BadPhotoError):
        clean_jpeg(photo[:cut])


def test_refuses_other_files() -> None:
    for data in (b"<svg onload=alert(1)>", b"\x89PNG\r\n\x1a\n", b"\xff\xd8\xff\xe0\0\0"):
        with pytest.raises(BadPhotoError):
            clean_jpeg(data)


def test_refuses_a_tiny_photo(photo: bytes) -> None:
    at = next(i for i in range(len(photo)) if photo[i : i + 2] in {b"\xff\xc0", b"\xff\xc2"})
    tiny = photo[: at + 5] + (90).to_bytes(2) + (120).to_bytes(2) + photo[at + 9 :]
    with pytest.raises(BadPhotoError, match="too small"):
        clean_jpeg(tiny)
