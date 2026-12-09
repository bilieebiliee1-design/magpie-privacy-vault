#!/usr/bin/env python3
"""Build a reproducible, runtime-only stock Magpie plugin ZIP (stdlib only)."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
MEMBERS = (
    "LICENSE", "README.md", "README.zh-CN.md", "SECURITY.md", "package.json",
    "page/controller.js", "page/icon.svg", "page/index.html",
    "page/profile-store.js", "page/vault-crypto.js",
)
PREFIX = "magpie-privacy-vault/plugin/"


def required(condition, message):
    if not condition:
        raise ValueError(message)


def image():
    subprocess.run(["node", "build.mjs", "--check"], cwd=ROOT, check=True)
    files = {}
    for name in MEMBERS:
        source = ROOT / name
        required(source.resolve() == source and source.is_file(), f"Not a regular source: {name}")
        files[name] = source.read_bytes()

    pkg = json.loads(files["package.json"])
    required(pkg["name"] == "magpie-privacy-vault", "Package name changed")
    required(re.fullmatch(r"\d+\.\d+\.\d+", pkg["version"]), "Expected a release version")
    required(pkg["magpie"]["permissions"] == [], "Unexpected host permissions")
    required(not ({"main", "exports", "bin", "dependencies", "optionalDependencies"} & pkg.keys()),
             "Expected a standalone page plugin")
    required(not ({"hooks", "panels", "actions"} & pkg["magpie"].keys()), "Unexpected host integration")
    required(not pkg["magpie"]["page"].get("service"), "Unexpected host service")
    required(pkg["magpie"]["page"]["file"] == "page/index.html", "Install entry point changed")
    required(pkg["magpie"]["page"]["icon"] == "page/icon.svg", "Unexpected page icon")
    required(set(pkg["files"]) == set(MEMBERS) - {"package.json"}, "Package file allowlists differ")
    required(files["page/controller.js"] == (ROOT / "src" / "controller.js").read_bytes(),
             "Bundled controller differs from source; run npm run build")

    output = io.BytesIO()
    with zipfile.ZipFile(output, "w") as z:
        for name in MEMBERS:
            info = zipfile.ZipInfo(PREFIX + name, (2000, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, files[name], compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    data = output.getvalue()
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        required(z.testzip() is None, "Archive integrity check failed")
        required(z.namelist() == [PREFIX + n for n in MEMBERS], "Archive entries differ")
        for name, contents in files.items():
            required(z.read(PREFIX + name) == contents, f"Archived bytes differ: {name}")
    return data


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="new .zip file (existing files are never replaced)")
    dest = parser.parse_args().output
    required(dest.suffix == ".zip", "Expect output with .zip suffix")
    data = image()
    with dest.open("xb") as stream:
        stream.write(data)
    print(f"{hashlib.sha256(data).hexdigest()}  {dest.name} ({len(data)} bytes)")
