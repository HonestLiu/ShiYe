#!/usr/bin/env python3
"""Collect exactly one installer per platform and the browser extension."""
import shutil
import sys
import zipfile
from pathlib import Path

source, destination = map(Path, sys.argv[1:])
expected = {
    "macos": ".dmg",
    "windows": ".exe",
    "linux": ".deb",
    "extension": ".zip",
}
destination.mkdir(parents=True, exist_ok=True)
names = set()
for platform, suffix in expected.items():
    matches = [p for p in (source / platform).rglob("*") if p.is_file() and p.suffix.lower() == suffix]
    if len(matches) != 1:
        raise SystemExit(f"{platform}: expected exactly one {suffix} file; found {len(matches)}")
    asset = matches[0]
    if asset.stat().st_size == 0:
        raise SystemExit(f"{platform}: empty file: {asset}")
    if asset.name in names:
        raise SystemExit(f"Duplicate release filename: {asset.name}")
    if platform == "extension":
        with zipfile.ZipFile(asset) as archive:
            if "manifest.json" not in archive.namelist() or archive.testzip() is not None:
                raise SystemExit("Browser extension archive is invalid or missing manifest.json")
    names.add(asset.name)
    shutil.copy2(asset, destination / asset.name)
    print(f"{platform}: {asset.name} ({asset.stat().st_size} bytes)")
