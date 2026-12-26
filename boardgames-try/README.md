# 棋逢對手

圍棋、象棋、西洋棋、五子棋、黑白棋、暗棋、三國棋、三國暗棋、跳棋、24 點、大老二、十三支、台灣麻將和數獨。規則、電腦對手、棋譜和數獨題庫都在瀏覽器裡跑。只有用房號連線、或選 AI 模型當對手時，棋步和填的數字才會送到房間伺服器（`source/server/`）。用房號玩暗棋、三國暗棋、24 點、大老二、十三支和麻將時，蓋著的棋、別人的牌和還沒出的題只有伺服器知道，不會送到別人的瀏覽器。

## 授權範圍

- `boardgames/` 這個資料夾是獨立的遊戲，以 GPL-3.0 授權，全文在 `LICENSE.txt`。
- 用到的引擎、網路、字型和棋譜各自的授權和來源，寫在 `THIRD-PARTY.txt`。
- 這份授權只管 `boardgames/`。小學練功房的學習教材（`3/`、`4/`、`5/`、`6/`、`imc/`、`wego/`、`typing/` 和首頁）是分開的作品，首頁只有連結通到這裡，不在這份授權範圍內。

The GPL-3.0 licence in this folder covers this folder only. The learning pages elsewhere in this repository are separate works and are not covered by it.

## 檔案

- `js/rules-*.js` 規則；`js/records.js` SGF／PGN；`js/engines.js` 電腦對手；`js/match.js` 一盤棋的流程；`js/app.js` 畫面
- `js/themes.js` 主題；`js/art/` 人物和棋子都用程式畫
- `js/sudoku/` 數獨：盤面、解題老師、提示的句子、題號、畫面和小教學；`js/room-sudoku.js` 數獨房間規則；網址加 `#sudoku` 直接進數獨
- `js/table/` 二到六人的遊戲共用的規則底、流程、房間和畫面；`js/dark/` 暗棋、`js/make24/` 24 點、`js/star/` 跳棋、`js/san/` 三國棋、`js/dark3/` 三國暗棋、`js/cards/` 撲克牌共用的部分、`js/big2/` 大老二、`js/thirteen/` 十三支；`js/mahjong/` 台灣麻將（空位由電腦坐）；`js/gomoku/`、`js/othello/` 五子棋和黑白棋
- `data/sudoku.json` 2,750 題，由 `source/tools/build-sudoku.mjs` 產生，再用 `source/tools/check-sudoku.mjs` 檢查。上線後只能加題，不能改，不然舊題號會變成別的題
- `data/famous.json` 名局，由 `source/tools/build-famous.mjs` 產生
- `vendor/` 現成的引擎，來源和版本見 `THIRD-PARTY.txt`
- `source/go-engine/` 圍棋網路的執行程式（C 編成 WebAssembly）和搜尋，用 `build.sh` 重新編譯
- `source/tests/`：`node --test rules.test.mjs`、`node --test ui.test.mjs`、`node --test sudoku.test.mjs`、`node --test sudoku-ui.test.mjs`（有畫面的需要 jsdom）、`node workers.mjs`、`node engines.mjs chess 2`（讓各級電腦互下）

網頁要用 http 開，不能直接點開檔案。
