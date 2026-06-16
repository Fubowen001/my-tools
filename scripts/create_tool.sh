#!/usr/bin/env bash
set -euo pipefail

TOOL_NAME="${1:-}"
CATEGORY="${2:-}"

if [[ -z "$TOOL_NAME" ]]; then
  echo "Usage: $0 <tool-name> [category]"
  echo ""
  echo "Examples:"
  echo "  $0 my-tool              # creates tools/my-tool/"
  echo "  $0 my-tool browser      # creates tools/browser/my-tool/"
  exit 1
fi

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

if [[ -n "$CATEGORY" ]]; then
  TOOL_DIR="$REPO_ROOT/tools/$CATEGORY/$TOOL_NAME"
else
  TOOL_DIR="$REPO_ROOT/tools/$TOOL_NAME"
fi

if [[ -d "$TOOL_DIR" ]]; then
  echo "Error: tool directory already exists: $TOOL_DIR"
  exit 1
fi

mkdir -p "$TOOL_DIR"/{src,tests,examples,assets}

cat > "$TOOL_DIR/README.md" << EOF
# ${TOOL_NAME}

> 工具简介（请修改）

## 功能说明

- 待补充

## 安装方法

待补充

## 使用方法

待补充

## 示例

待补充

## 更新记录

详见 [CHANGELOG.md](CHANGELOG.md)
EOF

cat > "$TOOL_DIR/CHANGELOG.md" << 'EOF'
# 更新日志

## v1.0.0

- 首次发布
EOF

cp "$REPO_ROOT/LICENSE" "$TOOL_DIR/LICENSE"

touch "$TOOL_DIR/tests/.gitkeep"
touch "$TOOL_DIR/examples/.gitkeep"
touch "$TOOL_DIR/assets/.gitkeep"

echo "Created tool: $TOOL_DIR"
echo ""
echo "Next steps:"
echo "  1. Edit $TOOL_DIR/README.md"
echo "  2. Add source code to $TOOL_DIR/src/"
echo "  3. Run: python scripts/generate_tools_index.py"
