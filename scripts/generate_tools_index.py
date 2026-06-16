#!/usr/bin/env python3
"""Scan tools/ and generate tools/README.md index."""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
TOOLS_DIR = REPO_ROOT / "tools"
OUTPUT_FILE = TOOLS_DIR / "README.md"

REQUIRED_ENTRIES = ("README.md", "CHANGELOG.md", "src", "tests", "examples")
CATEGORIES = {"browser", "github", "ai", "crawler", "automation", "data", "misc"}


def is_tool_dir(path: Path) -> bool:
    if not path.is_dir():
        return False
    return all((path / entry).exists() for entry in REQUIRED_ENTRIES)


def find_tool_dirs(base: Path) -> list[Path]:
    tools: list[Path] = []
    if not base.exists():
        return tools

    for child in sorted(base.iterdir()):
        if not child.is_dir() or child.name.startswith("."):
            continue
        if is_tool_dir(child):
            tools.append(child)
        else:
            tools.extend(find_tool_dirs(child))
    return tools


def parse_readme(readme: Path) -> tuple[str, str, str]:
    text = readme.read_text(encoding="utf-8")
    lines = text.splitlines()

    title = readme.parent.name
    for line in lines:
        if line.startswith("# "):
            title = line[2:].strip()
            break

    description = ""
    past_title = False
    for line in lines:
        if line.startswith("# "):
            past_title = True
            continue
        if not past_title:
            continue
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        if stripped.startswith(">"):
            description = stripped.lstrip("> ").strip()
            break
        description = stripped
        break

    status = "stable"
    status_match = re.search(r"状态[：:]\s*(\w+)", text)
    if status_match:
        status = status_match.group(1)
    elif re.search(r"\b(draft|beta|deprecated|stable)\b", text, re.I):
        m = re.search(r"\b(draft|beta|deprecated|stable)\b", text, re.I)
        if m:
            status = m.group(1).lower()

    return title, description, status


def get_category(tool_dir: Path) -> str:
    parent = tool_dir.parent
    if parent.name in CATEGORIES:
        return parent.name
    if parent == TOOLS_DIR:
        return "misc"
    return parent.name


def generate_index() -> str:
    tool_dirs = find_tool_dirs(TOOLS_DIR)
    rows: list[tuple[str, str, str, str, str]] = []

    for tool_dir in tool_dirs:
        name = tool_dir.name
        rel_path = tool_dir.relative_to(TOOLS_DIR).as_posix()
        title, description, status = parse_readme(tool_dir / "README.md")
        category = get_category(tool_dir)
        link = f"[{title}]({rel_path}/)"
        rows.append((name, category, status, description or "—", link))

    lines = [
        "# 工具列表",
        "",
        "> 本文件由 `scripts/generate_tools_index.py` 自动生成，请勿手工编辑。",
        "",
        "| 工具名称 | 分类 | 状态 | 描述 |",
        "|---------|------|------|------|",
    ]

    for name, category, status, description, link in rows:
        desc = description.replace("|", "\\|")
        lines.append(f"| {link} | {category} | {status} | {desc} |")

    if not rows:
        lines.append("| _暂无工具_ | — | — | — |")

    lines.append("")
    return "\n".join(lines)


def validate_tools() -> list[str]:
    errors: list[str] = []
    if not TOOLS_DIR.exists():
        return errors

    def check_dir(path: Path, prefix: str) -> None:
        for child in sorted(path.iterdir()):
            if not child.is_dir() or child.name.startswith("."):
                continue
            if is_tool_dir(child):
                for entry in REQUIRED_ENTRIES:
                    if not (child / entry).exists():
                        errors.append(f"{child.relative_to(REPO_ROOT)}: missing {entry}")
            else:
                has_tool_like = any(
                    (child / e).exists() for e in ("README.md", "CHANGELOG.md", "src")
                )
                if has_tool_like:
                    for entry in REQUIRED_ENTRIES:
                        if not (child / entry).exists():
                            errors.append(f"{child.relative_to(REPO_ROOT)}: missing {entry}")
                else:
                    check_dir(child, prefix)

    check_dir(TOOLS_DIR, "")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate tools/README.md index")
    parser.add_argument(
        "--check",
        action="store_true",
        help="Verify tools structure and that index is up to date",
    )
    parser.add_argument(
        "--validate",
        action="store_true",
        help="Validate all tool directories have required structure",
    )
    args = parser.parse_args()

    if args.validate or args.check:
        errors = validate_tools()
        if errors:
            print("Tool structure validation failed:", file=sys.stderr)
            for err in errors:
                print(f"  - {err}", file=sys.stderr)
            return 1

    content = generate_index()

    if args.check:
        if not OUTPUT_FILE.exists():
            print("tools/README.md does not exist. Run generate_tools_index.py", file=sys.stderr)
            return 1
        existing = OUTPUT_FILE.read_text(encoding="utf-8")
        if existing != content:
            print("tools/README.md is out of date. Run: python scripts/generate_tools_index.py", file=sys.stderr)
            return 1
        print("tools/README.md is up to date.")
        return 0

    TOOLS_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_FILE.write_text(content, encoding="utf-8")
    print(f"Generated {OUTPUT_FILE.relative_to(REPO_ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
