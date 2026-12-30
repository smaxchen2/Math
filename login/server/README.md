# 小學練功房：登入伺服器和部署

- 新網址：https://kids-dojo.smax-chen5.workers.dev （要登入）。Cloudflare Worker `kids-dojo`，設定在最外層的 `wrangler.jsonc`。
- `cloudflare` 分支就是新網址正在用的那一份：推上去，Cloudflare 會自己部署（`npx wrangler deploy`）。`main` 是舊網址（GitHub Pages）。
- 這個資料夾是伺服器的程式，不會放到網站上（`.assetsignore`）。管理者密碼是 Cloudflare 上的 Secret，不在這裡；部署不會動到它。
- `login/`、`move/`、`wrangler.jsonc`、`.assetsignore` 都是產生的，不要直接改。

## 部署記錄

- 2026-12-30：整個網站搬到 Cloudflare，加上登入、3D 小鎮、積分換獎品、聊天、科學館。題目、題號和答案沒有改。
