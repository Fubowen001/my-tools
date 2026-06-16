# 多工具仓库初始化规范

## 项目目标

这是一个用于管理多个独立工具的仓库（Monorepo）。

每个工具都应该：

* 独立开发
* 独立维护
* 独立发布
* 可以随时拆分成单独仓库

仓库主要供 Cursor、Claude Code、Codex 等 AI 编程工具协作使用。

---

# 仓库结构

```text
.
├── README.md
├── AGENTS.md
├── LICENSE
├── .gitignore

├── .cursor/
│   └── rules/
│       └── repository.mdc

├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── release.yml

├── docs/

├── scripts/
│   ├── create_tool.sh
│   └── generate_tools_index.py

└── tools/
    └── README.md
```

---

# 工具目录规范

每个工具必须放在 tools 目录下。

结构如下：

```text
tools/
└── 工具名称/
    ├── README.md
    ├── CHANGELOG.md
    ├── LICENSE
    ├── src/
    ├── tests/
    ├── examples/
    └── assets/
```

例如：

```text
tools/
└── xhs-bulk-delete/
    ├── README.md
    ├── CHANGELOG.md
    ├── src/
    ├── tests/
    ├── examples/
    └── assets/
```

---

# 工具开发规则

## 规则1：工具必须独立

禁止：

```python
from ../another-tool import something
```

不同工具之间不能相互依赖。

每个工具必须可以单独运行。

---

## 规则2：必须包含 README

README 至少包含：

* 工具介绍
* 功能说明
* 安装方法
* 使用方法
* 示例
* 更新记录

---

## 规则3：必须包含测试目录

即使暂时没有测试代码，也必须保留：

```text
tests/
```

---

## 规则4：必须维护更新日志

CHANGELOG.md 格式：

```markdown
# 更新日志

## v1.0.0

- 首次发布

## v1.1.0

- 修复删除失败问题
```

---

# 工具分类规范

当工具数量超过10个时，按分类管理：

```text
tools/
├── browser/
├── github/
├── ai/
├── crawler/
├── automation/
├── data/
└── misc/
```

例如：

```text
tools/
└── browser/
    └── xhs-bulk-delete/
```

---

# 工具索引

创建：

```text
tools/README.md
```

格式：

```markdown
# 工具列表

| 工具名称 | 分类 | 状态 | 描述 |
|---------|------|------|------|
```

示例：

```markdown
| xhs-bulk-delete | browser | stable | 小红书批量删除笔记 |
```

---

# 版本管理规范

使用语义化版本：

```text
主版本.次版本.修订版本
```

例如：

```text
1.0.0
1.1.0
1.1.1
2.0.0
```

---

# Git Tag 规范

格式：

```text
tool-工具名-v版本号
```

例如：

```bash
git tag tool-xhs-bulk-delete-v1.0.0
git push --tags
```

---

# GitHub Release 规范

每个工具独立发布。

Tag：

```text
tool-xhs-bulk-delete-v1.0.0
```

对应：

```text
xhs-bulk-delete v1.0.0
```

---

# AGENTS.md

创建 AGENTS.md 文件。

内容：

这是一个多工具仓库。

规则：

1. 所有工具放在 tools 目录下
2. 一个工具一个目录
3. 工具必须独立运行
4. 禁止跨工具依赖
5. 创建工具时自动更新 tools/README.md
6. 发布时更新 CHANGELOG.md
7. 遵循本仓库目录规范

---

# Cursor Rules

创建：

.cursor/rules/repository.mdc

内容：

仓库规则：

1. 所有工具必须放在 tools 目录
2. 一个工具对应一个目录
3. 必须包含 README.md
4. 必须包含 CHANGELOG.md
5. 必须包含 src
6. 必须包含 tests
7. 必须包含 examples
8. 禁止跨工具依赖
9. 自动更新 tools/README.md

---

# create_tool.sh

创建工具脚手架。

执行：

```bash
./scripts/create_tool.sh xhs-bulk-delete
```

自动生成：

```text
tools/
└── xhs-bulk-delete/
    ├── README.md
    ├── CHANGELOG.md
    ├── src/
    ├── tests/
    ├── examples/
    └── assets/
```

---

# generate_tools_index.py

扫描 tools 目录。

自动生成：

```markdown
# 工具列表

| 工具名称 | 分类 | 状态 | 描述 |
```

禁止手工维护。

---

# CI 检查

CI 需要自动检查：

* README 是否存在
* CHANGELOG 是否存在
* src 是否存在
* tests 是否存在
* examples 是否存在

如果不符合规范则失败。

---

# 默认初始化工具

初始化时创建：

```text
tools/
└── browser/
    └── xhs-bulk-delete/
```

目录：

```text
xhs-bulk-delete/
├── README.md
├── CHANGELOG.md
├── src/
├── tests/
├── examples/
└── assets/
```

README 标题：

```markdown
# 小红书批量删除笔记
```

描述：

支持按关键词批量删除笔记或直接删除全部笔记。

---

# AI 行为规范

当用户说：

创建一个新工具

AI 应自动：

1. 创建目录
2. 创建 README
3. 创建 CHANGELOG
4. 创建 src
5. 创建 tests
6. 创建 examples
7. 更新 tools/README.md

无需再次确认。
