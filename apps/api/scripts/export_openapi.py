"""Write the OpenAPI document that the TypeScript client is generated from."""

import json
from pathlib import Path

from app.main import app

TARGET = Path(__file__).resolve().parents[3] / "packages/api-client/openapi.json"

if __name__ == "__main__":
    TARGET.write_text(json.dumps(app.openapi(), indent=2, sort_keys=True) + "\n")
