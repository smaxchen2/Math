# 棋逢對手

圍棋、象棋、西洋棋三合一。規則、電腦對手和棋譜都在瀏覽器裡跑，不需要伺服器，下的棋不會送到別的地方。

## 授權範圍

- `boardgames/` 這個資料夾是獨立的遊戲，以 GPL-3.0 授權，全文在 `LICENSE.txt`。
- 用到的引擎、網路、字型和棋譜各自的授權和來源，寫在 `THIRD-PARTY.txt`。
- 這份授權只管 `boardgames/`。小學練功房的學習教材（`3/`、`4/`、`5/`、`6/`、`imc/`、`wego/`、`typing/` 和首頁）是分開的作品，首頁只有一個連結通到這裡，不在這份授權範圍內。

The GPL-3.0 licence in this folder covers this folder only. The learning pages elsewhere in this repository are separate works and are not covered by it.

## 檔案

- `js/rules-*.js` 規則；`js/records.js` SGF／PGN；`js/engines.js` 電腦對手；`js/match.js` 一盤棋的流程；`js/app.js` 畫面
- `js/themes.js` 主題；`js/art/` 人物和棋子都用程式畫
- `data/famous.json` 名局，由 `source/tools/build-famous.mjs` 產生
- `vendor/` 現成的引擎，來源和版本見 `THIRD-PARTY.txt`
- `source/go-engine/` 圍棋網路的執行程式（C 編成 WebAssembly）和搜尋，用 `build.sh` 重新編譯
- `source/tests/`：`node --test rules.test.mjs`、`node --test ui.test.mjs`（需要 jsdom）、`node workers.mjs`、`node engines.mjs chess 2`（讓各級電腦互下）

網頁要用 http 開，不能直接點開檔案。
