# 人物圖怎麼來的

用 Blender 的 Python 套件（`bpy`，Cycles）算出來的圖，造型全部寫在程式裡，沒有用任何現成的圖或模型。人體從 MakeHuman 的基本人形和滑桿開始（CC0）。

- `body.py` 人形、姿勢、手；`fig.py` 皮膚、眼睛、眉毛；`locks.py` 頭髮；`wear.py` 衣服、鎧甲、毛領；`texgen.py` 浮雕和布紋；`stage.py` 燈光和鏡頭
- `cast.py` 十三個人物各一個函式：`python cast.py 名字 取樣數 寬度`，環境變數 `OUT` 是輸出資料夾，`WIDE=1.6` 算橫的版本給首頁大圖用
- `compose.py card 名字` 加背景和調色，`compose.py home` 合成兩張首頁大圖
- `all.sh`、`wide.sh` 一次算完

需要的檔案不在這裡：PyPI 的 `bpy` 5.3.1、`makehuman` 1.3.2（只取 `targets.npz`），npm 的 `makehuman-data` 0.0.2（只取 `human_full_size.json`）。路徑寫在 `body.py` 開頭。
