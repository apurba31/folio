#!/usr/bin/env python3
"""
Build infra/minio/seed-covers/ tree for MinIO mirroring.

Keys match Flyway V3__seed_data.sql cover_object_key values
(e.g. covers/meditations/main.jpg).

Run from repo root: python infra/minio/prepare_seed_covers.py
"""
from __future__ import annotations

import base64
import shutil
from pathlib import Path

# Minimal valid 1x1 JPEG (grey) — keeps the repo small and works everywhere.
_MINIMAL_JPEG_B64 = (
    "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0a"
    "HBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBkNDRkUHRQUFBQUFBQUFBQU"
    "FBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAABAAEDASIAAhEBAxEB/8QAFQAB"
    "AQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/"
    "xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCwAA8A/9k="
)

# Slugs must match V3__seed_data.sql cover_object_key paths (covers/<slug>/main.jpg).
COVER_SLUGS: tuple[str, ...] = (
    "meditations",
    "discourses",
    "enchiridion",
    "labyrinths",
    "aleph",
    "invisible-cities",
    "winters-night",
    "disquiet",
    "geb",
    "strange-loop",
    "glass-bead-game",
    "steppenwolf",
    "letters-young-poet",
    "duino-elegies",
    "neruda-twenty",
    "residence-on-earth",
    "hero-thousand-faces",
    "masks-primitive",
    "masks-oriental",
    "italian-folktales",
)


def main() -> None:
    script_dir = Path(__file__).resolve().parent
    seed_root = script_dir / "seed-covers"
    covers_dir = seed_root / "covers"
    jpeg_bytes = base64.b64decode(_MINIMAL_JPEG_B64)

    placeholder_file = script_dir / "seed" / "placeholder.jpg"
    placeholder_file.parent.mkdir(parents=True, exist_ok=True)
    placeholder_file.write_bytes(jpeg_bytes)

    for slug in COVER_SLUGS:
        dest_dir = covers_dir / slug
        dest_dir.mkdir(parents=True, exist_ok=True)
        dest_file = dest_dir / "main.jpg"
        shutil.copyfile(placeholder_file, dest_file)

    print(f"Wrote {len(COVER_SLUGS)} cover files under {covers_dir}")
    print(f"Updated template at {placeholder_file}")


if __name__ == "__main__":
    main()
