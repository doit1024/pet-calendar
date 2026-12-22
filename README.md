# 宠物复古挂历

用一张宠物照片，制作一张可以在家打印的 A4 竖版全年挂历。支持多只宠物同框，也可以自己写标题和配文。

## 一句话安装并开始

把下面这句话发给你正在使用的本地 Agent，可以同时附上宠物照片。

```text
请自动识别你的个人技能目录，将 https://github.com/doit1024/pet-calendar 完整克隆到该目录下（已安装则复用），立即读取其中的 SKILL.md 并在当前对话中启动一次宠物挂历制作流程。
```

没附照片时，Agent 会先请你上传。已有照片时，它会直接推荐三组文案。选好画风、确认主图后再生成 PDF。

<details>
<summary>七种 Agent 的默认安装位置与再次调用方式</summary>

优先使用当前 Agent 已配置的个人技能目录。若无法自动识别，可按下表核对。只需安装到当前使用的 Agent，已有完整安装时直接复用。

| 本地 Agent | 默认安装位置 | 下次使用 |
|---|---|---|
| [Codex](https://developers.openai.com/codex/skills/) | `~/.agents/skills/pet-calendar` | 发送 `$pet-calendar` |
| [Claude Code](https://code.claude.com/docs/en/skills) | `~/.claude/skills/pet-calendar` | 输入 `/pet-calendar` |
| [Cursor](https://cursor.com/docs/context/skills) | `~/.cursor/skills/pet-calendar` | 输入 `/` 并选择 `pet-calendar` |
| [Google Antigravity](https://antigravity.google/docs/skills/) | `~/.gemini/config/skills/pet-calendar` | 提及 `pet-calendar`，CLI 也可输入 `/pet-calendar` |
| [Gemini CLI](https://geminicli.com/docs/cli/using-agent-skills/) | `~/.gemini/skills/pet-calendar` | 提及 `pet-calendar`，未识别时先用 `/skills reload` |
| [GitHub Copilot CLI](https://docs.github.com/en/copilot/concepts/agents/about-agent-skills) | `~/.copilot/skills/pet-calendar` | 提及 `pet-calendar` |
| [OpenCode](https://opencode.ai/docs/skills/) | `~/.config/opencode/skills/pet-calendar` | 提及 `pet-calendar` |

已安装在 `~/.codex/skills/pet-calendar` 的 Codex 用户可继续使用原目录。安装后若没有自动开始，在新对话里发送「用 pet-calendar 做一张宠物挂历」。

</details>

> 生成主图需要 Agent 能看图，并接入支持参考照片的生图工具。首次排版时，可按[运行环境](#运行环境)检查排版依赖。仅在本机安装的 Skill 不会自动同步到云端会话。

## 七款挂历样片

从题字到日期，七款挂历各有自己的排法。糖纸款把月份放进扭结糖果，剪纸款用四枚菱形串起年份，水墨款用毛笔字竖题，配文、月份、星期与日期也沿用同一笔法。点击下方成品图可放大查看，也可以[对照七款日期区](assets/date-details.jpg)。

| 01 影楼写真 | 02 明星挂历 | 03 老式糖纸 | 04 中式剪纸 |
| :---: | :---: | :---: | :---: |
| [![影楼写真《大橘大利》2027 全年挂历](assets/calendars/01-studio-2027.jpg)](assets/calendars/01-studio-2027.jpg) | [![明星挂历《风华绝代》2027 全年挂历](assets/calendars/02-star-2027.jpg)](assets/calendars/02-star-2027.jpg) | [![老式糖纸《甜甜蜜蜜》2027 全年挂历](assets/calendars/03-candy-2027.jpg)](assets/calendars/03-candy-2027.jpg) | [![中式剪纸《福气满满》2027 全年挂历](assets/calendars/04-paper-cut-2027.jpg)](assets/calendars/04-paper-cut-2027.jpg) |

| 05 东北大花布 | 06 儿童画报 | 07 水墨 |
| :---: | :---: | :---: |
| [![东北大花布《富贵逼人》2027 全年挂历](assets/calendars/05-floral-2027.jpg)](assets/calendars/05-floral-2027.jpg) | [![儿童画报《快乐星球》2027 全年挂历](assets/calendars/06-children-2027.jpg)](assets/calendars/06-children-2027.jpg) | [![水墨《柿柿如意》2027 全年挂历](assets/calendars/07-ink-2027.jpg)](assets/calendars/07-ink-2027.jpg) |

## 制作流程

1. 上传一张能看清宠物脸部和花纹的照片。
2. 从三组短文案里选一组，也可以混搭或自填。标题默认四个字，配文用成语对句或押韵短句，例如「大橘大利｜小爪一抬，好运就来」。
3. 从图中的七款画风里选一款，按编号或名称回复。
4. 查看带字的上半页。标题与配文都在画面内，可以分别调整位置、方向、颜色和大小，也可以只改字、保留底图。
5. 确认预览后，生成一页 PDF。十二个月的公历随画风排版，周日开头，周末标色。也可以单独指定下方的日历画风，保留上方原图。

## 高亮指定日期

在确认主图时，可以直接说出要标记的生日、到家纪念日或一段假期。

> 确认合成。请高亮 5 月 1 日、20 日和 29 日至 31 日。

支持单日、多个日期和同年跨月区间。全年挂历只标出指定的公历日期，保留周末配色区别。想修改时，直接说「再加上 6 月 2 日」「取消 5 月 20 日」或「清空高亮」，无须重画主图。

[对照七种画风的高亮效果](assets/date-highlights.jpg)

## 运行环境

排版使用 Node.js 20 或以上版本、Playwright、pdf-lib 和本机 Chrome 或 Chromium。已有可用环境时直接运行。缺少依赖时，让 Agent 在本工具的安装目录执行下面的命令，避免改动存放照片的项目。

```sh
npm ci --ignore-scripts --no-audit --no-fund
```

如果没有可用浏览器，在同一目录执行 `npx playwright install chromium`。自定义浏览器位置可用 `CHROME_PATH` 指定。中文排版需要本机有中文字体。水墨款已内置 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 毛笔字体，随附 [SIL Open Font License](assets/fonts/OFL.txt)，无须另行安装。

[查看完整流程](SKILL.md) · [画风提示词和排版说明](references/production.md) · [主图排版](scripts/calendar.cjs) · [七款日历排版](scripts/almanac.cjs)
