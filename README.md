# my-tools

多工具仓库（Monorepo），用于管理多个可独立开发、维护与发布的工具。

每个工具均可单独运行，并可随时拆分为独立仓库。本仓库主要供 Cursor、Claude Code、Codex 等 AI 编程工具协作使用。

## 目录结构

```text
.
├── tools/          # 所有工具
├── scripts/        # 仓库脚本
├── docs/           # 文档
├── AGENTS.md       # AI 协作规范
└── .github/        # CI / Release
```

## 工具列表

详见 [tools/README.md](tools/README.md)。

## 快速开始

### 创建新工具

```bash
./scripts/create_tool.sh <工具名> [分类]
```

### 更新工具索引

```bash
python scripts/generate_tools_index.py
```

### 发布工具

```bash
git tag tool-<工具名>-v<版本号>
git push --tags
```

## 许可证

[MIT](LICENSE)
