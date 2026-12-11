"""Create the installable archive from the built Vault View entry points."""

import argparse
import hashlib
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parent.parent
FILES = (
    "__init__.py",
    "plugin.js",
    "desktop/plugin.js",
    "plugin.yaml",
    "README.md",
    "README.fr.md",
    "CHAT-NOTES.md",
    "CHANGELOG.md",
    "ARCHITECTURE.md",
    "LICENSE",
    "THIRD-PARTY-NOTICES.txt",
    "assets/banner.png",
)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    args = parser.parse_args()
    if (ROOT / "plugin.js").read_bytes() != (ROOT / "desktop/plugin.js").read_bytes():
        parser.error("The two Desktop entry points differ. Rebuild before packing.")
    for filename in FILES:
        if not (ROOT / filename).is_file():
            parser.error(f"Missing distribution file: {filename}")
    with ZipFile(args.archive, "x", compression=ZIP_DEFLATED) as archive:
        for filename in FILES:
            archive.write(ROOT / filename, f"vault-view/{filename}")
    print(hashlib.sha256(args.archive.read_bytes()).hexdigest())


if __name__ == "__main__":
    main()
