from typing import Literal, Self

from pydantic import BaseModel


def _group_indian(whole: int) -> str:
    digits = str(whole)
    head, tail = digits[:-3], digits[-3:]
    pairs: list[str] = []
    while head:
        pairs.insert(0, head[-2:])
        head = head[:-2]
    return ",".join([*pairs, tail])


class Money(BaseModel):
    """An exact amount in paise, with the text people should see."""

    minor: int
    currency: Literal["INR"] = "INR"
    text: str

    @classmethod
    def of(cls, minor: int) -> Self:
        whole, paise = divmod(minor, 100)
        return cls(minor=minor, text=f"₹{_group_indian(whole)}" + (f".{paise:02}" if paise else ""))
