# pgvector's image is multi-arch (Apple Silicon included); PostGIS is added on top.
FROM pgvector/pgvector:pg17
RUN apt-get update \
  && apt-get install -y --no-install-recommends postgresql-17-postgis-3 \
  && rm -rf /var/lib/apt/lists/*
