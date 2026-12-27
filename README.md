# Math
小學練功房：互動教材，部署在 https://smaxchen2.github.io/Math/

國小三到六年級數學、IMC 國際數學競賽、國中入學考練習、打字練習，和棋類遊戲「棋逢對手」。每位使用者有自己的學習記錄，存在裝置的瀏覽器裡（localStorage），首頁底部可以備份成一個檔案、換裝置還原。

## 目錄

- `index.html` 首頁：選使用者、各科進度、備份／還原記錄（由另一份樣板 home.html 產生，樣板不在這個儲存庫；改首頁時要同步補回樣板）
- `3/`、`4/`、`5/`、`6/` 小三到小六數學，各一個單檔 `index.html`（18／20／20／15 個單元）
- `imc/3/`～`imc/6/` IMC 小三到小六組，各一個單檔 `index.html`（每級 22 個題型）
- `typing/` 打字夜市：注音和英文
- `wego/` 私立國中入學考練習：`index.html` 加 `papers/` 題庫 JSON（按需載入）
- `boardgames/` 棋逢對手：十四種棋牌和益智遊戲，說明和授權見 `boardgames/README.md`
- `manifest.webmanifest`、`icon-*.png` 加入主畫面用

數學九頁（年級、IMC、wego）共用同一份引擎，各頁只有 `const CFG` 和內容不同。首頁的進度總數寫在 `index.html` 的 `GRADES`，加題或改單元時要一起更新。

## 學習記錄（localStorage）

- `math-people-v1` 使用者名單和目前使用者
- `g3math-v2`～`g6math-v2`、`gimc3math-v2`～`gimc6math-v2`、`gwegomath-v2` 各科答題記錄（舊版同名 `-v1` 是加使用者之前的記錄）
- `typing-market-v1`、`typing-market-v1-<使用者 id>` 打字夜市，每人一份
- `qfds.*` 棋逢對手（棋譜、對局、偏好）；其中 `qfds.pid` 是連線對打認裝置用的，`qfds.room`、`qfds.roomInfo`、`qfds.sd.room` 是進行中的房間

首頁備份會打包上面全部，唯獨不含 `qfds.pid` 和房間 key，還原時也不動裝置上原本的值，所以兩台裝置還原同一份備份後仍可房號對打。請在平常練習的那個入口備份：Safari 和主畫面圖示的記錄通常是分開存的。

## 授權

`boardgames/` 是獨立的遊戲，以 GPL-3.0 授權，範圍只涵蓋該資料夾，見 `boardgames/README.md` 與 `boardgames/THIRD-PARTY.txt`。學習教材（`3/`、`4/`、`5/`、`6/`、`imc/`、`wego/`、`typing/` 和首頁）是分開的作品，不在該授權範圍內；題目都是自己編的，沒有收錄正式考題。
