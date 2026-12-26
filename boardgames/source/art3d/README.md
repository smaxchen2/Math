# 人物圖怎麼來的

十三位人物和兩張首頁大合照都是用程式畫的 2D 圖，造型自己設計，沒有描圖，也沒有用現成的圖片或模型。需要 Python、`skia-python`、`numpy`、`Pillow`（Linux 還要 `libegl1`）。

- `qkit.py` 畫筆：`piece()` 畫一塊（底色漸層、陰影、亮邊、花紋、外框），`pattern()` 花紋，`trim()` 金邊，`limb()` 手腳，`face()`、`eye()`、`brow()`、`mouth()` 畫臉
- `qparts.py` 共用零件：手、靴子、袖子、鱗甲、肩甲、腰帶、披風、長桿、麥克風、頭髮
- `qsan.py` 八位武將，`qidol.py` 五位團員，每人一個函式
- `qcast.py 名字…` 畫單張卡，`qcast.py home` 畫兩張大合照。輸出在 `q/`（透明底 PNG 和 webp）和 `t/`（有背景的 PNG），環境變數 `QDIR` 可以換資料夾
- `SCENE` 是每人的背景、位移、縮放，`HEAD` 是頭的位置，`facebox()` 算頭像要切的範圍
