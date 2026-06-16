# AGENTS.md

这是一个多工具仓库（Monorepo），用于管理多个可独立开发、维护与发布的工具。

## 规则

1. 所有工具放在 `tools` 目录下
2. 一个工具一个目录
3. 工具必须独立运行
4. 禁止跨工具依赖
5. 创建工具时自动更新 `tools/README.md`（运行 `python scripts/generate_tools_index.py`）
6. 发布时更新 `CHANGELOG.md`
7. 遵循本仓库目录规范

## 工具目录结构

```text
tools/
└── [分类]/
    └── 工具名称/
        ├── README.md
        ├── CHANGELOG.md
        ├── LICENSE
        ├── src/
        ├── tests/
        ├── examples/
        └── assets/
```

## 创建新工具

```bash
./scripts/create_tool.sh <工具名> [分类]
```

创建后运行索引生成：

```bash
python scripts/generate_tools_index.py
```

## 发布

使用语义化版本，Git Tag 格式：

```text
tool-<工具名>-v<版本号>
```

例如：`tool-xhs-bulk-delete-v1.0.0`
