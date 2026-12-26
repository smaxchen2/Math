# 棋逢對手的小伺服器

給「連線對打」和「AI 模型對手」用。放在 Cloudflare Workers，免費方案就能跑。房間 24 小時沒人動就自動關閉。GPL-3.0。

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/smaxchen2/Math/tree/main/boardgames/source/server)

## 上線（由帳號的主人來做）

1. 按上面的按鈕，登入或註冊 Cloudflare，連上自己的 GitHub，其他照預設，按部署
2. 部署完會有一個 `workers.dev` 結尾的網址。把它放進網頁的 `<head>`：`<meta name="game-server" content="網址">`，每個遊戲的「怎麼玩」就會出現「連線對打」
3. 想要 AI 模型對手，到這個 Worker 的 Settings → Variables and Secrets，用 Secret 類型加上 `PLAY_PASS`（自己取的通關密語），再加 `ANTHROPIC_API_KEY` 或 `GEMINI_API_KEY`。金鑰只放在那裡，不要寫進檔案

每天最多問 AI 模型幾步，是 `DAILY_MOVES`。每月花費上限要到 AI 公司的後台設定。`ORIGINS` 是可以使用這個伺服器的網站，多個用逗號分開。

## 檔案

- `src/index.js` 網址和檢查；`src/room.js` 每個房號一個房間（Durable Object）；`src/meter.js` 每日上限；`src/models.js` 問 Claude 或 Gemini
- `room-logic.js`（三種棋）和 `room-sudoku.js`（數獨）是房間規則，`llm-prompt.js` 是提示詞，跟網頁用的是同一份
