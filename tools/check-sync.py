#!/usr/bin/env python3
"""Check that the READMEs of the Paperust repositories and this site agree.

Run from anywhere, after `astro build` (the site links are resolved against dist/):

    python3 tools/check-sync.py [ROOT]

ROOT is the directory that holds the sibling checkouts (default: the parent of this repository).
Checks:

1. Every repository in the Repositories table of developers/architecture.md is a sibling checkout
   with a README.md whose first line after the title is the description used on the site.
2. The Repositories table of paperust/README.md lists the same repositories with the same
   descriptions.
3. The sync table of this README names every repository, and every page it links exists.
4. Every repository the Features page links to is in the Repositories table and checked out.
5. Every link to the site in a README (of a repository, or of a crate in crates/ of paperust)
   resolves to a built page in dist/ (and to a heading id
   when it has a fragment).
6. Every repository has AGENTS.md and a CLAUDE.md that imports it.

Standard library only; prints one line per problem and exits with status 1 if there is any.
"""

import re
import sys
from pathlib import Path

SITE_URL = "https://paperust.com"
SITE = Path(__file__).resolve().parent.parent
DOCS = SITE / "src" / "content" / "docs"
DIST = SITE / "dist"

ROW = re.compile(
    r"^\|\s*\[([a-z0-9-]+)\]\(https://github\.com/paperust/\1\)\s*\|\s*(.+?)\s*\|\s*$"
)
SITE_LINK = re.compile(re.escape(SITE_URL) + r"(/[^\s)>\]\"'`]*)?")
REPO_LINK = re.compile(r"https://github\.com/paperust/([a-z0-9-]+)")


def repo_table(path: Path) -> dict[str, str]:
    """The rows `| [name](https://github.com/paperust/name) | description |` of a Markdown file."""
    rows = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        m = ROW.match(line)
        if m:
            rows[m.group(1)] = m.group(2)
    return rows


def first_line(readme: Path) -> str | None:
    """The first non-empty line after the `# title` line, without a trailing period."""
    lines = readme.read_text(encoding="utf-8").splitlines()
    for i, line in enumerate(lines):
        if line.startswith("# "):
            for rest in lines[i + 1 :]:
                if rest.strip():
                    return rest.strip().removesuffix(".")
            return None
    return None


def resolve(path: str, fragment: str) -> str | None:
    """None if a site path and fragment resolve in dist/, else what is missing."""
    rel = path.strip("/")
    if rel and not fragment and (DIST / rel).is_file():  # a screenshot, for example
        return None
    page = DIST / rel / "index.html" if rel else DIST / "index.html"
    if not page.is_file():
        alt = DIST / f"{rel}.html"
        if not (rel and alt.is_file()):
            return f"no page dist/{page.relative_to(DIST)}"
        page = alt
    if fragment and f'id="{fragment}"' not in page.read_text(encoding="utf-8"):
        return f"no heading #{fragment} in dist/{page.relative_to(DIST)}"
    return None


def main() -> int:
    root = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else SITE.parent
    errors: list[str] = []
    checked = 0

    arch = DOCS / "developers" / "architecture.md"
    repos = repo_table(arch)
    if not repos:
        print(f"error: no Repositories table in {arch}")
        return 1

    # 1. Sibling checkouts and README first lines.
    for name, desc in repos.items():
        readme = root / name / "README.md"
        if not readme.is_file():
            errors.append(f"{name}: no sibling checkout with README.md at {readme}")
            continue
        line = first_line(readme)
        if line != desc:
            errors.append(
                f"{name}/README.md: first line differs from the site\n  site:   {desc}\n  README: {line}"
            )
        checked += 1

    # 2. The repository map of the firmware README.
    main_readme = root / "paperust" / "README.md"
    if main_readme.is_file():
        listed = repo_table(main_readme)
        for name in sorted(repos.keys() - listed.keys()):
            errors.append(
                f"paperust/README.md: repository {name} missing from the table"
            )
        for name in sorted(listed.keys() - repos.keys()):
            errors.append(f"paperust/README.md: repository {name} is not on the site")
        for name in sorted(repos.keys() & listed.keys()):
            if listed[name] != repos[name]:
                errors.append(
                    f"paperust/README.md: description of {name} differs from the site"
                )

    # 3. The sync table of this README.
    own = (SITE / "README.md").read_text(encoding="utf-8")
    sync = own.split("## Keeping docs in sync", 1)[-1]
    for name in repos:
        if f"`{name}`" not in sync:
            errors.append(
                f"paperust-site/README.md: repository {name} missing from the sync table"
            )
    for target in re.findall(r"\]\((src/content/docs/[^)#]+)", sync):
        if not (SITE / target).is_file():
            errors.append(
                f"paperust-site/README.md: sync table links missing page {target}"
            )

    # 4. Repositories referenced by the Features page.
    features = (DOCS / "features.md").read_text(encoding="utf-8")
    for name in sorted(set(REPO_LINK.findall(features))):
        if name not in repos:
            errors.append(
                f"features.md: links {name}, which is not in the Repositories table"
            )
        elif not (root / name).is_dir():
            errors.append(f"features.md: links {name}, which is not checked out")

    # 5. Site links in the READMEs.
    if not (DIST / "index.html").is_file():
        errors.append("dist/ is not built: run `bun --bun astro build` first")
    else:
        # The READMEs of the repositories, and of the crates in crates/ of paperust.
        readmes = [(name, root / name / "README.md") for name in repos]
        readmes += [
            (f"paperust/{p.parent.relative_to(root / 'paperust').as_posix()}", p)
            for p in sorted((root / "paperust" / "crates").glob("*/README.md"))
        ]
        for name, readme in readmes:
            if not readme.is_file():
                continue
            for m in SITE_LINK.finditer(readme.read_text(encoding="utf-8")):
                path, _, fragment = (m.group(1) or "/").partition("#")
                problem = resolve(path, fragment)
                checked += 1
                if problem:
                    errors.append(f"{name}/README.md: {m.group(0)}: {problem}")

    # 6. Contributor rules.
    for name in repos:
        repo = root / name
        if not repo.is_dir():
            continue
        if not (repo / "AGENTS.md").is_file():
            errors.append(f"{name}: no AGENTS.md")
        claude = repo / "CLAUDE.md"
        if (
            not claude.is_file()
            or claude.read_text(encoding="utf-8").strip() != "@AGENTS.md"
        ):
            errors.append(f"{name}: CLAUDE.md must contain only @AGENTS.md")

    for e in errors:
        print(f"error: {e}")
    print(f"{len(repos)} repositories, {checked} checks, {len(errors)} problems")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
