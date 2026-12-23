import os
import re
import subprocess
import sys
from pathlib import Path

import pytest

APP = Path(__file__).parent.parent / "app"


def test_modules_only_use_each_other_through_their_front_door() -> None:
    """`from app.modules.users import User` is fine. Reaching into `users.models` is not."""
    problems = [
        f"{file.relative_to(APP)} imports {module}.{inner}"
        for file in APP.glob("modules/*/*.py")
        for module, inner in re.findall(r"from app\.modules\.(\w+)\.(\w+)", file.read_text())
        if module != file.parent.name
    ]
    assert problems == []


@pytest.mark.integration
def test_migrations_match_the_models(database_url: str) -> None:
    result = subprocess.run(
        [sys.executable, "-m", "alembic", "check"],
        cwd=APP.parent,
        env=os.environ | {"DATABASE_URL": database_url},
        capture_output=True,
        text=True,
        check=False,
    )
    assert result.returncode == 0, result.stdout + result.stderr
