/* 由 math-site/reward.py 從 math-site/reward/ 產生，不要直接改這個檔 */
(() => {
'use strict';
if (!window.RW_PAGE || !document.body.attachShadow || window.APP_CONFIG || window.MATH_PLAIN_STORE) return;
const RULES = {"points":{"a":10,"b":5,"c":1,"d":1,"e":3,"o":2},"unit":50,"low":3,"cell":10,"cells":10,"pieces":4};
const UNITS = {"3":"s1-01:10 s1-02:10 s1-03:10 s1-04:10 s1-05:10 s1-06:10 s1-07:10 s1-08:10 s1-09:10 s2-01:10 s2-02:10 s2-03:10 s2-04:10 s2-05:10 s2-06:10 s2-07:10 s2-08:10 s2-09:10","4":"s1-01:10 s1-02:10 s1-03:10 s1-04:10 s1-05:10 s1-06:10 s1-07:10 s1-08:10 s1-09:10 s1-10:10 s2-01:10 s2-02:10 s2-03:10 s2-04:10 s2-05:10 s2-06:10 s2-07:10 s2-08:10 s2-09:10 s2-10:10","5":"s1-01:10 s1-02:10 s1-03:10 s1-04:10 s1-05:10 s1-06:10 s1-07:10 s1-08:10 s1-09:10 s1-10:10 s2-01:10 s2-02:10 s2-03:10 s2-04:10 s2-05:10 s2-06:10 s2-07:10 s2-08:10 s2-09:10 s2-10:10","6":"s1-01:10 s1-02:10 s1-03:10 s1-04:10 s1-05:10 s1-06:10 s1-07:10 s1-08:10 s1-09:10 s2-01:10 s2-02:10 s2-03:10 s2-04:10 s2-05:10 s2-06:10","chi3":"s1-01:10 s1-02:10 s1-03:10 s1-04:10 s1-05:10 s1-06:10 s1-07:10 s1-08:10 s1-09:10 s1-10:10 s2-01:10 s2-02:10 s2-03:10 s2-04:10 s2-05:10 s2-06:10 s2-07:10 s2-08:10 s2-09:10 s2-10:10","chi4":"s1-01:10 s1-02:10 s1-03:10 s1-04:10 s1-05:10 s1-06:10 s1-07:10 s1-08:10 s1-09:10 s1-10:10 s2-01:10 s2-02:10 s2-03:10 s2-04:10 s2-05:10 s2-06:10 s2-07:10 s2-08:10 s2-09:10 s2-10:10 s2-11:10","chi5":"s1-01:10 s1-02:10 s1-03:10 s1-04:10 s1-05:10 s1-06:10 s1-07:10 s1-08:10 s1-09:10 s1-10:10 s1-11:10 s1-12:10 s2-01:10 s2-02:10 s2-03:10 s2-04:10 s2-05:10 s2-06:10 s2-07:10 s2-08:10 s2-09:10 s2-10:10 s2-11:10 s2-12:10 s2-13:10","chi6":"s1-01:10 s1-02:10 s1-03:10 s1-04:10 s1-05:10 s1-06:10 s1-07:10 s1-08:10 s1-09:10 s1-10:10 s1-11:10 s1-12:10 s2-01:10 s2-02:10 s2-03:10 s2-04:10 s2-05:10 s2-06:10 s2-07:10 s2-08:10 s2-09:10 s2-10:10 s2-11:10 s2-12:10","eng3":"s1-01:10 s1-02:10 s1-03:10 s1-04:10 s1-05:10 s1-06:10 s1-07:10 s1-08:10 s1-09:10 s2-01:10 s2-02:10 s2-03:10 s2-04:10 s2-05:10 s2-06:10 s2-07:10 s2-08:10 s2-09:10","eng4":"s1-01:10 s1-02:10 s1-03:10 s1-04:10 s1-05:10 s1-06:10 s1-07:10 s1-08:10 s1-09:10 s1-10:10 s2-01:10 s2-02:10 s2-03:10 s2-04:10 s2-05:10 s2-06:10 s2-07:10 s2-08:10 s2-09:10 s2-10:10","eng5":"s1-01:10 s1-02:10 s1-03:10 s1-04:10 s1-05:10 s1-06:10 s1-07:10 s1-08:10 s1-09:10 s1-10:10 s1-11:10 s1-12:10 s2-01:10 s2-02:10 s2-03:10 s2-04:10 s2-05:10 s2-06:10 s2-07:10 s2-08:10 s2-09:10 s2-10:10 s2-11:10 s2-12:10 s2-13:10","eng6":"s1-01:10 s1-02:10 s1-03:10 s1-04:10 s1-05:10 s1-06:10 s1-07:10 s1-08:10 s1-09:10 s1-10:10 s1-11:10 s1-12:10 s1-13:10 s2-01:10 s2-02:10 s2-03:10 s2-04:10 s2-05:10 s2-06:10 s2-07:10 s2-08:10 s2-09:10 s2-10:10 s2-11:10 s2-12:10 s2-13:10 s2-14:10 s2-15:10","imc3":"s1-01:8 s1-02:8 s1-03:8 s1-04:8 s1-05:8 s1-06:8 s1-07:8 s1-08:8 s1-09:8 s1-10:8 s2-01:8 s2-02:8 s2-03:8 s2-04:8 s2-05:8 s2-06:8 s3-01:8 s3-02:8 s3-03:8 s3-04:8 s3-05:8 s3-06:8","imc4":"s1-01:8 s1-02:8 s1-03:8 s1-04:8 s1-05:8 s1-06:8 s1-07:8 s1-08:8 s1-09:8 s1-10:8 s2-01:8 s2-02:8 s2-03:8 s2-04:8 s2-05:8 s2-06:8 s3-01:8 s3-02:8 s3-03:8 s3-04:8 s3-05:8 s3-06:8","imc5":"s1-01:8 s1-02:8 s1-03:8 s1-04:8 s1-05:8 s1-06:8 s1-07:8 s1-08:8 s1-09:8 s1-10:8 s2-01:8 s2-02:8 s2-03:8 s2-04:8 s2-05:8 s2-06:8 s3-01:8 s3-02:8 s3-03:8 s3-04:8 s3-05:8 s3-06:8","imc6":"s1-01:8 s1-02:8 s1-03:8 s1-04:8 s1-05:8 s1-06:8 s1-07:8 s1-08:8 s1-09:8 s1-10:8 s2-01:8 s2-02:8 s2-03:8 s2-04:8 s2-05:8 s2-06:8 s3-01:8 s3-02:8 s3-03:8 s3-04:8 s3-05:8 s3-06:8","wego":"s1-01:8 s1-02:8 s1-03:8 s1-04:8 s1-05:8 s1-06:8 s1-07:8 s1-08:8 s1-09:8 s1-10:8 s1-11:8 s1-12:8 s1-13:8 s1-14:8 s1-15:8 s1-16:8 s2-01:8 s2-02:8 s2-03:8 s2-04:8 s2-05:8 s2-06:8 s2-07:8 s2-08:8 s2-09:8 s2-10:8 s3-01:8 s3-02:8 s3-03:8 s3-04:8 s3-05:8 s3-06:8 s3-07:8 s3-08:8 s3-09:8 s3-10:8 km14m:20 km14e:50 km14c:40 yz15m:25 yz15e:50 yz15c:40 yn14m:30 yn14e:50 yn14c:40 pm16m:20 pm16e:60 pm16c:35 pm15m:25 pm15e:53 pm15c:30 pm15n:25 pm15f:60 pm15d:35 pm14m:27 pm14e:50 pm14c:47 pm13m:25 pm13e:50 pm13c:35 pm12m:25 pm12e:50 pm12c:35 pm11m:20 pm11e:50 pm11c:38 pm10m:25 pm10c:30 pm09m:25 pm09c:40 yh15m:25 yh15e:45 yh15c:36 yh15s:15 lm15m:25 lm15e:50 lm15c:50 ch10m:40 ch10e:70 ch10c:40 cd15m:25 cd15e:55 cd15c:38 hd14m:25 hd14e:50 hd14c:45 hd13m:25 jt10m:25 jt10e:50 jt10c:40 jt10s:40 cj12s:30 cj00m:30 cj00e:46 cj00c:40 ts00m:20 ts00e:38 ts00c:28 tsr1m:10 tsr1e:20 tsr1c:10 tsr2m:10 tsr2e:17 tsr2c:10 tsr3m:10 tsr3e:20 tsr3c:10 tsr4m:10 tsr4e:20 tsr4c:10 tsr5m:10 tsr5e:20 tsr5c:10 tsr6m:10 tsr6e:20 tsr6c:10 tsr7m:10 tsr7e:20 tsr7c:10 tsr8m:10 tsr8e:20 tsr8c:10 tsr9m:10 tsr9e:20 tsr9c:10 tsram:10 tsrae:20 tsrac:10 ns14m:18 ns14e:21 ns14c:22 ns13m:18 ns13e:22 ns13c:19 ns12m:16 ns12e:30 ns12c:19 ns09m:15 ns09e:15 ns09c:17 ns00m:38 ns00e:34 ns00c:38 md14m:30 md14c:50 ls15e:65 ls15c:50 ls14m:42 cm15m:30 cm15e:40 cm15c:40 wh11m:50 wh11e:48 wh11c:30 wh11s:35 lt14m:25 lt14s:40 lt13e:50 lt13c:50 tz15c:46 tz10e:50 dm11m:20 dm11e:50 dm10c:35 ypt1m:25 ypt2m:25 ypt1e:40 ypt1c:30 fht1m:30 fht2m:25 fht1e:40 fht1c:30 cst1m:35 cst2m:25 cst1e:43 cst1c:27 zxt1m:27 zxt2m:25 zxt1e:42 zxt1c:32 fdt1m:25 fdt2m:25 fdt1e:30 fdt1c:25 sgt1m:25 sgt2m:25 sgt1e:30 sgt1c:25 sgt1s:20 fwt1m:25 fwt2m:25"};
const LABS = {"note":"實驗在外部網站 TeachSim Lab，不算積分","halls":{"sci":[{"id":"force","n":"物理區","t":"力、光、聲音和電","p":"physics","labs":[["shadows","光與影",[780,1350,1340],"這裡的「火炬」是手電筒。"],["push-pull-forces","推與拉",[1440,1590,1800]],["magnets-attract","磁鐵：吸引與排斥",[1430,1550,1750]],["bulb-circuit","點亮燈泡",[720,1260,1260],"開關括號裡的字寫反了。寫「開」是接通，再點一下會斷開；寫「關」是斷開，再點一下才接通。"],["conductors-insulators","導體與絕緣體",[1130,2180,1790]],["sound-vibrations","聲音與振動",[720,1150,1240]],["floating-sinking","漂浮與下沉",[720,1070,1120]],["ramp-race","斜坡競速",[720,1240,1290]],["falling-objects","下落的物體",[1410,1480,1700]],["thermal-insulators","保持飲品溫暖：隔熱材料",[720,1260,1180]],["gears-wheels","齒輪、車輪與簡單機械",[780,1290,1320]],["swinging-pendulum-primary","什麼會改變擺的擺動？",[850,1390,1340]],["periscope-mirrors","潛望鏡與鏡子迷宮",[720,1140,1100],"「清除」是沒有東西擋住光，「遺漏」是光沒有打中靶。"]]},{"id":"water","n":"化學區","t":"水、空氣和廚房","p":"chemistry","labs":[["states-of-water","固體、液體和氣體",[1210,1680,1870]],["dissolving","溶解",[940,1690,1540]],["separating-mixtures","分離混合物",[870,1250,1200]],["material-properties","材料的性質",[950,1900,1400]],["reversible-changes","可逆變化與不可逆變化",[1030,1550,1550],"「恢復」是繼續的意思。"],["evaporation","蒸發",[1030,1650,1600],"「50 g 全食」是全部 50 公克的水。"],["fizzing-reactions","起泡反應",[1050,1610,1540]],["air-has-mass","空氣占據空間並具有質量",[720,1190,1140]],["kitchen-acids-bases","紫甘藍指示劑：廚房裡的酸與鹼",[760,1170,1150],"「紫甘藍」就是紫色高麗菜。"],["candle-flame-primary","蠟燭燃燒：火焰分層與氧氣",[720,1150,1130],"這是螢幕上的蠟燭。真的點火，要有大人在旁邊。"]]},{"id":"life","n":"生物區","t":"動物、植物和身體","p":"biology","labs":[["plant-needs","植物生長需要什麼",[1780,1960,2120],"「厘米」就是公分。"],["plant-parts","植物的各個部分",[1760,1910,2100]],["life-cycles","生命歷程",[1700,2060,2130],"這裡的「雞蛋」是蝴蝶的卵。"],["animal-groups","動物分類",[1180,2900,1940],"「爬行動物」就是爬蟲類。"],["habitats","棲息地",[1280,2140,1900]],["teeth","牙齒與飲食",[1610,1770,1980],"拉「手動顎」，嘴巴會張開、閉起來。"],["five-senses","五種感官",[860,1680,1540]],["germs-handwashing","細菌與洗手",[1700,1920,2100],"「示蹤劑」是假裝成細菌的螢光粉。ON 是開，OFF 是關。"],["seasons-trees","樹木的四季變化",[1430,1570,1790],"「1月月1日」是 1 月 1 日。"],["decomposition","腐爛與分解者",[1680,1840,2050],"「鮮垃圾屑」是新的廚餘和落葉。"],["seed-dispersal","種子如何傳播：風、水、動物與果實爆裂",[1410,1390,1580]],["animal-adaptations","動物的適應與鳥喙",[720,1190,1170]],["bread-mold-experiment","是什麼讓食物發霉？",[1410,1410,1600],"「擦洗日」是在圖上左右拉，看不同天的樣子。"],["human-organs-primary","人體內部：主要器官",[720,990,1010],"這裡的「心形」是心臟。"]]},{"id":"earth","n":"地理區","t":"地球和天空","p":"geography","labs":[["day-night","晝與夜",[780,1340,1290]],["weather-watch","天氣觀測",[1600,1940,2090],"「空雨量計」是把雨量筒的水倒掉。SW 是西南。"],["rocks-soils","岩石與土壤",[720,1180,1160]],["fossils","化石的形成",[1330,1660,1800],"「刷子 -20 公分」是刷掉 20 公分的土。"],["maps-compass","地圖和指南針方向",[1100,1690,1700],"這裡的「首頁」是家，「放在這裡」是你現在站的地方。"],["earth-sun-moon","太陽、地球和月球",[960,1590,1430],"「已完成 1 項」是轉完 1 圈。"],["sundial","影子時鐘",[1500,1670,1890],"「年內日序」是一年裡的第幾天。N 是北，E 是東，S 是南，W 是西。"],["landforms-explorer","探索地球地貌",[720,1090,1070]],["journey-of-a-river","河流之旅：從源頭到大海",[720,1170,1150]]]}],"math":[{"id":"play","n":"動手玩","p":"math","labs":[["equivalent-fractions","等值分數",[740,1290]],["angles-turns","角度與旋轉",[800,1300]],["lines-of-symmetry","對稱軸",[720,1010]],["bar-charts","象形圖和長條圖",[890,1400]],["rounding","數字的捨入",[800,1290]]]}]},"free":[["circuit-workbench","電路"],["optics-workbench","光學"],["chemistry-workbench","化學",1],["mechanics-workbench","力學"],["microscopy-workbench","顯微鏡"],["thermal-workbench","熱力學"],["electromagnetism-workbench","電磁學"],["digital-logic-workbench","數位邏輯",1]]};
const ROOMSV = "57349383f6";
const T3V = "9e8ee89521";
const CHATV = "d12396b6ba";
const CSS = ":host { --pa: #f6f7f2; --ca: #fff; --in: #1f2d2a; --mu: #55635f; --ru: #cfd8d1; --ac: #2c6e58; --aci: #fff; --so: #d6ebe1; --go: #ffc845; --goi: #3a2e2a; --bad: #a4402a;\n--k: var(--kai, \"LXGW WenKai TC\", \"BiauKai\", \"Kaiti TC\", serif); --s: -apple-system, BlinkMacSystemFont, \"PingFang TC\", \"Noto Sans TC\", \"Microsoft JhengHei\", \"Heiti TC\", sans-serif; font: 17px/1.5 var(--s); color: var(--in); -webkit-text-size-adjust: 100%; }\n@media (prefers-color-scheme: dark) { :host(:not(.lite)) { --pa: #16221e; --ca: #20312b; --in: #eef2ea; --mu: #a9b7b0; --ru: #3a4d45; --ac: #8fd3b4; --aci: #16221e; --so: #254a3c; --bad: #f0a68e; } }\n:host(.night) { --pa: #16221e; --ca: #20312b; --in: #eef2ea; --mu: #a9b7b0; --ru: #3a4d45; --ac: #8fd3b4; --aci: #16221e; --so: #254a3c; --bad: #f0a68e; }\n*, *::before { box-sizing: border-box; min-width: 0; }\n[hidden] { display: none !important; }\nbutton, a { font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }\nh2, h3, p, ol { margin: 0; padding: 0; }\nsvg { display: block; }\n:focus-visible { outline: 3px solid #2f8fc0; outline-offset: 2px; border-radius: 10px; }\n.b { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 4px 18px; border: 2px solid var(--ru); border-radius: 999px; background: var(--ca); color: var(--in); font: 700 18px/1.2 var(--k); text-decoration: none; white-space: nowrap; }\n.b.pri { background: var(--go); border-color: var(--go); color: var(--goi); }\n.b.big { width: 100%; min-height: 54px; font-size: 21px; margin-top: 14px; }\n.b:disabled { opacity: .45; }\n.lt { display: grid; place-items: center; width: 100%; height: 100%; border-radius: 50%; background: #d6ebe1; color: #1f2d2a; font: 700 22px/1 var(--k); }\n.lt.c1 { background: #fbe6bd; } .lt.c2 { background: #d9e8f6; } .lt.c3 { background: #f8d9d0; } .lt.c4 { background: #1f2d2a; color: #f6f7f2; } .lt.c5 { background: #fff; }\n.strip { display: flex; align-items: center; gap: 3px; }\n.strip i { flex: none; width: 11px; height: 11px; border-radius: 50%; border: 2px solid var(--mu); opacity: .55; }\n.strip i.y { background: var(--go); border-color: #c98f1e; opacity: 1; }\n.strip svg { flex: none; margin: -6px 0 -2px 3px; }\n.ov { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 60; background: rgba(12, 22, 18, .58); display: grid; align-items: end; justify-items: center; }\n.sh { width: 100%; max-width: 560px; max-height: 94%; overflow: auto; -webkit-overflow-scrolling: touch; background: var(--pa); border-radius: 22px 22px 0 0; padding: 14px 16px; padding-bottom: calc(18px + env(safe-area-inset-bottom, 0px)); }\n.sh:focus { outline: none; }\n@media (min-width: 620px) { .ov { align-items: center; } .sh { border-radius: 22px; padding: 18px 22px 22px; } }\nheader { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }\nh2 { flex: 1; font: 700 26px/1.25 var(--k); overflow-wrap: anywhere; }\nh3 { font: 700 19px/1.3 var(--k); margin: 18px 0 8px; }\n.x { flex: none; min-height: 44px; padding: 0 14px; border: 2px solid var(--ru); border-radius: 999px; background: var(--ca); }\n.me { display: grid; place-items: center; height: 208px; border-radius: 18px; color: #1f2d2a; font: 700 22px/1.3 var(--k); }\n.me svg { height: 190px; width: auto; max-width: 100%; }\n.tabs { display: flex; gap: 6px; margin: 12px 0 0; }\n.tabs button { flex: 1; min-height: 46px; padding: 0 2px; border: 2px solid var(--ru); border-radius: 12px; background: var(--ca); font: 700 18px/1 var(--k); }\n.tabs button[aria-pressed=\"true\"] { background: var(--in); border-color: var(--in); color: var(--pa); }\n.grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }\n@media (min-width: 620px) { .grid { grid-template-columns: repeat(6, minmax(0, 1fr)); } }\n.it { display: grid; justify-items: center; gap: 2px; padding: 6px 2px 5px; border: 2px solid var(--ru); border-radius: 14px; background: var(--ca); font: 700 15px/1.25 var(--k); }\n.it svg { width: 60px; height: 54px; }\n.it[aria-pressed=\"true\"] { border-color: #c98f1e; background: var(--go); color: var(--goi); }\n.it.lk { background: none; border-style: dashed; color: var(--mu); cursor: default; }\n.it.lk svg { opacity: .22; filter: grayscale(1) brightness(.35); }\n.nt { color: var(--mu); font-size: 15px; margin-top: 10px; text-align: center; }\n.say { text-align: center; font: 700 20px/1.5 var(--k); margin: 10px 0; }\n.row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px; }\n.row .b { min-height: 54px; font-size: 20px; }\n.row + .b, .big + .b { width: 100%; margin-top: 10px; }\n.box { text-align: center; }\n.chest { display: grid; place-items: center; width: 100%; height: 260px; border: 0; border-radius: 18px; background: #ffe9b0; animation: hop 1.1s ease-in-out infinite; }\n.map { border-radius: 14px; overflow: hidden; } .map svg { width: 100%; height: auto; }\n.map.st { display: grid; place-items: center; height: 220px; background: #343c78; } .map.st svg { width: 150px; height: 150px; }\n.pop .me svg, .pop .map svg { animation: pop .45s ease-out; }\n.how ol { list-style: none; display: grid; gap: 10px; }\n.how li { display: grid; grid-template-columns: 84px 1fr; align-items: center; min-height: 80px; padding: 8px 12px; background: var(--ca); border-radius: 16px; font: 700 22px/1.3 var(--k); }\n.how .q { display: grid; place-items: center; width: 60px; height: 60px; border-radius: 50%; background: var(--so); color: var(--ac); font-size: 34px; }\n.how .q.lo { background: none; border: 2px dashed var(--mu); color: var(--mu); font-weight: 700; }\n.how .p { display: flex; gap: 4px; } .how .p i { width: 18px; height: 18px; border-radius: 50%; background: var(--go); border: 2px solid #c98f1e; }\n.have { display: flex; align-items: baseline; justify-content: center; gap: 8px; padding: 14px; border-radius: 18px; background: #ffe3b0; color: #3a2e2a; font: 700 18px/1.2 var(--k); }\n.have b { font-size: 46px; line-height: 1; }\n.msg { min-height: 1.6em; text-align: center; font-weight: 700; margin-top: 8px; }\n.pz { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 12px; padding: 10px 12px; margin-bottom: 8px; background: var(--ca); border: 2px solid var(--ru); border-radius: 16px; }\n.pz b { font: 700 20px/1.3 var(--k); overflow-wrap: anywhere; } .pz small { display: block; font: 15px/1.4 var(--s); color: var(--mu); }\n.pz em { font-style: normal; font-size: 15px; color: var(--mu); }\n.pz.w { border-color: var(--go); } .pz.d { padding: 6px 12px; } .pz.d b { font-size: 17px; }\n.pz .pb { display: block; height: 8px; border-radius: 4px; background: var(--ru); overflow: hidden; margin-top: 4px; } .pz .pb i { display: block; height: 100%; background: var(--go); }\n.ts { position: fixed; left: 0; right: 0; bottom: calc(14px + env(safe-area-inset-bottom, 0px)); z-index: 45; margin: 0 auto; width: max-content; max-width: calc(100vw - 20px); display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-radius: 20px; background: var(--ca); border: 2.5px solid var(--go); box-shadow: 0 8px 24px -8px rgba(0, 0, 0, .5); }\n.ts.in { animation: up .3s ease-out; }\n.ts .fc { flex: none; width: 52px; height: 52px; } .ts .fc svg { width: 52px; height: 52px; }\n.ts b { display: block; font: 700 22px/1.2 var(--k); margin-bottom: 4px; } .ts em { font-style: normal; margin-left: 8px; color: var(--ac); }\n.ts .b { padding: 4px 14px; } .ts .say { display: block; text-align: left; margin: 0; font-size: 19px; line-height: 1.3; }\n.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; background: var(--ca); border: 1.5px solid var(--ru); border-radius: 14px; padding: 8px 14px; margin: -8px 0 18px; }\n.bar .pt { font: 700 26px/1 var(--k); } .bar small { font-size: 15px; } .bar .b { margin-left: auto; }\n.ppl { display: flex; flex-wrap: wrap; gap: 8px; } .ppl button { display: inline-flex; align-items: center; gap: 8px; min-height: 52px; padding: 4px 16px 4px 5px; border: 2px solid var(--ru); border-radius: 999px; background: var(--ca); font: 700 19px/1.2 var(--k); }\n.ppl button[aria-pressed=\"true\"] { border-color: #c98f1e; background: var(--go); color: var(--goi); } .ppl i { width: 40px; height: 40px; font-style: normal; }\n.ppl svg { width: 40px; height: 40px; }\n.btns { display: flex; flex-wrap: wrap; gap: 8px; }\n.ph { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; margin-top: 12px; } .ph img { flex: none; width: 56px; height: 56px; border-radius: 50%; } .ph + .nt { margin-top: 6px; } .closet .msg:empty { display: none; }\n.crop { text-align: center; } .cs { width: min(100%, 52vh, 400px); margin: 0 auto; border-radius: 18px; overflow: hidden; touch-action: none; cursor: grab; -webkit-user-select: none; user-select: none; } .cs canvas { display: block; width: 100%; height: auto; aspect-ratio: 1; }\n.zm { display: grid; grid-template-columns: 52px 1fr 52px; align-items: center; gap: 12px; max-width: 400px; margin: 12px auto 0; } .zm .b { padding: 0; font-size: 26px; } .zm input { width: 100%; height: 46px; margin: 0; accent-color: var(--ac); }\n.crop .msg { min-height: 0; margin: 0; } .crop .big { margin-top: 8px; }\n@keyframes hop { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }\n@keyframes pop { 0% { transform: scale(.6); opacity: 0; } 70% { transform: scale(1.06); } 100% { transform: scale(1); opacity: 1; } }\n@keyframes up { from { transform: translateY(24px); opacity: 0; } }\n@media (prefers-reduced-motion: reduce) { .chest, .pop svg, .ts.in, .rdy { animation: none !important; } }";
const LIGHT = ".av.rwf { background: none !important; box-shadow: none !important; overflow: visible; } .av.rwf svg { display: block; width: 100%; height: 100%; }\nhtml.rwlock { overflow: hidden; }\n.back.rwh { margin-left: 20px; font-weight: 700; }\nhtml.rw3, html.rw3 body { overflow: hidden; height: 100%; }\n.g.lab .sjb { background: #5b55b5; color: #fff; }\n.g.bench .sjb { background: none; color: var(--accent); border: 2px solid currentColor; }\ndetails.gp { padding: 0 16px; }\ndetails.gp > .sjs { margin: 0; padding: 0 0 14px; }\nsummary.gph { flex-wrap: wrap; gap: 0 12px; min-height: 56px; padding: 8px 0; cursor: pointer; list-style: none; }\nsummary.gph::-webkit-details-marker { display: none; }\nsummary.gph small { font: 15px/1.45 var(--sans, sans-serif); color: var(--muted); }\nsummary.gph span { margin-left: auto; font: 700 16px/1.4 var(--sans, sans-serif); color: var(--accent); white-space: nowrap; }\nsummary.gph span::after { content: \" ▾\"; }\ndetails[open] > summary.gph span::after { content: \" ▴\"; }";
const HOMECSS = ":host { display: block; }\n.hud { background: var(--pa); border-bottom: 2px solid var(--ru); padding: 7px 10px; padding-top: calc(7px + env(safe-area-inset-top, 0px)); }\n.hin { max-width: 1060px; margin: 0 auto; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }\n.hud .fc { flex: none; width: 52px; height: 52px; padding: 0; border: 0; border-radius: 50%; background: none; } .hud .fc svg { width: 52px; height: 52px; }\n.nm { flex: 1; } .l1 { display: flex; align-items: baseline; gap: 8px; white-space: nowrap; } .l1 b { flex: 0 1 auto; font: 700 17px/1.2 var(--k); overflow: hidden; text-overflow: ellipsis; } .pt { flex: none; font: 700 23px/1.15 var(--k); } .pt small { font-size: 15px; }\n.bn { flex: none; display: inline-flex; align-items: center; gap: 1px; font: 700 17px/1 var(--k); } .bn svg { margin: -9px 0 -4px; }\n.hud .b { flex: none; padding: 4px 13px; font-size: 17px; } .hud .strip { gap: 2px; } .hud .strip i { width: 10px; height: 10px; } .hud .strip svg { width: 26px; height: 26px; }\n.r2 { flex: none; display: flex; align-items: center; gap: 10px; }\n@media (max-width: 560px) { .r2 { flex: 1 0 100%; } .r2 .b { flex: 1; } }\n:host(.d3) { position: fixed; top: var(--rwtop, 0px); right: 0; bottom: 0; left: 0; display: flex; flex-direction: column; z-index: 1; } :host(.d3) .hud { flex: none; }\n.st3 { position: relative; flex: 1; min-height: 0; background: linear-gradient(#6cc3ea, #b5e2ee 55%, #cbe7a6); } ::slotted(.rw-stage) { position: absolute; top: 0; right: 0; bottom: 0; left: 0; overflow: hidden; }\n.ld { position: absolute; left: 0; right: 0; top: 34%; text-align: center; color: #1f2d2a; font: 700 20px/1.5 var(--k); } .ld .av1 { width: 120px; margin: 0 auto 10px; animation: walk .5s linear infinite; } .ld .av1 svg { width: 100%; height: auto; }\n@keyframes walk { 0%, 100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-5px) rotate(2deg); } }\n@media (prefers-reduced-motion: reduce) { .ld .av1 { animation: none; } }";
const OL = '#3a2e2a', SW = 2.4;
const G = (s, x) => '<g ' + (x || '') + '>' + s + '</g>', out = (s, w) => G(s, 'stroke="' + OL + '" stroke-width="' + (w || SW) + '" stroke-linejoin="round" stroke-linecap="round"');
const el = (x, y, a, b, f, m) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + f + '"' + (m ? ' ' + m : '') + '/>';
const ci = (x, y, r, f, m) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (m ? ' ' + m : '') + '/>';
const pa = (d, f, m) => '<path d="' + d + '" fill="' + (f || 'none') + '"' + (m ? ' ' + m : '') + '/>';
const re = (x, y, w, h, f, r, m) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (r ? ' rx="' + r + '"' : '') + (m ? ' ' + m : '') + '/>';
const NS = 'stroke="none"', two = s => s + G(s, 'transform="translate(120) scale(-1 1)"');
const ln = (d, c, w) => pa(d, 'none', 'stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"');

const eye = (x, y, r) => ci(x, y, r || 4.6, '#2a2224', NS) + ci(x + 1.6, y - 1.8, (r || 4.6) * .36, '#fff', NS);
const eyes = (x, y, r) => eye(60 - x, y, r) + eye(60 + x, y, r);
const blush = (x, y, c) => two(el(60 - x, y, 5, 3.2, c || '#f39a8c', NS + ' opacity=".55"'));
const smile = (y, w) => ln('M' + (60 - w) + ' ' + y + 'q' + w / 2 + ' ' + w * .75 + ' ' + w + ' 0q' + w / 2 + ' ' + w * .75 + ' ' + w + ' 0', OL, 2);
const nose = (y, c, a, b) => el(60, y, a || 4.4, b || 3, c || '#2a2224', NS);
const HEAD = c => el(60, 56, 33, 28.5, c);
const BODY = (c, b) => ({ arms: two(pa('M44 94Q28 102 29 115Q34 121 40 113Q43 106 47 104Z', c)), body: pa('M41 88Q34 126 45 133H75Q86 126 79 88Z', c) + (b ? el(60, 114, 13, 15, b, NS) : ''), feet: two(el(49, 134, 10, 5.4, c)) });

const KIND = {
  bear: { n: '黑熊', c: '#4a4650', b: '', ch: ln('M47 95L60 107L73 95', '#fdf3df', 6), hd: () => two(ci(34, 34, 10.5, '#4a4650') + ci(34, 34, 5, '#8d7f86', NS)) + HEAD('#4a4650') + el(60, 68, 14, 10.5, '#dcb994', NS) + two(ci(47, 55, 6.4, '#fff', NS)) + eyes(13, 55) + nose(63) + smile(68, 5) + blush(24, 66) },
  leo: { n: '石虎', c: '#dba75f', b: '#fff6e6', bk: pa('M78 120Q104 122 100 98Q98 92 93 95Q95 112 76 112Z', '#dba75f'), hd: () => two(pa('M30 46L29 19Q44 21 54 31Z', '#dba75f') + pa('M34 38L34 26Q41 28 46 33Z', '#fff3dc', NS)) + HEAD('#dba75f') + ln('M50 30V41M60 28V42M70 30V41', '#6b4325', 3.4) + ln('M55 31V40M65 31V40', '#fff6e6', 2.6) + two(el(46, 52, 8.4, 6.6, '#fff6e6', NS) + ln('M29 58l7 1M30 65l7 -1', '#6b4325', 2.6)) + two(el(53, 69, 8.5, 6.6, '#fff6e6', NS)) + eyes(13, 55) + nose(63, '#c4615a') + smile(68, 4.5) },
  deer: { n: '梅花鹿', c: '#cb8f55', b: '#fff1dc', hd: () => two(ln('M50 32Q47 20 40 12M46 22L36 21', OL, 6.6) + ln('M50 32Q47 20 40 12M46 22L36 21', '#a8794d', 3) + el(25, 47, 12, 6.5, '#cb8f55', 'transform="rotate(24 25 47)"') + el(26, 47, 7, 3, '#f6cdb4', NS + ' transform="rotate(24 26 47)"')) + HEAD('#cb8f55') + el(60, 71, 16, 11, '#fff1dc', NS) + ci(60, 36, 2.6, '#fff', NS) + two(ci(50, 39, 2.4, '#fff', NS) + ci(41, 44, 2, '#fff', NS)) + eyes(15, 57, 5) + nose(66, '#3a2a28', 5, 3.6) + smile(72, 4) + blush(24, 68) },
  monkey: { n: '獼猴', c: '#a08c78', b: '#e8d6c0', bk: ln('M78 124Q104 126 99 104Q96 95 90 100', OL, 8) + ln('M78 124Q104 126 99 104Q96 95 90 100', '#a08c78', 4), hd: () => two(ci(26, 57, 8, '#f2bfa2')) + HEAD('#a08c78') + pa('M60 44Q48 34 38 46Q32 60 43 73Q60 84 77 73Q88 60 82 46Q72 34 60 44Z', '#f7ccb0', NS) + eyes(11, 56) + two(ln('M43 47q6 -4 11 0', '#7c6655', 2.4)) + el(60, 64, 3.4, 2, '#a86d55', NS) + smile(69, 6) + blush(20, 66) },
  owl: { n: '貓頭鷹', c: '#b58c60', b: '#f6e6c8', hd: () => pa('M28 58Q26 34 32 18Q46 24 60 26Q74 24 88 18Q94 34 92 58Q90 85 60 85Q30 85 28 58Z', '#b58c60') + two(ci(46, 56, 14.5, '#f6e6c8', NS) + ln('M36 30l6 7M43 30l4 6', '#8a6642', 2.4)) + two(ci(46, 56, 8, '#ffc845')) + eyes(14, 56, 5) + pa('M55 62L65 62L60 71Z', '#f08c3a') },
  frog: { n: '樹蛙', c: '#7fc254', b: '#f4f6cf', hd: () => two(ci(38, 34, 12, '#7fc254') + ci(38, 33, 7.4, '#fff', NS)) + eye(39, 34, 4.8) + eye(81, 34, 4.8) + el(60, 60, 34, 25, '#7fc254') + pa('M30 66Q60 92 90 66Q84 82 60 84Q36 82 30 66Z', '#f4f6cf', NS) + ln('M34 63Q60 82 86 63', OL, 2.4) + two(ci(56, 55, 1.5, '#4d7f31', NS)) + blush(23, 62) },
  magpie: { n: '藍鵲', c: '#3d7fd0', b: '#eaf2fb', bk: pa('M74 116Q104 122 106 148Q98 150 92 140Q86 130 70 128Z', '#3d7fd0') + pa('M99 138Q105 143 106 148Q100 149 96 145Z', '#fff', NS), foot: '#e8573f', hd: () => HEAD('#2d3340') + pa('M60 28Q74 29 80 36Q70 40 60 36Z', '#cfe0f5', NS) + pa('M60 28Q46 29 40 36Q50 40 60 36Z', '#cfe0f5', NS) + two(ci(46, 54, 8, '#ffd23f', NS)) + eyes(14, 54, 5) + pa('M50 62Q60 56 70 62Q64 76 60 76Q56 76 50 62Z', '#e8573f') + ln('M52 64Q60 67 68 64', OL, 1.8) },
  pangolin: { n: '穿山甲', c: '#b98f63', b: '#f6e2c4', bk: pa('M76 112Q112 112 108 142Q90 144 74 132Z', '#a07748') + ln('M86 118q4 6 -2 12M96 122q4 7 -1 14', '#7c5832', 2), hd: () => two(el(27, 60, 5.5, 7.5, '#f1d9b5')) + HEAD('#a07748') + ln('M38 40q5.5 -7 11 0q5.5 -7 11 0q5.5 -7 11 0q5.5 -7 11 0M44 33q5.3 -6 10.6 0q5.3 -6 10.6 0q5.3 -6 10.6 0M33 48q5.4 -7 10.8 0q5.4 -7 10.8 0q5.4 -7 10.8 0q5.4 -7 10.8 0q5.4 -7 10.8 0', '#6f4c28', 2.2) + pa('M33 60Q36 51 48 52Q60 55 72 52Q84 51 87 60Q86 70 76 74Q74 90 60 90Q46 90 44 74Q34 70 33 60Z', '#f6e2c4') + eyes(16, 62) + el(60, 83, 5, 3.6, '#5a4038', NS) + blush(23, 69) },
  turtle: { n: '海龜', c: '#8cc07a', b: '#f3efc6', bk: el(60, 110, 34, 28, '#5f9160') + ln('M30 104l12 4M29 118l13 -1M90 104l-12 4M91 118l-13 -1', '#3f6b45', 2.6), hd: () => HEAD('#8cc07a') + pa('M44 31Q52 27 60 29Q68 27 76 31Q70 41 60 41Q50 41 44 31Z', '#5f9160', NS) + two(pa('M30 48Q36 40 41 44Q38 52 30 54Z', '#5f9160', NS)) + eyes(14, 56, 5) + two(ci(56, 65, 1.4, '#48704a', NS)) + smile(70, 6) + blush(23, 66) },
  otter: { n: '水獺', c: '#93705a', b: '#f3e1cb', bk: pa('M74 122Q106 124 110 140Q92 146 72 134Z', '#93705a'), hd: () => two(ci(33, 38, 7.5, '#93705a')) + HEAD('#93705a') + el(60, 69, 22, 14.5, '#f3e1cb', NS) + eyes(14, 53) + nose(62, '#3a2a28', 6, 4) + smile(69, 5) + two(ln('M43 68L30 66M43 72L31 74', '#6b4d3b', 1.8)) },
  rabbit: { n: '兔子', c: '#fbf1e6', b: '#fff', hd: () => two(el(44, 21, 8.5, 20, '#fbf1e6', 'transform="rotate(-9 44 21)"') + el(44, 22, 4, 13, '#f7b9b4', NS + ' transform="rotate(-9 44 22)"')) + HEAD('#fbf1e6') + eyes(14, 56) + el(60, 64, 3.6, 2.6, '#e88a8a', NS) + smile(67, 5) + re(57, 71.5, 6, 5, '#fff', 1.4, 'stroke-width="1.6"') + blush(23, 66) },
  dog: { n: '台灣犬', c: '#d9a05a', b: '#fff1dc', bk: pa('M78 118Q100 120 98 100Q94 88 86 94Q92 100 88 108Q84 112 76 110Z', '#d9a05a'), hd: () => two(pa('M31 48L27 16Q42 20 53 32Z', '#d9a05a') + pa('M29 28L27 16Q35 18 41 23Z', '#5b4336', NS)) + HEAD('#d9a05a') + el(60, 69, 17, 12, '#fff1dc', NS) + two(el(47, 47, 4, 2.6, '#fff1dc', NS)) + eyes(14, 56) + nose(63, '#2a2224', 5.4, 3.8) + smile(69, 5.5) + pa('M56 74Q60 84 64 74Z', '#ef7d7d', 'stroke-width="1.6"') },
  lion: { n: '花花獅', c: '#f2b84b', b: '#fff1cf', bk: ln('M78 122Q100 122 100 104', OL, 7) + ln('M78 122Q100 122 100 104', '#f2b84b', 3.4) + ci(100, 101, 6, '#f08aa0'), hd: () => { let p = ''; for (let i = 0; i < 12; i++) p += el(60, 18, 9.5, 14, i % 2 ? '#f9a8b8' : '#f47f97', 'transform="rotate(' + i * 30 + ' 60 54)"'); return p + el(60, 56, 29, 26, '#f2b84b') + eyes(12, 54) + el(60, 67, 12, 8, '#fff1cf', NS) + nose(62, '#b8544a') + smile(66, 5) + blush(20, 64); } },
  redpanda: { n: '小熊貓', c: '#c9623a', b: '#5b3426', bk: ln('M76 120Q108 126 106 98', OL, 15) + ln('M76 120Q108 126 106 98', '#c9623a', 11) + ln('M92 120l5 -8M104 110l-9 -4', '#f6d9b8', 5), hd: () => two(pa('M30 45Q24 22 38 21Q50 24 53 33Z', '#fff4e4') + pa('M35 38Q32 28 39 28Q45 30 47 34Z', '#c9623a', NS)) + HEAD('#c9623a') + two(el(45, 47, 7, 4.6, '#fff4e4', NS) + pa('M30 56Q36 54 42 62Q46 74 40 78Q30 70 30 56Z', '#fff4e4', NS)) + el(60, 69, 11, 8.4, '#fff4e4', NS) + eyes(14, 56) + nose(64) + smile(69, 4.4) },
  dolphin: { n: '白海豚', c: '#f6c3cf', b: '#fff', bk: pa('M76 122Q100 128 112 114Q114 130 108 146Q96 138 76 134Z', '#f6c3cf'), hd: () => pa('M50 30Q56 18 72 15Q67 23 71 31Z', '#ee9fb2') + HEAD('#f6c3cf') + pa('M29 63Q40 85 60 84.5Q80 85 91 63Q82 72 60 72Q38 72 29 63Z', '#fff', NS) + eyes(19, 54) + pa('M40 66Q44 58 60 58Q76 58 80 66Q80 74 60 75Q40 74 40 66Z', '#f6c3cf') + ln('M41 67Q60 73 79 67', OL, 2) + blush(26, 63, '#ec7f98') },
  yeti: { n: '雪怪', c: '#eef6fb', b: '', hd: () => two(pa('M38 30Q28 24 27 12Q38 14 46 26Z', '#8fa3b5')) + pa('M26 58Q22 50 29 46Q26 36 36 36Q38 26 48 30Q54 22 60 28Q66 22 72 30Q82 26 84 36Q94 36 91 46Q98 50 94 58Q98 68 90 71Q89 82 78 80Q70 88 60 84Q50 88 42 80Q31 82 30 71Q22 68 26 58Z', '#eef6fb') + el(60, 60, 22, 17, '#9fcdea', NS) + eyes(10, 56) + smile(64, 6) + two(pa('M53 68L55 73L58 69Z', '#fff', 'stroke-width="1.4"')) + blush(17, 64) },
  dragon: { n: '小龍', c: '#54b8a8', b: '#fbe9b5', bk: pa('M76 118Q110 122 112 98Q104 104 98 100Q98 112 76 110Z', '#54b8a8') + two(pa('M40 98Q18 88 10 100Q18 100 18 110Q28 106 40 112Z', '#f3a24c')), hd: () => two(pa('M44 31Q36 22 38 9Q50 16 53 28Z', '#fbe9b5')) + two(pa('M29 52Q14 46 12 36Q26 34 34 42Z', '#54b8a8')) + HEAD('#54b8a8') + pa('M60 28L55 36H65Z', '#f3a24c', NS) + ci(60, 42, 3, '#f3a24c', NS) + el(60, 71, 19, 11, '#fbe9b5', NS) + eyes(15, 54, 5.2) + two(ci(55, 66, 1.6, '#3d7f74', NS)) + smile(72, 6) + blush(24, 65) },
  robot: { n: '小機器人', c: '#a9bccb', b: '', ch: re(48, 102, 24, 16, '#2f4a63', 3, NS) + ci(54, 110, 2.6, '#ff7a6b', NS) + ci(61, 110, 2.6, '#ffd95a', NS) + ci(68, 110, 2.6, '#7fe0a7', NS), hd: () => ln('M60 28V14', OL, 3) + ci(60, 11, 5, '#ffb03a') + two(re(20, 46, 9, 20, '#6f8798', 4)) + re(28, 28, 64, 55, '#c8d6e0', 16) + re(36, 38, 48, 33, '#20384d', 11, NS) + two(re(44, 47, 8, 11, '#7ff0dc', 4, NS)) + ln('M53 63q7 5 14 0', '#7ff0dc', 3) },
};
const BASE = ['bear', 'leo', 'deer', 'monkey', 'owl', 'frog', 'magpie', 'pangolin', 'turtle', 'otter', 'rabbit', 'dog'], SPECIAL = ['lion', 'redpanda', 'dolphin', 'yeti', 'dragon', 'robot'];
const BG = ['#d6ebe1', '#fbe0a6', '#cfe3f7', '#f8d1c8', '#e2d6f3', '#cdeef0'];

const flower = (x, y, r, c, m) => { let s = ''; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; s += ci((x + Math.cos(a) * r).toFixed(1), (y + Math.sin(a) * r).toFixed(1), r * .72, c, NS); } return s + ci(x, y, r * .62, m || '#ffd95a', NS); };
const star = (x, y, r, c, m) => { let d = ''; for (let i = 0; i < 10; i++) { const a = i * .6283 - 1.5708, q = i % 2 ? r * .48 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); } return pa(d + 'Z', c, m || NS); };
const HAT = [
  { n: '草帽', c: [['#f1cf7a', '#e2574c'], ['#f7e3b0', '#3d7fd0'], ['#d9a95a', '#5f9160']], f: (a, b) => pa('M42 32Q41 9 60 9Q79 9 78 32Z', a) + pa('M42 24Q60 30 78 24L78 33H42Z', b, NS) + el(60, 34, 39, 7.5, a) + ln('M30 34Q60 40 90 34', '#c79a45', 1.6) },
  { n: '花環', c: [['#f47f97', '#fff'], ['#ffb03a', '#f6d1e0'], ['#8f7bd6', '#cfe3f7']], f: (a, b) => ln('M30 43Q34 27 60 25Q86 27 90 43', '#5f9160', 5) + [[31, 41], [40, 32], [50, 27], [60, 25], [70, 27], [80, 32], [89, 41]].map((p, i) => flower(p[0], p[1], 5.4, i % 2 ? b : a)).join('') },
  { n: '斗笠', c: [['#e6c98a', '#b88b45'], ['#cfe0a8', '#6d8f4a'], ['#f3b6a6', '#b8544a']], f: (a, b) => pa('M18 37Q60 47 102 37L60 6Z', a) + ln('M60 8L38 39M60 8L60 42M60 8L82 39M44 20Q60 25 76 20M31 29Q60 37 89 29', b, 1.6) },
  { n: '探險帽', c: [['#c8a878', '#6b4a34'], ['#9fb58a', '#41573a'], ['#e8a86a', '#8a3f33']], f: (a, b) => pa('M40 33Q38 11 50 12Q56 17 60 13Q64 17 70 12Q82 11 80 33Z', a) + pa('M40 26Q60 32 80 26V34H40Z', b, NS) + pa('M22 34Q40 28 60 33Q80 28 98 34Q86 43 60 39Q34 43 22 34Z', a) + pa('M74 28Q82 14 90 12Q90 24 80 30Z', '#e8573f') },
  { n: '船長帽', c: [['#ffffff', '#2f4a78'], ['#ffe9b8', '#8a3f33'], ['#d8f0ea', '#2c6e58']], f: (a, b) => pa('M34 26Q30 10 60 9Q90 10 86 26Q60 18 34 26Z', a) + pa('M38 24Q60 17 82 24V34Q60 28 38 34Z', b) + pa('M40 33Q60 26 80 33Q72 42 60 41Q48 42 40 33Z', '#26303c') + star(60, 25, 5, '#ffd95a') },
  { n: '潛水鏡', c: [['#ffb03a', '#9fdcf2'], ['#ef6f6f', '#c4f0d8'], ['#7a6fd0', '#ffe39a']], f: (a, b) => ln('M88 38Q104 34 101 6', OL, 7.6) + ln('M88 38Q104 34 101 6', a, 3.6) + ln('M29 43L36 34M91 43L84 34', '#26303c', 4) + re(34, 23, 52, 19, a, 9) + re(39, 27, 42, 11, b, 5.5, NS) + ln('M44 34l5 -5M50 35l5 -5', '#fff', 1.8) },
  { n: '毛線帽', c: [['#e2574c', '#fff4e4'], ['#3d7fd0', '#ffe39a'], ['#5f9160', '#f6d1e0']], f: (a, b) => pa('M32 37Q30 11 60 11Q90 11 88 37Z', a) + ln('M44 15Q40 24 41 32M60 12V31M76 15Q80 24 79 32', b, 2.4) + re(29, 30, 62, 11, b, 5.5) + ci(60, 9, 7, b) },
  { n: '耳罩', c: [['#f6a5b6', '#fff'], ['#9fcdea', '#2f4a78'], ['#ffd95a', '#8a6642']], f: (a, b) => ln('M29 50Q30 25 60 25Q90 25 91 50', OL, 8) + ln('M29 50Q30 25 60 25Q90 25 91 50', b, 4) + two(ci(27, 55, 10, a) + ci(27, 55, 4.6, '#fff', NS + ' opacity=".55"')) },
  { n: '礦工帽', c: [['#ffc845', '#e08a1e'], ['#f08a5a', '#b8432f'], ['#8fd3b4', '#2c6e58']], f: (a, b) => pa('M34 34Q33 11 60 11Q87 11 86 34Z', a) + pa('M55 11Q60 9 65 11V26H55Z', b, NS) + pa('M27 34Q60 27 93 34Q94 40 88 40Q60 34 32 40Q26 40 27 34Z', a) + ci(60, 25, 7.5, '#fff8d8') + ln('M60 25h0', '#ffe39a', 7) },
  { n: '皇冠', c: [['#ffd23f', '#e2574c'], ['#dfe7ee', '#3d7fd0'], ['#f7b9a0', '#8f5fc0']], f: (a, b) => pa('M36 37L32 13L47 24L60 7L73 24L88 13L84 37Q60 31 36 37Z', a) + ci(32, 12, 3.4, b) + ci(60, 7, 3.8, b) + ci(88, 12, 3.4, b) + pa('M60 21L65 27L60 33L55 27Z', b, 'stroke-width="1.6"') },
  { n: '星星帽', c: [['#4a4f9a', '#ffd95a'], ['#8a3f7a', '#ffe3f0'], ['#2c6e58', '#ffe39a']], f: (a, b) => pa('M38 36Q46 20 64 1Q70 -1 72 5Q66 9 68 14Q78 26 82 36Z', a) + star(56, 25, 5, b) + star(68, 28, 3.4, b) + star(63, 13, 3, b) + pa('M24 37Q60 25 96 37Q90 45 60 40Q30 45 24 37Z', a) },
  { n: '星星髮箍', c: [['#7ff0dc', '#ffd95a'], ['#f6a5b6', '#fff'], ['#ffb03a', '#9fdcf2']], f: (a, b) => two(ln('M46 28Q40 20 44 15Q38 13 39 8', OL, 2.2) + star(38, 6, 7.4, b, 'stroke-width="1.8"')) + ln('M30 42Q34 26 60 26Q86 26 90 42', OL, 6.6) + ln('M30 42Q34 26 60 26Q86 26 90 42', a, 3) },
];
const WEAR = [
  { n: '吊帶褲', c: [['#4f86c6', '#ffd95a'], ['#e2785a', '#fff'], ['#5f9160', '#ffe39a']], f: (a, b) => pa('M40 112Q37 128 45 133H75Q83 128 80 112L73 110V100H47V110Z', a) + ln('M48 101L45 89M72 101L75 89', a, 5) + re(53, 106, 14, 9, b, 2, 'stroke-width="1.6"') + ci(49, 102, 2, b, NS) + ci(71, 102, 2, b, NS) },
  { n: '探險背心', c: [['#b99a68', '#6b4a34'], ['#7d9a72', '#41573a'], ['#d98a5a', '#8a3f33']], f: (a, b) => two(pa('M42 88Q36 114 41 126H54L52 88Z', a) + re(42, 108, 10, 9, b, 2, 'stroke-width="1.6"') + ln('M43 111H51', a, 1.4)) + ln('M44 87L60 96L76 87', '#e2574c', 5) },
  { n: '條紋衫', c: [['#ffffff', '#2f6aa3'], ['#fff4d6', '#c0453a'], ['#eafaf3', '#2c6e58']], f: (a, b) => pa('M41 88Q36 112 39 124H81Q84 112 79 88Q60 96 41 88Z', a) + ln('M40 99Q60 106 80 99M39 108Q60 115 81 108M39 117Q60 124 81 117', b, 4) + pa('M50 90L60 100L70 90L66 88H54Z', b) },
  { n: '毛衣圍巾', c: [['#7fb0d8', '#e2574c'], ['#e9a6b8', '#5b4a8a'], ['#e8c56a', '#2c6e58']], f: (a, b) => pa('M41 90Q36 112 40 125H80Q84 112 79 90Z', a) + ln('M46 112l4 -4l4 4l4 -4l4 4l4 -4l4 4l4 -4', '#fff', 2.2) + re(40, 119, 40, 7, '#fff', 3.4, NS + ' opacity=".7"') + pa('M66 90L74 112L64 114L58 92Z', b) + pa('M37 86Q60 99 83 86Q86 94 78 96Q60 103 42 96Q34 94 37 86Z', b) },
  { n: '披風', c: [['#8f5fc0', '#ffd23f'], ['#c0453a', '#ffe9b8'], ['#2f6aa3', '#d8f0ea']], b: a => pa('M44 88Q20 112 18 136Q40 130 60 136Q80 130 102 136Q100 112 76 88Z', a), f: (a, b) => pa('M40 87Q60 97 80 87L78 95Q60 103 42 95Z', a) + ci(60, 97, 5, b) },
  { n: '太空衣', c: [['#f4f7fa', '#f08a3a'], ['#ffe9c4', '#3d7fd0'], ['#d9ecff', '#8f5fc0']], f: (a, b) => two(pa('M44 94Q28 102 29 115Q34 121 40 113Q43 106 47 104Z', a) + el(33, 116, 4.6, 4.6, b)) + pa('M41 90Q34 126 45 133H75Q86 126 79 90Z', a) + re(49, 103, 22, 14, '#cfdbe6', 3, 'stroke-width="1.8"') + ci(55, 110, 2.4, '#e2574c', NS) + ci(62, 110, 2.4, '#5fc08a', NS) + ln('M40 124H80', b, 3) + pa('M38 86Q60 98 82 86Q84 93 78 95Q60 101 42 95Q36 93 38 86Z', b) + two(el(49, 134, 10, 5.4, b)) },
];
const PET = [
  { n: '小瓢蟲', c: [['#e8453c', '#2a2224'], ['#ffb03a', '#4a2f22'], ['#5f8fe0', '#26304a']], f: (a, b) => ln('M14 12l-5 -6M22 10l2 -7', OL, 2) + ci(15, 19, 9, b) + pa('M12 36Q8 14 27 14Q43 16 42 36Z', a) + ln('M27 15V35', OL, 2) + ci(20, 23, 2.8, b, NS) + ci(34, 23, 2.8, b, NS) + ci(21, 31, 2.4, b, NS) + ci(34, 31, 2.4, b, NS) + ci(11, 18, 2.6, '#fff', NS) + ci(11, 18.4, 1.3, OL, NS) },
  { n: '蝸牛', c: [['#e8a86a', '#b8683a'], ['#f3a5b6', '#b84f6a'], ['#8fc7e8', '#3d7fa8']], f: (a, b) => ln('M10 20L6 10M15 19L16 9', OL, 2.2) + pa('M4 27Q3 18 12 18Q19 19 19 29H36Q42 30 42 37H10Q4 36 4 27Z', '#f7e2b0') + ci(29, 21, 12, a) + ln('M29 21q4 -4 5 1q0 7 -7 6q-7 -3 -4 -10q5 -6 12 -2', b, 2.2) + ci(8.6, 25, 1.7, OL, NS) + ln('M8 30q3 2 5 0', OL, 1.5) },
  { n: '寄居蟹', c: [['#f7c9a0', '#e2785a'], ['#d8c4ee', '#8f5fc0'], ['#bfe6d2', '#3f8f70']], f: (a, b) => pa('M14 32Q10 12 28 6Q42 12 40 32Z', a) + ln('M18 22Q28 17 39 23M22 13Q29 10 35 14', b, 2.2) + ln('M20 38l-4 4M27 39v4M34 38l4 4', OL, 2.4) + pa('M10 32Q12 25 24 27Q38 27 38 37Q24 42 12 38Z', '#ef7a5a') + ci(8, 33, 5.6, '#ef7a5a') + ln('M16 28v-7M22 27v-7', OL, 2) + ci(16, 19, 2.8, '#fff', 'stroke-width="1.4"') + ci(22, 18.6, 2.8, '#fff', 'stroke-width="1.4"') + ci(16, 19.4, 1.2, OL, NS) + ci(22, 19, 1.2, OL, NS) },
  { n: '雪球鳥', c: [['#ffffff', '#5b4336'], ['#ffe9c4', '#b8683a'], ['#d9ecff', '#3d6fa8']], f: (a, b) => pa('M34 26Q46 22 43 10Q36 14 31 20Z', b) + el(21, 26, 16.5, 14.5, a) + pa('M24 27Q36 25 35 34Q28 37 23 33Z', b) + ci(14, 23, 1.9, OL, NS) + ci(25, 22, 1.9, OL, NS) + pa('M17 25h5l-2.5 4Z', '#3a2e2a', NS) + ln('M17 40v3M25 40v3', OL, 2) },
  { n: '小蝙蝠', c: [['#7c6bb5', '#c9bdf0'], ['#5b6b7a', '#c4d3de'], ['#b8577a', '#f6c3d3']], f: (a, b) => two44(pa('M16 20Q6 8 1 18Q6 20 5 28Q11 25 14 30Z', b)) + two44(pa('M14 14L13 4L20 9Z', a)) + ci(22, 21, 11, a) + ci(18, 20, 2, OL, NS) + ci(26, 20, 2, OL, NS) + ln('M18 25q4 3 8 0', OL, 1.7) + pa('M19 26.6l1.4 3l1.4 -2.4Z', '#fff', NS) },
  { n: '星星寶寶', c: [['#ffd23f', '#f39a8c'], ['#9fe0f2', '#f39a8c'], ['#f6a5d0', '#fff']], f: (a, b) => star(22, 23, 19, a, '') + ci(17, 22, 2.1, OL, NS) + ci(27, 22, 2.1, OL, NS) + ln('M19 27q3 3 6 0', OL, 1.8) + el(13, 26, 2.4, 1.6, b, NS) + el(31, 26, 2.4, 1.6, b, NS) },
];
function two44(s) { return s + G(s, 'transform="translate(44) scale(-1 1)"'); }
const RING = [{ n: '花花框', c: ['#f47f97', '#ffd95a'] }, { n: '竹子框', c: ['#5f9160', '#b7d98f'] }, { n: '海浪框', c: ['#2f8fc0', '#bfe9f5'] }, { n: '雪花框', c: ['#7fa8d0', '#ffffff'] }, { n: '水晶框', c: ['#8f5fc0', '#e0c9ff'] }, { n: '星空框', c: ['#2f3570', '#ffd23f'] }];

const pick = (list, id) => { const m = /^(\d{1,2})\.([0-2])$/.exec(id || ''), x = m && list[+m[1]]; return x ? { x, c: x.c[+m[2]] } : null; };
const kindOf = a => KIND[a && a.b] || null;
const headOf = a => { const k = kindOf(a), h = pick(HAT, a.h); return k.hd() + (h ? h.x.f(...h.c) : ''); };
function figure(a, o) {
  const k = kindOf(a); if (!k) return ''; o = o || {};
  const b = BODY(k.c, k.b), w = pick(WEAR, a.w), p = o.nopet ? null : pick(PET, a.p);
  return '<svg viewBox="' + (p ? '0 -2 138 142' : '2 -2 116 142') + '" aria-hidden="true">' + el(60, 132, 34, 5, 'rgba(20,30,27,.18)') + G(out((w && w.x.b ? w.x.b(...w.c) : '') + (k.bk || '') + b.arms + (k.foot ? two(el(49, 134, 10, 5.4, k.foot)) : b.feet) + b.body + (w ? '' : k.ch || '') + (w ? w.x.f(...w.c) : '')), 'transform="translate(0 -6)"') + out(headOf(a)) + (p ? G(out(p.x.f(...p.c), 2.2), 'transform="translate(93 92)"') : '') + '</svg>';
}
function face(a, o) {
  const k = kindOf(a); if (!k) return ''; o = o || {}; const r = /^[0-5]$/.test(a.r || '') ? RING[+a.r] : null, id = 'f' + (face.n = (face.n || 0) + 1);
  return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="' + id + '"><circle cx="50" cy="50" r="' + (r ? 45 : 49) + '"/></clipPath></defs>' + ci(50, 50, r ? 46 : 49.5, BG[a.c | 0] || BG[0]) + (o.pic ? '<image xlink:href="' + o.pic + '" x="1" y="1" width="98" height="98" clip-path="url(#' + id + ')"/>' : G(G(out(pa('M44 84Q30 92 27 118H93Q90 92 76 84Z', k.c) + headOf(a)), 'transform="translate(-10 1)"'), 'clip-path="url(#' + id + ')"')) + (r ? ci(50, 50, 46, 'none', 'stroke="' + r.c[0] + '" stroke-width="7"') + ci(50, 50, 46, 'none', 'stroke="' + r.c[1] + '" stroke-width="4" stroke-dasharray="1 11" stroke-linecap="round"') : '') + '</svg>';
}
const petSvg = id => { const p = pick(PET, id); return p ? '<svg viewBox="-1 0 46 46" aria-hidden="true">' + out(p.x.f(...p.c), 2.2) + '</svg>' : ''; };
const hatSvg = id => { const h = pick(HAT, id); return h ? '<svg viewBox="14 -4 92 72" aria-hidden="true">' + out(h.x.f(...h.c)) + '</svg>' : ''; };
const wearSvg = id => { const w = pick(WEAR, id); return w ? '<svg viewBox="14 80 92 62" aria-hidden="true">' + out((w.x.b ? w.x.b(...w.c) : '') + w.x.f(...w.c)) + '</svg>' : ''; };

const SP = {
  tree: ln('M0 0V-14', OL, 9) + ln('M0 0V-14', '#8a5a3a', 5) + ci(0, -28, 17, '#6fae5e') + ci(-6, -33, 5, '#8cc87a', NS), bush: pa('M-20 0Q-24 -12 -12 -13Q-8 -23 2 -18Q12 -22 14 -12Q23 -10 19 0Z', '#7dbb6a'),
  tulip: ln('M-9 0V-12M0 0V-17M9 0V-11', '#4f8a4a', 2.4) + [[-9, -12, '#f47f97'], [0, -17, '#ffb03a'], [9, -11, '#b58be0']].map(p => pa('M' + (p[0] - 5) + ' ' + (p[1] - 7) + 'l3 3l2 -4l2 4l3 -3v5q-5 6 -10 0Z', p[2], 'stroke-width="1.6"')).join(''), daisy: ln('M-6 0V-9M6 0V-12', '#4f8a4a', 2.2) + flower(-6, -12, 4.4, '#fff') + flower(6, -16, 4.8, '#f9c0cf'), mill: pa('M-12 0L-7 -34H7L12 0Z', '#f8e6da') + pa('M-10 -33L0 -45L10 -33Z', '#c0683a') + G(ln('M0 -34L16 -50M0 -34L16 -18M0 -34L-16 -50M0 -34L-16 -18', OL, 6.4) + ln('M0 -34L16 -50M0 -34L16 -18M0 -34L-16 -50M0 -34L-16 -18', '#fffaf0', 3), '') + ci(0, -34, 3.4, '#ffd95a') + re(-4, -12, 8, 12, '#8a5a3a', 2),
  bamboo: [[-12, 40], [0, 54], [11, 44]].map((b, i) => ln('M' + b[0] + ' 0V-' + b[1], OL, 8.4) + ln('M' + b[0] + ' 0V-' + b[1], ['#7fb25a', '#93c46a', '#6fa24e'][i], 4.6) + ln('M' + (b[0] - 3) + ' -14h6M' + (b[0] - 3) + ' -28h6', '#4f7a38', 1.8) + pa('M' + b[0] + ' -' + b[1] + 'q8 -9 17 -5q-6 8 -17 5ZM' + b[0] + ' -' + (b[1] - 10) + 'q-9 -7 -16 -1q7 6 16 1Z', '#a5d07c', 'stroke-width="1.5"')).join(''), shroom: re(-4, -11, 8, 11, '#fff4dc', 3) + pa('M-14 -9Q-13 -24 0 -24Q13 -24 14 -9Q0 -5 -14 -9Z', '#d98a4a') + ln('M-7 -15l3 -3M4 -18l3 2', '#fff0d2', 2.6), rock: pa('M-16 0Q-18 -10 -8 -14Q2 -20 10 -12Q19 -9 16 0Z', '#aab4b0') + ln('M-6 -9l6 -3', '#d5dcd6', 2.4), lamp: ln('M0 0V-26', OL, 4) + re(-7, -40, 14, 15, '#ffe39a', 4) + pa('M-10 -39L0 -48L10 -39Z', '#8a5a3a'),
  palm: ln('M0 0Q3 -18 -3 -36', OL, 9) + ln('M0 0Q3 -18 -3 -36', '#b98a54', 5) + [[-24, -34, -14, -48], [-26, -44, -10, -56], [18, -32, 10, -48], [20, -44, 6, -57]].map(p => pa('M-3 -37Q' + p[2] + ' ' + p[3] + ' ' + p[0] + ' ' + p[1] + 'Q' + (p[2] * .7).toFixed(1) + ' ' + (p[3] + 11) + ' -3 -37Z', '#6fae5e', 'stroke-width="1.8"')).join('') + ci(-7, -34, 3.4, '#8a5a3a', 'stroke-width="1.5"') + ci(1, -33, 3.4, '#8a5a3a', 'stroke-width="1.5"'), shell: pa('M0 0L-13 -9Q-12 -21 0 -21Q12 -21 13 -9Z', '#f9c0cf') + ln('M0 -1V-19M-1 -1L-8 -17M1 -1L8 -17', '#d97f95', 1.5), starfish: star(0, -10, 12, '#f39a5c', 'stroke-width="2"') + ci(-2.6, -11, 1.1, OL, NS) + ci(2.6, -11, 1.1, OL, NS), light: pa('M-11 0L-7 -46H7L11 0Z', '#fffaf0') + pa('M-9.8 -14L-8.700 -26H8.700L9.800 -14Z', '#e2574c') + re(-9, -52, 18, 6, '#e2574c', 1) + re(-6, -62, 12, 10, '#ffe39a', 1) + pa('M-9 -61L0 -71L9 -61Z', '#e2574c'), crab: ln('M-10 -3l-5 3M10 -3l5 3M-12 -8l-6 -5M12 -8l6 -5', OL, 2.2) + ci(-19, -15, 4, '#ef7a5a', 'stroke-width="1.6"') + ci(19, -15, 4, '#ef7a5a', 'stroke-width="1.6"') + el(0, -7, 12, 7.5, '#ef7a5a') + ci(-4, -9, 1.7, OL, NS) + ci(4, -9, 1.7, OL, NS),
  snowtree: ln('M0 0V-9', OL, 8) + ln('M0 0V-9', '#8a5a3a', 4) + pa('M-18 -7L0 -32L18 -7Z', '#4f8f7c') + pa('M-14 -22L0 -46L14 -22Z', '#5fa08c') + pa('M-7.600 -33L0 -46L7.600 -33Q3 -30 0 -33Q-3 -30 -7.600 -33Z', '#fff', 'stroke-width="1.6"'), snowman: ci(0, -11, 12, '#fff') + ci(0, -29, 9, '#fff') + ci(-3, -31, 1.3, OL, NS) + ci(3, -31, 1.3, OL, NS) + pa('M0 -28L9 -26L0 -25.500Z', '#f08a3a', 'stroke-width="1.2"') + ln('M-8 -21Q0 -17 8 -21', '#e2574c', 4) + ci(0, -13, 1.4, OL, NS) + ci(0, -8, 1.4, OL, NS), igloo: pa('M-24 0Q-24 -26 0 -26Q24 -26 24 0Z', '#eef6fb') + ln('M-22 -9H22M-17 -18H17M-8 -26V-18M8 -26V-18M-14 -18V-9M14 -18V-9', '#a9c6da', 1.6) + pa('M-8 0V-6Q-8 -14 0 -14Q8 -14 8 0Z', '#4f6f8a'),
  crystal: pa('M-14 0L-18 -18L-10 -28L-4 0Z', '#a88be0') + pa('M-6 0L-7 -30L2 -44L9 -28L8 0Z', '#c7aef5') + pa('M6 0L12 -20L20 -14L16 0Z', '#8f6fd0') + ln('M1 -40V-6', '#efe4ff', 2), gem: pa('M-11 -12L-6 -19H6L11 -12L0 0Z', '#7fe0d0') + ln('M-11 -12H11M-4 -12L0 -1L4 -12', '#3f9a8c', 1.5), stala: pa('M-13 0Q-6 -8 -3 -30Q2 -8 13 0Z', '#8f84a8'), torch: ln('M0 0V-22', OL, 7) + ln('M0 0V-22', '#8a5a3a', 3.4) + pa('M-6 -22Q-8 -32 0 -40Q8 -32 6 -22Q0 -18 -6 -22Z', '#ffb03a') + ci(0, -26, 2.6, '#fff0b8', NS),
  planet: ci(0, -18, 13, '#f3a24c') + ln('M-8 -23q8 4 16 0M-10 -14q10 5 20 0', '#d97f2e', 2.4) + pa('M-21 -11Q-24 -16 -13 -20Q-20 -13 -4 -12Q14 -13 20 -24Q26 -22 20 -16Q6 -5 -8 -6Q-18 -7 -21 -11Z', '#ffe39a', 'stroke-width="1.7"'), rocket: pa('M-8 -8L-14 0H-6ZM8 -8L14 0H6Z', '#e2574c') + pa('M-8 -4Q-13 -28 0 -44Q13 -28 8 -4Z', '#f4f7fa') + ci(0, -24, 4.6, '#7fd0ec') + pa('M-4 -3Q0 9 4 -3Z', '#ffb03a'), starl: star(0, -9, 9, '#ffd95a', 'stroke-width="1.8"'), scope: ln('M0 -14L-8 0M0 -14L8 0M0 -14V0', OL, 2.6) + G(re(-16, -22, 28, 10, '#7fa8d0', 3) + re(11, -24, 6, 14, '#4f6f9a', 2), 'transform="rotate(-24 0 -16)"'), cloud: pa('M-24 0Q-32 -12 -18 -15Q-14 -27 -1 -21Q10 -28 15 -16Q29 -14 23 0Z', '#fff'), post: ln('M0 0V-24', OL, 5) + ln('M0 0V-24', '#a87a4c', 2) + pa('M-17 -33H13L20 -26L13 -19H-17Z', '#f3cf8f'),
};
for (const k in SP) SP[k] = SP[k].replace(/(\d\.\d)00\b/g, '$1');
const z = (n, x, y, s) => G(SP[n], 'transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')"');

function chest(k) {
  const a = k === 'shut' ? ['#b9b3a6', '#a39c8d', '#d5d0c4'] : ['#c98a4a', '#a86a30', '#ffd23f'];
  return k === 'open' ? pa('M-15 -13L-12 -27Q0 -33 12 -27L15 -13Z', a[1]) + el(0, -13, 15, 4, '#5b3a22') + re(-15, -12, 30, 13, a[0], 2) + re(-3.4, -13, 6.8, 8, a[2], 1.5, 'stroke-width="1.6"')
    : re(-15, -13, 30, 14, a[0], 2) + pa('M-16 -13Q-16 -27 0 -27Q16 -27 16 -13Z', a[0]) + ln('M-9 -25V0M9 -25V0', a[2], 3) + ln('M-16 -13H16', OL, 2) + re(-4, -17, 8, 9, a[2], 1.5, 'stroke-width="1.6"') + ci(0, -13, 1.2, OL, NS);
}
function mapPic(n, got, bg, ics) {
  const W = 168, H = 120, cw = W / Math.ceil(n / Math.max(1, Math.round(Math.sqrt(n / 1.4)))), rows = Math.max(1, Math.round(Math.sqrt(n / 1.4))), cols = Math.ceil(n / rows), ch = H / rows;
  let s = '', cov = ''; for (let i = 0; i < n; i++) if (i >= got) cov += re((i % cols) * cw, (i / cols | 0) * ch, i === n - 1 ? W - (i % cols) * cw : cw, ch, '#cfc4ad', 0, 'stroke="#8a7a5c" stroke-width="2" stroke-dasharray="5 5"') + '<text x="' + ((i % cols) * cw + cw / 2) + '" y="' + ((i / cols | 0) * ch + ch / 2 + 9) + '" text-anchor="middle" font-size="26" font-weight="700" fill="#8a7a5c" stroke="none">?</text>';
  s = re(0, 0, W, H, bg, 0) + ln('M10 104Q46 96 50 70Q54 44 88 50Q122 56 126 28', '#fffaf0', 9) + ln('M10 104Q46 96 50 70Q54 44 88 50Q122 56 126 28', '#c79a5a', 2.4).replace('stroke-linecap="round"', 'stroke-dasharray="5 7"') + z(ics[0], 30, 64, .9) + z(ics[1], 84, 104, .9) + z(ics[2], 138, 102, .8) + ln('M126 18l14 14M140 18l-14 14', '#e2574c', 5);
  return '<svg viewBox="-4 -4 176 128" aria-hidden="true">' + out(s + cov + re(0, 0, W, H, 'none', 4), 2) + '</svg>';
}
const AREAS = [
  { n: '花田小路', g: '#cfe8a4', r: '#f6e3b4', ic: ['tulip', 'tree', 'daisy', 'mill', 'tulip', 'bush', 'daisy', 'tree', 'tulip'] },
  { n: '竹林', g: '#a9d08e', r: '#f0dfb4', ic: ['bamboo', 'shroom', 'bamboo', 'rock', 'lamp', 'bamboo', 'shroom'] },
  { n: '海邊', g: '#f8e3ae', r: '#fff8e2', ic: ['palm', 'shell', 'light', 'starfish', 'crab', 'palm', 'shell'] },
  { n: '雪山', g: '#d9eaf5', r: '#ffffff', ic: ['snowtree', 'snowman', 'snowtree', 'igloo', 'rock', 'snowtree', 'snowman'] },
  { n: '水晶洞', g: '#6f6296', r: '#cbbfe6', dk: 1, ic: ['crystal', 'gem', 'stala', 'torch', 'crystal', 'stala', 'gem'] },
  { n: '星空', g: '#2d3470', r: '#8f98dc', dk: 1, ic: ['starl', 'planet', 'scope', 'starl', 'rocket', 'starl', 'cloud'] },
];
const RANK = '-qpocdeba', LSTR = /^[-*o][-qpocdeba]{1,200}$/, LPG = /^[a-z0-9]{1,8}$/, LUN = /^[a-z0-9]{2,8}(-[a-z0-9]{1,6})?$/;
const isO = x => !!x && typeof x === 'object' && !Array.isArray(x), pos = x => (typeof x === 'number' && isFinite(x) && x > 0 && x < 1e16 ? Math.floor(x) : 0);

const OWNP = { wg: 's1', we: 's2', wc: 's3' };
function slot(page, qid) {
  const m = /^([a-z0-9]{2,8}(?:-[a-z0-9]{1,6})?)-(\d{1,3})(o?)$/.exec(qid); if (!m) return null;
  let u = m[1], pg = String(page); const n = +m[2]; if (n < 1 || n > 200) return null;
  if (pg !== 'wego' && !/^s\d-\d\d$/.test(u)) { pg = 'wego'; const w = /^(wg|we|wc)-(\d\d)$/.exec(u); if (w) u = OWNP[w[1]] + '-' + w[2]; }
  return [pg, u + m[3], n];
}
const newBook = t => ({ v: 1, t: t || 0, q: {}, o: 0, s: 0, a: {} });
const at = (R, s) => { const x = (R.q[s[0]] || {})[s[1]]; return (x && x[s[2]]) || '-'; };
function mark(R, s, ch) {
  const p = R.q[s[0]] || (R.q[s[0]] = {}); let x = p[s[1]] || '-'; while (x.length <= s[2]) x += '-';
  if (RANK.indexOf(ch) <= RANK.indexOf(x[s[2]])) { if (!p[s[1]] && ch === '-') delete p[s[1]]; return false; }
  p[s[1]] = x.slice(0, s[2]) + ch + x.slice(s[2] + 1); return true;
}
const right = e => isO(e) && (e.ok === true || pos(e.d) > 0);
function letter(e, since, was) { if (!right(e)) return ''; if (!pos(e.d) || e.d < since) return 'o'; return e.w >= 2 ? 'c' : was === 'p' ? 'd' : was === 'q' ? 'e' : e.w === 1 ? 'b' : 'a'; }
function whole(R, page, unit, qn) {
  const p = R.q[page], x = p && p[unit]; if (!x || !qn || x[0] !== '-' || x.length <= qn) return false;
  const y = x.slice(1, qn + 1); if (/[-pq]/.test(y)) return false;
  p[unit] = (/[^o]/.test(y) ? '*' : 'o') + x.slice(1); return true;
}
const bonus = (x, L) => x[0] === '*' && (x.slice(1).match(/[cd]/g) || []).length <= L.low;
function score(R, L, ok) {
  let all = 0, won = 0;
  for (const pg in R.q) for (const u in R.q[pg]) {
    const x = R.q[pg][u];
    for (let i = 1; i < x.length; i++) { const v = L.points[x[i]] || 0; if (!v || (ok && !ok(pg, u, i))) continue; all += v; if (x[i] !== 'o') won += v; }
    if (bonus(x, L) && (!ok || ok(pg, u, 0))) { all += L.unit; won += L.unit; }
  }
  return { all, won };
}
function cleanLook(a) {
  const o = {}; if (!isO(a)) return o;
  if (/^[a-z]{2,12}$/.test(a.b || '')) o.b = a.b;
  if (a.c >= 0 && a.c <= 5) o.c = Math.floor(a.c);
  for (const k of ['h', 'w', 'p']) if (/^\d{1,2}\.[0-2]$/.test(a[k] || '')) o[k] = a[k];
  if (/^\d$/.test(a.r || '')) o.r = a.r;
  if (pos(a.m)) o.m = pos(a.m);
  return o;
}
function cleanBook(x) {
  const o = newBook(0); if (!isO(x)) return o; let n = 0;
  o.t = pos(x.t); o.o = Math.min(pos(x.o), 99999); o.s = Math.min(pos(x.s), 999999); o.a = cleanLook(x.a);
  if (isO(x.q)) for (const p in x.q) if (LPG.test(p) && isO(x.q[p])) for (const u in x.q[p]) if (LUN.test(u) && LSTR.test(x.q[p][u]) && n++ < 3000) (o.q[p] || (o.q[p] = {}))[u] = x.q[p][u];
  return o;
}
function mergeBook(into, from) {
  const b = cleanBook(from); let ch = false;
  if (b.t && (!into.t || b.t < into.t)) { into.t = b.t; ch = true; }
  for (const p in b.q) for (const u in b.q[p]) {
    const y = b.q[p][u], q = into.q[p] || (into.q[p] = {}), x = q[u]; if (x === y) continue;
    if (!x) { q[u] = y; ch = true; continue; }
    const h = x[0] === '*' || y[0] === '*' ? '*' : x[0] === 'o' || y[0] === 'o' ? 'o' : '-'; let r = h;
    for (let i = 1; i < Math.max(x.length, y.length); i++) { const c = x[i] || '-', d = y[i] || '-'; r += RANK.indexOf(d) > RANK.indexOf(c) ? d : c; }
    if (r !== x) { q[u] = r; ch = true; }
  }
  for (const k of ['o', 's']) if (b[k] > into[k]) { into[k] = b[k]; ch = true; }
  if (pos(b.a.m) > pos(into.a.m)) { into.a = b.a; ch = true; }
  return ch;
}
function road(all, o, L) {
  const steps = Math.floor(all / L.cell), per = L.pieces * 2, len = per * L.cells, boxes = Math.floor(steps / L.cells), area = Math.floor(o / per);
  return { steps, boxes, wait: Math.max(0, boxes - o), per, len, area, here: Math.max(0, Math.min(len, steps - area * len)), pieces: Math.floor((o % per) / 2), left: L.cells - steps % L.cells };
}
const C = window.RW_PAGE, KEY = 'math-reward-v1', PK = 'math-people-v1', now = () => Date.now(), BORN = now();
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const lsPut = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PAGES = Object.keys(UNITS), QNS = {};
const qnOf = (pg, u) => { if (!QNS[pg]) { QNS[pg] = {}; (UNITS[pg] || '').split(' ').forEach(x => { const a = x.split(':'); if (a[1]) QNS[pg][a[0]] = +a[1]; }); } return QNS[pg][u] || 0; };

function people() { const j = lsGet(PK); return isO(j) && Array.isArray(j.pf) ? { cur: j.cur, pf: j.pf.filter(p => isO(p) && /^p[a-z0-9]{1,16}$/.test(p.id) && typeof p.name === 'string') } : { cur: '', pf: [] }; }
function me() {
  const P = people(), pf = P.pf.filter(p => !p.x && p.name), e = document.querySelector('#whoBtn .wn'), nm = e ? e.textContent : '';
  return (nm && pf.find(p => p.name === nm)) || pf.find(p => p.id === P.cur) || pf[0] || { id: 'p1', name: nm || '小朋友', c: 0 };
}

let mem = null;
function books() { const j = mem || lsGet(KEY), o = { v: 1, p: {} }; if (isO(j) && isO(j.p)) for (const id in j.p) if (/^p[a-z0-9]{1,16}$/.test(id)) o.p[id] = cleanBook(j.p[id]); return o; }
const book = id => books().p[id] || newBook(0);
function edit(id, fn) {
  const j = books(), R = j.p[id] || (j.p[id] = newBook(BORN)); if (!R.t) R.t = BORN;
  const r = fn(R); mem = lsPut(KEY, j) ? null : j; push(id); return r;
}
function answers(pg, id) {
  const j = lsGet('g' + pg + 'math-v2'); if (isO(j)) { const r = isO(j.recs) ? j.recs[id] : null; return isO(r) && isO(r.q) ? r.q : {}; }
  const v = id === 'p1' ? lsGet('g' + pg + 'math-v1') : null, q = {}; if (isO(v) && isO(v.ok)) for (const k in v.ok) if (v.ok[k] === true) q[k] = { ok: true, w: 0, d: 0, l: 1 }; return q;
}
function absorb(id, every, one) {
  const old = book(id), since = old.t || BORN, pgs = every ? PAGES : [C.k], add = [];
  pgs.forEach(pg => { if (!pg) return; const q = answers(pg, id); for (const k in q) { if (one && k !== one) continue; if (!right(q[k])) continue; const s = slot(pg, k); if (!s) continue; const was = at(old, s); if ('-pq'.includes(was)) add.push([s, letter(q[k], since, was)]); } });
  if (!add.length) return false;
  return edit(id, R => { R.t = R.t || since; let ch = false; const us = {}; add.forEach(([s, c]) => { if (mark(R, s, c)) { ch = true; us[s[0] + ' ' + s[1]] = 1; } }); for (const x in us) { const [p, u] = x.split(' '); whole(R, p, u, qnOf(p, u)); } return ch; });
}

const NI = HAT.length + WEAR.length + PET.length, GOODS = [];
for (let i = 0; i < 6; i++) GOODS.push(['h', i * 2], ['w', i], ['p', i], ['h', i * 2 + 1]);
const LIST = { h: HAT, w: WEAR, p: PET };
function inBox(i) {
  const per = RULES.pieces * 2, r = i % per;
  if (r % 2) return { k: 'piece', no: (r + 1) / 2, of: RULES.pieces, area: Math.floor(i / per), last: r === per - 1 };
  const n = Math.floor(i / per) * RULES.pieces + r / 2, g = GOODS[n % GOODS.length], lap = Math.floor(n / GOODS.length);
  return lap > 2 ? { k: 'star' } : { k: 'item', slot: g[0], id: g[1] + '.' + lap, n: LIST[g[0]][g[1]].n };
}
const bigOf = i => (i < SPECIAL.length ? { k: 'kind', id: SPECIAL[i], n: KIND[SPECIAL[i]].n } : i < SPECIAL.length + RING.length ? { k: 'ring', id: String(i - SPECIAL.length), n: RING[i - SPECIAL.length].n } : { k: 'star' });
function owned(o) {
  const w = { h: [], w: [], p: [], b: BASE.slice(), r: [], star: 0 }, per = RULES.pieces * 2;
  for (let i = 0; i < o; i++) { const x = inBox(i); if (x.k === 'item') w[x.slot].push(x.id); else if (x.k === 'star') w.star++; else if (x.last) { const g = bigOf(x.area); if (g.k === 'kind') w.b.push(g.id); else if (g.k === 'ring') w.r.push(g.id); else w.star += 3; } }
  return w;
}
function lookOf(R) { const a = R.a || {}, w = owned(R.o), o = {}; if (!KIND[a.b] || !w.b.includes(a.b)) return null; o.b = a.b; o.c = a.c || 0; ['h', 'w', 'p', 'r'].forEach(k => { if (a[k] && w[k].includes(a[k])) o[k] = a[k]; }); return o; }
function unitsDone(R, pg) { const q = R.q[pg] || {}; let n = 0; for (const u in q) if (q[u][0] !== '-' && qnOf(pg, u)) n++; return n; }
const unitsAll = pg => (UNITS[pg] ? UNITS[pg].split(' ').length : 0);
function view() {
  const p = me(), R = book(p.id), sc = score(R, RULES), rd = road(sc.all, R.o, RULES), pages = {};
  PAGES.forEach(k => { pages[k] = { done: unitsDone(R, k), all: unitsAll(k) }; });
  return { me: { id: p.id, name: p.name, c: p.c }, look: lookOf(R), points: sc.all, won: sc.won, road: rd, seen: R.s, opened: R.o, bag: owned(R.o), pages, rules: RULES };
}
const subs = []; const on = f => { subs.push(f); return () => subs.splice(subs.indexOf(f), 1); };
const tell = () => { const v = view(); subs.slice().forEach(f => { try { f(v); } catch (e) { setTimeout(() => { throw e; }); } }); };

function openBox() {
  const id = me().id, v = view(); if (!v.road.wait) return null; const i = v.opened, x = inBox(i), big = x.k === 'piece' && x.last ? bigOf(x.area) : null;
  edit(id, R => { R.o = Math.max(R.o, i + 1); }); tell(); return { i, box: x, big };
}
function setLook(patch) { edit(me().id, R => { const a = Object.assign({}, R.a, patch, { m: now() }); for (const k in a) if (a[k] === '' || a[k] == null) delete a[k]; R.a = cleanLook(a); }); tell(); }
const setSeen = n => { const id = me().id; if (n > book(id).s) edit(id, R => { R.s = n; }); };
function answered(qid) {
  const id = me().id, a = score(book(id), RULES).all; if (!absorb(id, false, qid)) return null;
  const b = view(), s = slot(C.k, qid), x = (book(id).q[s[0]] || {})[s[1]] || '';
  tell(); return b.points > a ? { got: b.points - a, unit: x[0] === '*' && b.points - a >= RULES.unit, how: x[s[2]], view: b } : null;
}
function peeked(qids) {
  const id = me().id, R = book(id), q = answers(C.k, id), l = qids.map(k => [k, slot(C.k, k)]).filter(x => x[1] && at(R, x[1]) === '-' && !right(q[x[0]])); if (l.length) edit(id, B => l.forEach(x => mark(B, x[1], (q[x[0]] || {}).w > 0 ? 'q' : 'p')));
}
function sweep() { const gone = people().pf.filter(p => p.x).map(p => p.id), j = books(); if (gone.some(p => j.p[p])) { gone.forEach(p => { delete j.p[p]; }); mem = lsPut(KEY, j) ? null : j; } }

const NET = { db: null, base: '', t: {}, busy: {} };
async function connect() {
  const c = window.claude; if (!c || typeof c.use !== 'function') return;
  try { const u = await c.use('user'), id = u ? await u.id() : null, db = id ? await c.use('db') : null; if (!db) return; NET.db = db; NET.base = 'data/users/' + id + '/'; sync(me().id); } catch (e) { }
}
function push(id) { if (!NET.db) return; clearTimeout(NET.t[id]); NET.t[id] = setTimeout(() => sync(id), 1200); }
async function sync(id) {
  if (!NET.db) return; if (NET.busy[id]) return push(id); NET.busy[id] = true;
  try {
    const ref = NET.db.doc(NET.base + 'reward-' + id), s = await ref.get(), was = s.exists ? s.data() : null;
    if (was) { const j = books(), R = j.p[id] || (j.p[id] = newBook(0)); if (mergeBook(R, was)) { mem = lsPut(KEY, j) ? null : j; tell(); } }
    const mine = book(id); if (!(s.metadata && s.metadata.fromCache) && mine.t && JSON.stringify(mine) !== JSON.stringify(was && cleanBook(was))) await ref.set(JSON.parse(JSON.stringify(mine)));
  } catch (e) { setTimeout(() => push(id), 30000); }
  NET.busy[id] = false;
}

const shop = {
  on: () => !!(window.RW_SHOP || (window.MATH_LOGIN_API && MATH_LOGIN_API.call && MATH_LOGIN_API.state().me)),
  call: (op, b) => (window.RW_SHOP ? RW_SHOP(op, b || {}) : MATH_LOGIN_API.call(op, b || {})),
  fresh: async () => { if (window.MATH_LOGIN_API && MATH_LOGIN_API.sweep) { try { await MATH_LOGIN_API.sweep(); } catch (e) { } } },
  id: () => { let s = 'k' + now().toString(36); for (let i = 0; i < 12; i++) s += Math.floor(Math.random() * 36).toString(36); return s; },
};
function boot() { sweep(); const id = me().id; absorb(id, !C.k); connect(); }
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const host = document.createElement('div'); host.id = 'rw'; document.body.append(host);
const root = host.attachShadow({ mode: 'open' });
root.innerHTML = '<style></style><div class="ov" hidden><div class="sh" role="dialog" aria-modal="true" aria-labelledby="rwt" tabindex="-1"></div></div><div class="ts" role="status" aria-live="polite" hidden></div>';
root.firstChild.textContent = CSS;
const ov = $('.ov', root), sh = $('.sh', root), ts = $('.ts', root);
let from = null, onShut = null, draw = null, shutOnce = [];
const acts = {};
const lightCss = document.createElement('style'); lightCss.textContent = LIGHT; document.head.append(lightCss);

function sheet(cls, paint, shut) {
  if (ov.hidden) { from = document.activeElement; if (W3) W3.pause(); } else if (onShut) { const f = onShut; onShut = null; f(); }
  draw = paint; onShut = shut || null; sh.className = 'sh ' + cls; ov.hidden = false; document.documentElement.classList.add('rwlock'); paint(); sh.scrollTop = 0;
  try { sh.focus({ preventScroll: true }); } catch (e) { }
}
function close() {
  if (ov.hidden) return; ov.hidden = true; draw = null; sh.innerHTML = ''; document.documentElement.classList.remove('rwlock'); const f = onShut; onShut = null; if (f) f(); shutOnce.splice(0).forEach(g => g()); if (W3 && T.mode === '3d') W3.resume();
  if (from && document.contains(from)) { try { from.focus({ preventScroll: true }); } catch (e) { } }
}
const top = (t, l) => '<header>' + (l || '') + '<h2 id="rwt">' + t + '</h2><button type="button" class="x" data-a="close">關閉</button></header>';
const num = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const letterAv = p => '<span class="lt c' + (p.c % 6 | 0) + '">' + esc(Array.from(p.name)[0] || '？') + '</span>';
const faceOf = v => { const p = phOf(v.me.id); return v.look || p ? face(v.look || { b: 'bear' }, { pic: p }) : letterAv(v.me); };
const boxPic = (k, s) => '<svg viewBox="-19 -34 38 37" width="' + s + '" height="' + s + '" aria-hidden="true">' + out(chest(k), 2) + '</svg>';
function strip(v) {
  const n = RULES.cells, f = v.road.steps % n; let s = ''; for (let i = 0; i < n; i++) s += '<i' + (i < f ? ' class="y"' : '') + '></i>';
  return '<span class="strip" role="img" aria-label="再走 ' + v.road.left + ' 格有寶箱">' + s + boxPic(v.road.wait ? 'ready' : 'shut', 30) + '</span>';
}

function dressOne(e, id) {
  const p = phOf(id), a = lookOf(book(id)) || (p ? { b: 'bear' } : null), k = a ? JSON.stringify(a) + (p ? PH.f : '') : ''; if (e.dataset.rw === k) return; e.dataset.rw = k;
  if (a) { if (!e.dataset.t) e.dataset.t = e.textContent || ' '; e.classList.add('rwf'); e.innerHTML = face(a, { pic: p }); } else if (e.classList.contains('rwf')) { e.classList.remove('rwf'); e.textContent = e.dataset.t.trim(); }
}
function dress() {
  const p = me().id;
  $$('#whoBtn .av, .whobar .av').forEach(e => dressOne(e, p));
  $$('.whorow, .whoedit, .rectabs button, #chips .chip').forEach(r => { const e = $('.av', r); if (e && r.dataset.pid) dressOne(e, r.dataset.pid); });
  const f = $('.whof'); if (f && !$('#rwPick')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.id = 'rwPick'; b.textContent = '換頭像'; b.onclick = () => { const c = $('#whoPanel [data-act="close"]'); if (c) c.click(); closet(); }; f.prepend(b); }
}
function pageBar() {
  const w = $('#home .whobar'); if (!w || !C.k) return; let b = $('#rwBar');
  if (!b) { b = document.createElement('div'); b.id = 'rwBar'; w.after(b); b.attachShadow({ mode: 'open' }).innerHTML = '<style></style><div></div>'; b.shadowRoot.firstChild.textContent = CSS; b.shadowRoot.addEventListener('click', act); }
  const v = view(), up = window.MATH_SITE && MATH_SITE.home;
  b.shadowRoot.lastChild.innerHTML = '<div class="bar"><b class="pt">' + num(v.points) + '<small> 分</small></b>' + strip(v) + (v.road.wait ? '<button type="button" class="b pri" data-a="box">打開寶箱</button>' : v.look ? (up ? '<a class="b" href="' + esc(up) + '" data-a="go">' + (T3V && !listView() ? '回小鎮' : '回首頁') + '</a>' : '') : '<button type="button" class="b pri" data-a="closet">選頭像</button>') + '</div>';
  backLinks();
}
function backLinks() {
  const up = window.MATH_SITE && MATH_SITE.home, b = up && T3V && !listView() ? backTo() : null; if (!b) return;
  const set = a => { a.textContent = '← ' + b.hall.n; a.href = up + b.hash; a.onclick = e => { if (window.RW_GO) { e.preventDefault(); RW_GO(a.getAttribute('href')); } }; };
  const s = $('.sitehome'); if (s) set(s); const v = $$('.view').find(x => !x.hidden && x.id !== 'home'), k = v && $('.back:not(.rwh)', v); if (!k) return;
  let a = $('.rwh', v); if (!a) { a = document.createElement('a'); a.className = 'back rwh'; k.after(a); } set(a);
}

let tt = 0;
function toast(html, ms) { clearTimeout(tt); ts.innerHTML = html; ts.hidden = false; ts.classList.remove('in'); void ts.offsetWidth; ts.classList.add('in'); tt = setTimeout(() => { ts.hidden = true; }, ms || 4200); }
let toNote = null;
acts.note = () => { const b = toNote; toNote = null; ts.hidden = true; if (b && b.dataset.on !== 'true') b.click(); };
const noteBtn = q => { const b = q && $('.nbq', q); return b && b.dataset.on !== 'true' ? b : null; };
function cheer(r, q) {
  const v = r.view; toNote = r.how === 'e' ? noteBtn(q) : null;
  if (toNote) return toast('<span class="fc">' + faceOf(v) + '</span><div><b>+' + r.got + ' 分' + (r.unit ? '<em>單元全對！</em>' : '') + '</b><span class="say">要放進筆記本嗎？</span></div><button type="button" class="b pri" data-a="note">放進去</button>', 9000);
  toast('<span class="fc">' + faceOf(v) + '</span><div><b>+' + r.got + ' 分' + (r.unit ? '<em>單元全對！</em>' : '') + '</b>' + strip(v) + '</div>' + (v.road.wait ? '<button type="button" class="b pri" data-a="box">打開寶箱</button>' : ''), v.road.wait ? 9000 : 4200);
}

let tab = 'b';
const TABS = [['b', '動物'], ['h', '帽子'], ['w', '衣服'], ['p', '寵物'], ['c', '底色']];
function closet(first) {
  tab = 'b'; phMsg = ''; sheet('closet', () => {
    const v = view(), a = v.look || { b: '', c: 0 }, bag = v.bag;
    const cell = (k, id, pic, n, on, lock) => '<button type="button" class="it' + (lock ? ' lk' : '') + '" data-a="wear" data-k="' + k + '" data-v="' + id + '" aria-pressed="' + !!on + '"' + (lock ? ' disabled' : '') + ' aria-label="' + n + (lock ? '，還沒拿到' : '') + '">' + pic + '<span>' + (lock ? '？' : n) + '</span></button>';
    let g = '';
    if (tab === 'b') g = BASE.concat(first ? [] : SPECIAL).map(b => cell('b', b, face({ b, c: a.c }), KIND[b].n, a.b === b, !bag.b.includes(b))).join('');
    else if (tab === 'c') g = BG.map((c, i) => cell('c', i, '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="' + c + '"/></svg>', '底色 ' + (i + 1), (a.c | 0) === i)).join('') + (bag.r.length ? cell('r', '', '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="#9aa8a2" stroke-width="5" stroke-dasharray="9 9"/></svg>', '不加框', !a.r) : '') + bag.r.map(r => cell('r', r, face(Object.assign({}, a, { r })), RING[+r].n, a.r === r)).join('');
    else {
      const L = LIST[tab], pic = tab === 'h' ? hatSvg : tab === 'w' ? wearSvg : petSvg, have = bag[tab], seen = {}; have.forEach(id => { seen[id.split('.')[0]] = 1; });
      g = '<button type="button" class="it" data-a="wear" data-k="' + tab + '" data-v="" aria-pressed="' + !a[tab] + '"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M26 26L74 74M74 26L26 74" stroke="#9aa8a2" stroke-width="9" stroke-linecap="round"/></svg><span>不戴</span></button>'.replace('不戴', tab === 'h' ? '不戴' : tab === 'w' ? '不穿' : '不帶')
        + have.map(id => cell(tab, id, pic(id), L[+id.split('.')[0]].n, a[tab] === id)).join('') + L.map((x, i) => (seen[i] ? '' : cell(tab, i + '.0', pic(i + '.0'), x.n, false, true))).join('');
    }
    sh.innerHTML = top(first ? '選一個你' : '我的頭像') + '<div class="me" style="background:' + BG[a.c | 0] + '">' + (a.b ? figure(a) : '<p>' + (first ? '哪一隻是你？' : '選一隻') + '</p>') + '</div>'
      + (first ? '' : phRow() + '<div class="tabs" role="group" aria-label="要換什麼">' + TABS.map(t => '<button type="button" data-a="tab" data-v="' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + '</button>').join('') + '</div>')
      + '<div class="grid">' + g + '</div>' + (first ? '<button type="button" class="b pri big" data-a="start"' + (a.b ? '' : ' disabled') + '>就是牠</button>' : tab !== 'b' && tab !== 'c' ? '<p class="nt">「？」在寶箱裡。</p>' : tab === 'b' ? '<p class="nt">「？」是每一區的大寶藏。</p>' : '');
  });
}
function how() {
  sheet('how', () => { const v = view(); sh.innerHTML = top('怎麼玩') + '<ol><li><span class="q">✓</span><b>答對一題 ' + RULES.points.a + ' 分</b></li><li><span class="p"><i></i><i></i><i></i></span><b>' + RULES.cell + ' 分走 1 格</b></li><li>' + boxPic('ready', 64) + '<b>' + RULES.cells + ' 格一個寶箱</b></li><li><span class="q lo">1</span><b>先看解答、錯兩次才對，只有 ' + RULES.points.d + ' 分</b></li></ol>' + (v.points && !v.won ? '<p class="nt">以前答對的也算，一題 ' + RULES.points.o + ' 分，路已經長了一段。</p>' : '') + '<button type="button" class="b pri big" data-a="close">出發</button>'; });
}

const itemPic = x => (x.slot === 'h' ? hatSvg(x.id) : x.slot === 'w' ? wearSvg(x.id) : petSvg(x.id));
const starPic = '<svg viewBox="-14 -24 28 28" aria-hidden="true">' + out(SP.starl, 1.8) + '</svg>';
const areaOf = i => AREAS[i % AREAS.length];
function openFlow() {
  const r = openBox(); if (!r) return; ts.hidden = true;
  const x = r.box, v = view(), a = v.look || { b: 'bear', c: 0 }, area = areaOf(Math.floor(r.i / v.road.per)), next = areaOf(Math.floor(r.i / v.road.per) + 1);
  let step = 0; const more = () => (view().road.wait ? '<button type="button" class="b" data-a="box">再開一個（還有 ' + view().road.wait + ' 個）</button>' : '');
  const show = () => {
    let h = '';
    if (step === 0) h = top('找到寶箱！') + '<button type="button" class="chest" data-a="lift" aria-label="打開寶箱">' + boxPic('ready', 190) + '</button><p class="say">按一下打開</p>';
    else if (step === 1 && x.k === 'item') h = top('拿到' + x.n + '！') + '<div class="me got" style="background:' + BG[a.c | 0] + '">' + figure(Object.assign({}, a, { [x.slot]: x.id })) + '</div><div class="row"><button type="button" class="b pri" data-a="put">' + { h: '戴上', w: '穿上', p: '帶著走' }[x.slot] + '</button><button type="button" class="b" data-a="close">先收著</button></div>' + more();
    else if (step === 1 && x.k === 'piece') h = top('藏寶圖 ' + x.no + ' / ' + x.of) + '<div class="map">' + mapPic(x.of, x.no, next.g, next.ic) + '</div>' + (x.last ? '<p class="say">集滿了！</p><button type="button" class="b pri big" data-a="big">打開大寶藏</button>' : '<p class="say">再 ' + (x.of - x.no) + ' 片，打開大寶藏</p><button type="button" class="b pri big" data-a="close">收好</button>' + more());
    else if (step === 1) h = top('拿到一顆星星！') + '<div class="map st">' + starPic + '</div><button type="button" class="b pri big" data-a="close">收好</button>' + more();
    else { const g = r.big; h = top('大寶藏！') + (g.k === 'kind' ? '<div class="me got" style="background:' + BG[a.c | 0] + '">' + figure({ b: g.id, c: a.c }) + '</div><p class="say">新朋友：' + g.n + '</p><div class="row"><button type="button" class="b pri" data-a="putbig">變成牠</button><button type="button" class="b" data-a="close">先不要</button></div>' : g.k === 'ring' ? '<div class="map st">' + face(Object.assign({}, a, { r: g.id })) + '</div><p class="say">新的外框：' + g.n + '</p><div class="row"><button type="button" class="b pri" data-a="putbig">換上</button><button type="button" class="b" data-a="close">先不要</button></div>' : '<div class="map st">' + starPic + '</div><p class="say">三顆星星！</p><button type="button" class="b pri big" data-a="close">收好</button>') + '<p class="nt">小鎮長出新的路：' + next.n + '</p>'; }
    sh.innerHTML = h; sh.classList.toggle('pop', step > 0);
  };
  sheet('box', show, () => { flow = {}; });
  flow = { lift: () => { step = 1; show(); }, big: () => { step = 2; show(); }, put: () => { setLook({ [x.slot]: x.id, b: a.b, c: a.c }); close(); }, putbig: () => { setLook(r.big.k === 'kind' ? { b: r.big.id, c: a.c } : { r: r.big.id, b: a.b, c: a.c }); close(); } };
}
let flow = {};

let SHOP = null, shopMsg = '', shopBusy = false;
const gift = (i, s) => { const c = [['#ef7a5a', '#ffe39a'], ['#6fae5e', '#fff4e4'], ['#5f8fe0', '#ffd23f'], ['#b58be0', '#fff'], ['#ffb03a', '#e2574c']][i % 5]; return '<svg viewBox="-2 -4 48 48" width="' + s + '" height="' + s + '" aria-hidden="true">' + out(re(5, 18, 34, 24, c[0], 3) + re(2, 11, 40, 10, c[0], 3) + re(18, 11, 8, 31, c[1], 0) + pa('M22 11Q8 10 8 3Q14 -3 22 9Q30 -3 36 3Q36 10 22 11Z', c[1]), 2) + '</svg>'; };
async function loadShop(fresh) { if (fresh) await shop.fresh(); const r = await shop.call('pz.list'); SHOP = r && !r.err ? r : SHOP || { err: 1 }; if (draw) draw(); }
function prizes() {
  shopMsg = ''; SHOP = null;
  sheet('shop', () => {
    const v = view(); let h = top('獎品屋');
    if (!shop.on()) h += '<div class="have"><span>一共</span><b>' + num(v.points) + '</b><span>分</span></div><p class="say">登入以後，才能跟爸媽換獎品。</p><p class="nt">積分會一直留著。</p>';
    else if (!SHOP) h += '<p class="say">正在打開…</p>';
    else if (SHOP.err) h += '<p class="say">現在連不上，等一下再來。</p>';
    else {
      const wait = SHOP.asks.filter(x => x.s === 'ask'), done = SHOP.asks.filter(x => x.s !== 'ask').slice(0, 4), left = SHOP.can - (SHOP.held || 0);
      h += '<div class="have"><span>可以花</span><b>' + num(left) + '</b><span>分</span></div><p class="msg" role="alert">' + esc(shopMsg) + '</p>';
      if (wait.length) h += '<h3>等爸媽同意</h3>' + wait.map(x => '<div class="pz w">' + gift(2, 44) + '<b>' + esc(x.n) + '<small>' + num(x.p) + ' 分</small></b><button type="button" class="b" data-a="unask" data-v="' + esc(x.i) + '">不換了</button></div>').join('');
      h += '<h3>獎品</h3>' + (SHOP.items.length ? SHOP.items.map((p, i) => { const lack = p.p - left; return '<div class="pz">' + gift(i, 44) + '<b>' + esc(p.n) + '<small>' + num(p.p) + ' 分</small>' + (lack > 0 ? '<span class="pb"><i style="width:' + Math.max(3, Math.round(left / p.p * 100)) + '%"></i></span>' : '') + '</b>' + (lack > 0 ? '<em>還差 ' + num(lack) + ' 分</em>' : '<button type="button" class="b pri" data-a="ask" data-v="' + esc(p.i) + '">我要換</button>') + '</div>'; }).join('') : '<p class="say">爸媽還沒放獎品。</p>');
      if (done.length) h += '<h3>換過的</h3>' + done.map(x => '<div class="pz d">' + gift(1, 34) + '<b>' + esc(x.n) + '</b><em>' + ({ ok: '爸媽同意了', no: '這次先不換', back: '退回了', quit: '你取消了' }[x.s] || '') + '</em></div>').join('');
      h += '<p class="nt">換獎品不會讓你的路變短。</p>';
    }
    sh.innerHTML = h;
  });
  if (shop.on()) loadShop(true);
}
const SHERR = { low: '積分不夠了。', gone: '這個獎品不見了，看看別的。', many: '等爸媽回了再換下一個。', done: '爸媽已經回了。', net: '現在連不上，等一下再試。' };
async function ask(op, b, ok) { if (shopBusy) return; shopBusy = true; const r = await shop.call(op, b); shopMsg = r && r.err ? SHERR[r.err] || '沒有成功，再試一次。' : ok; await loadShop(); shopBusy = false; }
function shopNews(j) { if (sh.classList.contains('shop') && !ov.hidden) loadShop(); if (j && j.s === 'ok') toast('<span class="fc">' + gift(0, 52) + '</span><div><b>爸媽同意了！</b>' + esc(j.n || '') + '</div>', 6000); }
if (window.MATH_LOGIN_API && MATH_LOGIN_API.on) MATH_LOGIN_API.on('pz', shopNews);

function act(e) {
  if (e.target === ov) return close(); const t = e.target.closest('[data-a]'); if (!t || t.disabled) return; const a = t.dataset.a, v = t.dataset.v;
  if (a === 'close') close(); else if (a === 'box') openFlow(); else if (a === 'closet') closet(!view().look);
  else if (a === 'tab') { tab = v; draw(); $('[data-a="tab"][data-v="' + v + '"]', sh).focus(); }
  else if (a === 'wear') { const k = t.dataset.k, cur = view().look || {}; if (!cur.b && k !== 'b') return; setLook({ [k]: k === 'c' ? +v : v }); const n = $('[data-a="wear"][data-k="' + k + '"][data-v="' + v + '"]', sh); if (n) n.focus({ preventScroll: true }); }
  else if (a === 'start') how(); else if (flow[a]) flow[a](); else if (acts[a]) acts[a](v, t, e);
  else if (a === 'ask') { if (SHOP.items.some(x => x.i === v)) { if (t.dataset.arm) ask('pz.ask', { i: v, k: t.dataset.arm }, '送出去了，等爸媽同意。'); else { t.dataset.arm = shop.id(); t.textContent = '確定要換？'; } } }
  else if (a === 'unask') ask('pz.quit', { i: v }, '取消了。');
  else if (a === 'go' && window.RW_GO) { e.preventDefault(); RW_GO(t.getAttribute('href')); }
}
root.addEventListener('click', act);
root.addEventListener('keydown', e => {
  if (ov.hidden) return; if (e.key === 'Escape') { e.stopPropagation(); return close(); } if (e.key !== 'Tab') return;
  const f = $$('button:not([disabled]), a[href], input', sh); if (!f.length) return; const c = root.activeElement, i = f.indexOf(c);
  if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
});

function after(q) { if (!q || !q.dataset.q) return; const r = answered(q.dataset.q); if (r) cheer(r, q); }
const mo = new MutationObserver(() => { dress(); }), see = () => ['#whoBtn', '.whobar', '#whoPanel', '.rectabs', '#chips'].forEach(s => { const e = $(s); if (e && !e.dataset.rwo) { e.dataset.rwo = 1; mo.observe(e, { childList: true, subtree: true }); } });
see();
if (C.k) {
  let bt = 0; const box = $('#home') && $('#home').parentElement; if (box) new MutationObserver(l => { if (l.some(m => m.target.classList.contains('view'))) { clearTimeout(bt); bt = setTimeout(backLinks, 0); } }).observe(box, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('hashchange', () => setTimeout(backLinks, 0));
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('.chk'); if (t) after(t.closest('.q')); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('.b input')) after(e.target.closest('.q')); });
  let pk = [], pt = 0;
  document.addEventListener('toggle', e => { const d = e.target; if (!d.matches || !d.matches('details.sol') || !d.open) return; const q = d.closest('.q'); if (!q || !q.dataset.q) return; pk.push(q.dataset.q); clearTimeout(pt); pt = setTimeout(() => { peeked(pk); pk = []; }, 60); }, true);
  let last = me().id; const w = $('#whoBtn'); if (w) new MutationObserver(() => { const n = me().id; if (n !== last) { last = n; absorb(n, false); tell(); sync(n); } }).observe(w, { childList: true, subtree: true });
}
const all = () => { dress(); pageBar(); if (draw) draw(); };
on(all);
window.addEventListener('storage', e => { if (!e.key || e.key === KEY || e.key === PK) tell(); });
window.addEventListener('pageshow', e => { if (e.persisted) { boot(); tell(); } });
const PIC = { big: 45000, sm: 9000, bigPx: 320, smPx: 112, work: 1400, file: 6e7 }, PHK = 'math-photo-v1', JPG = 'data:image/jpeg;base64,', phOk = d => typeof d === 'string' && d.length < 7e4 && /^[A-Za-z0-9+/]+={0,2}$/.test(d);
const PH = { id: '', f: '', d: '', can: false, lock: false };
const phMe = () => { const A = window.MATH_LOGIN_API, m = A && A.state().me; return m ? m.id : window.RW_SHOP ? me().id : ''; };
const phSave = () => { try { if (PH.id && !window.RW_SHOP) lsPut(PHK, { v: 1, a: PH.id, f: PH.f, d: PH.d, can: PH.can, lock: PH.lock }); } catch (e) { } };
const phOf = id => (PH.d && PH.f && PH.can && PH.id === id && phMe() === id ? JPG + PH.d : '');
function phSet(o) { const was = PH.f + PH.can + PH.lock + PH.d.length; Object.assign(PH, o); if (!PH.f) PH.d = ''; phSave(); if (was !== PH.f + PH.can + PH.lock + PH.d.length) tell(); }
async function phAsk() {
  const id = phMe(); if (!id) return; const r = await shop.call('av.me', { f: PH.d ? PH.f : '' }); if (!r || r.err || phMe() !== id) return;
  phSet({ can: !!r.can, lock: !!r.lock, f: r.f || '', d: phOk(r.d) ? r.d : r.f && r.f === PH.f ? PH.d : '' });
}
function phBoot() {
  const id = phMe(), j = lsGet(PHK), A = window.MATH_LOGIN_API; if (!id || (j && j.a !== id)) { try { localStorage.removeItem(PHK); } catch (e) { } } if (!id) return;
  PH.id = id; const have = isO(j) && j.a === id && !window.RW_SHOP; if (have) Object.assign(PH, { f: typeof j.f === 'string' ? j.f : '', d: phOk(j.d) ? j.d : '', can: j.can === true, lock: j.lock === true });
  if (A && A.on) A.on('av', m => { if ((m.f || '') === PH.f && (PH.d || !PH.f)) phSet({ can: !!m.can, lock: !!m.lock }); else if (!m.f) phSet({ can: !!m.can, lock: !!m.lock, f: '', d: '' }); else phAsk(); });
  if (!have || !C.k || (A && A.state().line === 'on')) phAsk();
}

const PICS = {}, picSubs = []; let picWant = [], picT = 0;
function picOf(f) {
  if (typeof f !== 'string' || !/^[0-9a-f]{20}$/.test(f)) return ''; if (PICS[f] == null) { PICS[f] = ''; picWant.push(f); clearTimeout(picT); picT = setTimeout(picLoad, 60); } return PICS[f];
}
async function picLoad() {
  const l = picWant.splice(0, 30); if (!l.length) return; const r = await shop.call('av.of', { f: l });
  if (!r || r.err) { setTimeout(() => { l.forEach(f => { delete PICS[f]; }); picSubs.forEach(g => g()); }, 15000); return; }
  for (const f in isO(r.p) ? r.p : {}) if (l.includes(f) && phOk(r.p[f])) PICS[f] = JPG + r.p[f]; picSubs.forEach(g => g()); if (picWant.length) picLoad();
}

const phTouch = () => navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
function phRow() {
  if (!phMe()) return ''; if (!PH.can) return '<p class="nt">' + (PH.lock ? '大人先把照片關掉了。' : '想放自己的照片？請爸媽打開。') + '</p>';
  const p = phOf(phMe()), cam = phTouch() ? '<button type="button" class="b" data-a="phcam">拍照</button>' : '';
  return '<div class="ph">' + (p ? '<img src="' + p + '" alt="你放的照片">' : '') + '<button type="button" class="b" data-a="phpick">' + (p ? '換一張' : '放自己的圖片') + '</button>' + cam + (p ? '<button type="button" class="b" data-a="phoff">拿掉</button>' : '') + '</div>' + (p ? '<p class="nt">走路時還是動物。</p>' : '') + '<p class="msg" role="alert">' + esc(phMsg) + '</p>';
}
let phMsg = '', CR = null;
function phPick(cam) {
  const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; if (cam) f.setAttribute('capture', 'user'); f.hidden = true; f.className = 'rw-file'; $$('.rw-file').forEach(x => x.remove()); document.body.append(f);
  f.onchange = () => { const x = f.files && f.files[0]; f.remove(); if (x) phOpen(x); }; f.click();
}
const phBad = t => { closet(); phMsg = t; if (draw) draw(); };
function phOpen(file) {
  if (/svg/.test(file.type) || (file.type && !/^image\//.test(file.type))) return phBad('這不是照片，換一張。'); if (file.size > PIC.file) return phBad('這張太大了，換一張。');
  const u = URL.createObjectURL(file), i = new Image(), end = t => { URL.revokeObjectURL(u); if (t) phBad(t); };
  i.onerror = () => end('這張打不開，換一張。'); i.onload = () => {
    const w = i.naturalWidth, h = i.naturalHeight; if (!w || !h) return end('這張打不開，換一張。'); if (Math.min(w, h) < 40) return end('這張太小了，換一張。');
    try { const k = Math.min(1, PIC.work / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); end(); phCrop(c); } catch (e) { end('這張打不開，換一張。'); }
  }; i.src = u;
}

const phMin = () => Math.min(CR.pic.width, CR.pic.height);
function phFit() { const r = phMin() / CR.k / 2; CR.k = Math.max(1, Math.min(CR.max, CR.k)); CR.x = Math.max(r, Math.min(CR.pic.width - r, CR.x)); CR.y = Math.max(r, Math.min(CR.pic.height - r, CR.y)); }
function phZoom(k, px, py) {
  const a = phMin() / CR.k / 2; CR.k = Math.max(1, Math.min(CR.max, k)); const b = phMin() / CR.k / 2; CR.x += (px || 0) * (a - b); CR.y += (py || 0) * (a - b); phFit(); phDraw();
}
function phPaint(g, size, r) {
  const s = 2 * r * CR.k / phMin(); g.imageSmoothingQuality = 'high'; g.drawImage(CR.pic, size / 2 - CR.x * s, size / 2 - CR.y * s, CR.pic.width * s, CR.pic.height * s);
}
function phDraw() {
  const c = $('.cs canvas', sh); if (!c || !CR) return; const n = c.width, r = n * .46, g = c.getContext('2d'); g.fillStyle = CR.bg; g.fillRect(0, 0, n, n); phPaint(g, n, r);
  g.fillStyle = 'rgba(12, 22, 18, .62)'; g.beginPath(); g.rect(0, 0, n, n); g.arc(n / 2, n / 2, r, 0, Math.PI * 2, true); g.fill(); g.strokeStyle = '#ffc845'; g.lineWidth = n * .012; g.beginPath(); g.arc(n / 2, n / 2, r, 0, Math.PI * 2); g.stroke();
  const z = $('.zm input', sh); if (z && root.activeElement !== z) z.value = Math.round(Math.log(CR.k) / Math.log(CR.max) * 100);
}
function phShot(px, cap) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = px; g.fillStyle = CR.bg; g.fillRect(0, 0, px, px); g.save(); g.beginPath(); g.arc(px / 2, px / 2, px / 2, 0, Math.PI * 2); g.clip(); phPaint(g, px, px / 2); g.restore();
  for (let q = .86; q > .2; q -= .1) { const s = c.toDataURL('image/jpeg', q); if (!s.startsWith(JPG)) return ''; const d = s.slice(JPG.length); if (d.length * .75 <= cap) return d; } return '';
}
function phCrop(pic) {
  const v = view(); CR = { pic, k: 1, x: pic.width / 2, y: pic.height / 2, max: Math.max(2, Math.min(6, Math.min(pic.width, pic.height) / 60)), bg: BG[v.look ? v.look.c | 0 : 0], busy: false }; phFit();
  sheet('crop', () => {
    if ($('.cs', sh)) return;
    sh.innerHTML = top('移動照片') + '<div class="cs" tabindex="0" role="group" aria-label="照片。用手指或滑鼠拖，也可以按方向鍵移動"><canvas width="640" height="640"></canvas></div><div class="zm"><button type="button" class="b" data-a="phout" aria-label="縮小">−</button><input type="range" min="0" max="100" value="0" aria-label="放大"><button type="button" class="b" data-a="phin" aria-label="放大">＋</button></div>'
      + '<p class="say">登入的人都看得到這張照片。</p><p class="msg" role="alert"></p><button type="button" class="b pri big" data-a="phuse">用這張</button><button type="button" class="b" data-a="phpick">重選一張</button>';
    phHands($('.cs', sh)); $('.zm input', sh).oninput = e => phZoom(Math.pow(CR.max, e.target.value / 100)); phDraw();
  }, () => { CR = null; });
}
function phHands(box) {
  const on1 = {}; let gap = 0; const spot1 = e => { const b = box.getBoundingClientRect(); return { x: ((e.clientX - b.left) / b.width - .5) / .46, y: ((e.clientY - b.top) / b.height - .5) / .46 }; }, two1 = () => { const l = Object.values(on1); return l.length < 2 ? null : { d: Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y), x: (l[0].x + l[1].x) / 2, y: (l[0].y + l[1].y) / 2 }; };
  const slide = (dx, dy) => { const r = phMin() / CR.k / 2; CR.x -= dx * r; CR.y -= dy * r; phFit(); phDraw(); };
  box.addEventListener('pointerdown', e => { if (!CR || e.button > 0) return; e.preventDefault(); box.focus({ preventScroll: true }); try { box.setPointerCapture(e.pointerId); } catch (x) { } on1[e.pointerId] = spot1(e); const t = two1(); gap = t ? t.d : 0; });
  box.addEventListener('pointermove', e => { const a = on1[e.pointerId]; if (!a || !CR) return; const was = two1(), b = spot1(e); on1[e.pointerId] = b; const t = two1(); if (!t) return slide(b.x - a.x, b.y - a.y); slide(t.x - was.x, t.y - was.y); if (gap > .05 && t.d > .05) { phZoom(CR.k * t.d / gap, t.x, t.y); } gap = t.d; });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(k => box.addEventListener(k, e => { delete on1[e.pointerId]; const t = two1(); gap = t ? t.d : 0; }));
  box.addEventListener('wheel', e => { if (!CR) return; e.preventDefault(); const p = spot1(e); phZoom(CR.k * Math.pow(1.0016, -e.deltaY), p.x, p.y); }, { passive: false });
  box.addEventListener('keydown', e => { const m = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (!m || !CR) return; e.preventDefault(); slide(m[0], m[1]); });
}
const PHERR = { net: '現在連不上，等一下再試。', avday: '今天換很多次了，明天再換。', avoff: '大人先把照片關掉了。', avpic: '這張不能用，換一張。' };
async function phUse(btn) {
  if (!CR || CR.busy) return; const c = CR, say = t => { const m = $('.crop .msg', root); if (m) m.textContent = t; }; c.busy = true; btn.disabled = true; btn.textContent = '正在存…'; say('');
  const big = phShot(PIC.bigPx, PIC.big), sm = phShot(PIC.smPx, PIC.sm), r = big && sm ? await shop.call('av.put', { big, sm }) : { err: 'avpic' }; c.busy = false;
  if (r && r.f) { phMsg = ''; phSet({ id: phMe(), f: r.f, d: big, can: true, lock: false }); if (CR === c) closet(); return; }
  btn.disabled = false; btn.textContent = '用這張'; say(PHERR[r && r.err] || '沒有成功，再試一次。');
}
Object.assign(acts, {
  phpick: () => phPick(false), phcam: () => phPick(true), phin: () => phZoom(CR.k * 1.25), phout: () => phZoom(CR.k / 1.25), phuse: (v, t) => phUse(t),
  phoff: async (v, t) => { if (!t.dataset.arm) { t.dataset.arm = 1; t.textContent = '確定拿掉？'; return; } t.disabled = true; const r = await shop.call('av.del'); phMsg = r && !r.err ? '' : PHERR.net; if (r && !r.err) phSet({ f: '', d: '' }); if (draw) draw(); },
});
const HALLS = [
  { id: 'chi', n: '國文館', c: '#7a4a86', kind: 'rooms', re: /^chi\d$/ }, { id: 'math', n: '數學館', c: '#2c6e58', kind: 'rooms', re: /^[3-6]$/ }, { id: 'eng', n: '英文館', c: '#1d6f86', kind: 'rooms', re: /^eng\d$/ },
  { id: 'sci', n: '科學館', c: '#5b55b5', kind: 'labs' },
  { id: 'imc', n: 'IMC 競賽館', c: '#2f6aa3', kind: 'rooms', re: /^imc\d$/ }, { id: 'wego', n: '入學考學院', c: '#a4492f', kind: 'rooms', re: /^wego$/ },
  { id: 'typing', n: '打字夜市', c: '#cf3327', kind: 'page', cl: 'typing' }, { id: 'board', n: '棋藝館', c: '#7a4a1e', kind: 'page', cl: 'boardgames' },
  { id: 'shop', n: '獎品屋', c: '#c4631a', kind: 'panel' }, { id: 'book', n: '筆記本屋', c: '#8a6420', kind: 'panel' }, { id: 'home', n: '我的家', c: '#4c7a3f', kind: 'panel' },
];
const LAB = 'lab', inHall = h => !!h && (h.kind === 'rooms' || h.kind === 'labs');
const FREE = { id: 'free', n: '自由實驗室', note: '外部網站 TeachSim Lab 的實驗台，會開新的分頁' }, LAB_WB = 'https://teachsimlab.com/zh-hant/workbench/';
const labRooms = id => (LABS.halls[id] || []).map(f => [f, LABS.note]).concat(id === 'sci' ? [[{ id: FREE.id, n: FREE.n, labs: LABS.free.map(l => [l[0], l[1] + (l[2] ? '（國中以上）' : '')]) }, FREE.note]] : [])
  .map(([f, note]) => ({ k: LAB, id: f.id, n: f.n, lab: true, ...(f.id === FREE.id && { ext: true }), note, done: 0, all: f.labs.length, right: 0, qn: 0, off: false, groups: [{ n: '', units: f.labs.map(l => ({ id: l[0], no: '', n: l[1], right: 0, qn: 0, done: false, lab: true, ...(f.id === FREE.id && { ext: true }) })) }] }));
const hallOf = pg => HALLS.find(h => h.re && h.re.test(pg)) || null, hallBy = id => HALLS.find(h => h.id === id) || null;
function pages() {
  return $$('main a.g').map(a => { const g = a.dataset.g || '', h = HALLS.find(x => (x.re && x.re.test(g)) || (x.cl && a.classList.contains(x.cl))); const t = $('h2, h3', a); return { g, href: a.getAttribute('href'), title: t ? t.textContent : '', off: a.dataset.off === '1', hall: h ? h.id : '' }; });
}
function sums(v) { const o = {}; HALLS.forEach(h => { if (!h.re) return; o[h.id] = { done: 0, all: 0 }; for (const k in v.pages) if (h.re.test(k)) { o[h.id].done += v.pages[k].done; o[h.id].all += v.pages[k].all; } }); return o; }
const lit = d => (d ? d - 8 * Math.floor((d - 1) / 8) : 0), flagsUp = d => (d ? Math.floor((d - 1) / 8) : 0);

const hashOf = (h, r, u) => '#go-' + h + (r ? '-' + r + (u ? '-' + u : '') : '');
function fromHash(s) { const m = /^#go-([a-z]{2,8})(?:-([a-z0-9]{1,8})(?:-([a-z0-9-]{2,30}))?)?$/.exec(s == null ? location.hash : s), h = m && hallBy(m[1]); return inHall(h) ? { hall: h.id, room: m[2] || '', unit: m[3] || '' } : null; }
function backTo() {
  const h = hallOf(C.k); if (!h) return null; const u = location.hash.slice(1), un = qnOf(C.k, u) ? u : ''; let r = C.k;
  if (h.id === 'wego') { const m = /^x-([a-z]{2})$/.exec(u); r = m ? m[1] : /^s\d-/.test(un) || u === 'wego' ? 'wg' : un.slice(0, 2); }
  return { hall: h, hash: hashOf(h.id, r, un) };
}

let catP = null, W3 = null;
const cat = () => catP || (catP = fetch(C.up + 'rooms.json?v=' + ROOMSV).then(r => r.json()).catch(e => { catP = null; throw e; }));
async function hall(id) {
  const h = hallBy(id); if (h && h.kind === 'labs') return { id, n: h.n, c: h.c, note: LABS.note, rooms: labRooms(id) };
  const all = await cat(), R = book(me().id), ps = pages(); if (!h || !all[id]) return null;
  return { id, n: h.n, c: h.c, rooms: all[id].map(([rid, k, n, city, first, gs]) => {
    const q = R.q[k] || {}, pg = ps.find(p => p.g === k), o = { k, id: rid, n, done: 0, all: 0, right: 0, qn: 0, off: !pg || pg.off };
    if (city) { o.city = city; o.top = !!first; }
    o.groups = gs.map(([gn, us]) => ({ n: gn, units: us.map(([u, no, name, qn]) => {
      const x = q[u] || '-', done = x[0] !== '-'; let r = 0; for (let i = 1; i <= qn && i < x.length; i++) if (x[i] !== '-' && x[i] !== 'p') r++;
      o.all++; o.done += done ? 1 : 0; o.right += r; o.qn += qn; return { id: u, no, n: name, right: r, qn, done };
    }) })); return o;
  }).concat(labRooms(id)) };
}

function state() {
  const v = view(), S = sums(v), ps = pages(), rd = v.road, base = rd.area * rd.len, areas = [];
  for (let i = Math.max(0, rd.area - 5); i <= rd.area; i++) {
    const A = areaOf(i), boxes = [];
    for (let c = 0; c < rd.per; c++) { const no = i * rd.per + c + 1, b = { no, at: no * RULES.cells, s: no <= v.opened ? 'open' : no <= rd.boxes ? 'ready' : 'shut' }; if (c === rd.per - 1) b.big = true; boxes.push(b); }
    areas.push({ i, kind: i % AREAS.length, lap: Math.floor(i / AREAS.length), n: A.n, cur: i === rd.area, from: i * rd.len, to: (i + 1) * rd.len, pieces: i < rd.area ? RULES.pieces : rd.pieces, of: RULES.pieces, boxes });
  }
  return { v: 1, me: { id: v.me.id, name: v.me.name }, look: v.look, points: v.points, won: v.won,
    halls: HALLS.map(h => { const s = S[h.id], o = { id: h.id, n: h.n, c: h.c, kind: h.kind, off: h.kind !== 'panel' && h.kind !== 'labs' && ps.filter(p => p.hall === h.id).every(p => p.off) }; if (s) Object.assign(o, { done: s.done, all: s.all, lit: lit(s.done), flags: Math.min(9, flagsUp(s.done)) }); return o; }),
    road: { cells: RULES.cells, per: rd.per, here: base + rd.here, seen: Math.max(base, Math.min(base + rd.here, v.seen)), wait: rd.wait, left: rd.left, areas, next: { kind: (rd.area + 1) % AREAS.length, n: areaOf(rd.area + 1).n } } };
}

let spot = null;
const wentTo = [], hist = (f, h) => { try { history[f](f === 'pushState' ? { rwh: 1 } : history.state, '', h || location.pathname + location.search); } catch (e) { } };
function at_(id, room) {
  const h = id ? hallBy(id) : null, was = spot; if (was ? h && was.hall === h.id && was.room === (room || '') : !h) return;
  spot = h ? { hall: h.id, room: room || '' } : null; wentTo.forEach(f => f(spot));
  if (h) return hist(was ? 'replaceState' : 'pushState', hashOf(h.id, room)); if (history.state && history.state.rwh) { try { history.back(); return; } catch (e) { } } hist('replaceState');
}
const nope = () => toast('<div><b>試玩頁沒有放這一間</b>正式網站有。</div>', 3000);
const leave = href => { if (window.RW_GO) RW_GO(href); else location.href = href; };
function openPage(k, unit) {
  if (k === LAB) { if (spot) hist('replaceState', hashOf(spot.hall, spot.room, unit)); return leave('lab/#' + unit); }
  const p = pages().find(x => x.g === k); if (!p) return; if (p.off) return nope(); const h = hallOf(k);
  if (h && spot) hist('replaceState', hashOf(h.id, spot.room || (k === 'wego' ? '' : k), unit));
  leave(p.href + (unit ? '#' + unit : k === 'wego' && spot && spot.room ? (spot.room === 'wg' ? '#wego' : '#x-' + spot.room) : ''));
}
function inside(h) {
  if (h.id === 'shop') return prizes(); if (h.id === 'home') return house(); if (h.id === 'book') { const b = $('#nbcard [data-nb="list"]'); return b ? b.click() : showList(true); }
  if (h.kind === 'page') { const p = pages().find(x => x.hall === h.id); if (p) return p.off ? nope() : leave(p.href); } showList(true);
}
function house() {
  sheet('hs', () => { const v = view(), outs = $$('.ml-out'), P = outs.length ? [] : people().pf.filter(p => !p.x && p.name), a = v.look, msg = $('#backupMsg');
    sh.innerHTML = top('我的家') + '<div class="me" style="background:' + BG[a ? a.c | 0 : 0] + '">' + (a ? figure(a) : '') + '</div><button type="button" class="b pri big" data-a="closet">換頭像</button>'
      + (P.length > 1 ? '<h3>誰要練習</h3><div class="ppl">' + P.map(p => { const l = lookOf(book(p.id)); return '<button type="button" data-a="who" data-v="' + p.id + '" aria-pressed="' + (p.id === v.me.id) + '"><i>' + (l ? face(l) : letterAv(p)) + '</i>' + esc(p.name) + '</button>'; }).join('') + '</div>' : '') + (outs.length ? '' : '<p class="nt">要新增使用者：進到任何一個年級，按右上角的名字。</p>')
      + '<h3>記錄</h3><div class="btns"><button type="button" class="b" data-a="bk">備份記錄</button><button type="button" class="b" data-a="rs">還原記錄</button>' + outs.map((b, i) => '<button type="button" class="b" data-a="bye" data-v="' + i + '">' + esc(b.textContent) + '</button>').join('') + '</div><p class="nt" role="status">' + esc(msg ? msg.textContent : '') + '</p>'
      + (can3() ? '<h3>這台裝置打開首頁時</h3><div class="ppl"><button type="button" data-a="town" aria-pressed="' + !no3() + '">3D 小鎮</button><button type="button" data-a="no3" aria-pressed="' + no3() + '">單元清單</button></div>' : ''); });
  const m = $('#backupMsg'); if (m && window.MutationObserver && !house.mo) { house.mo = new MutationObserver(() => { const p = $('.hs [role="status"]', root); if (p) p.textContent = m.textContent; }); house.mo.observe(m, { childList: true, characterData: true, subtree: true }); }
}
Object.assign(acts, {
  off: (v, t, e) => { e.preventDefault(); }, bk: () => $('#backupBtn').click(), rs: () => $('#restoreBtn').click(), bye: v => { close(); const b = $$('.ml-out')[+v]; if (b) b.click(); },
  who: v => { const c = $('#chips .chip[data-pid="' + v + '"]'); if (c) c.click(); absorb(me().id, true); tell(); },
});

function boxText(no) { const v = view(); if (no <= v.opened) { const x = inBox(no - 1); return { s: 'open', text: x.k === 'item' ? x.n : x.k === 'piece' ? '藏寶圖' : '星星' }; } return no <= v.road.boxes ? { s: 'ready', text: '' } : { s: 'shut', text: '再走 ' + (no * RULES.cells - v.road.steps) + ' 格' }; }
const tapBox = no => { const b = boxText(no); if (b.s !== 'ready') return Promise.resolve(b); openFlow(); return new Promise(r => shutOnce.push(() => r(b))); };
let T = null;
const mark1 = (box, k, y) => { try { if (y) window[box].setItem(k, '1'); else window[box].removeItem(k); } catch (e) { mark1[k] = y; } };
const marked = (box, k) => { try { return window[box].getItem(k) === '1'; } catch (e) { return !!mark1[k]; } };
const NO3 = 'rw-no3d', LISTK = 'rw-list', no3 = () => marked('localStorage', NO3), listView = () => marked('sessionStorage', LISTK) || no3();
const gl = () => { if (gl.y == null) { try { const c = document.createElement('canvas'); gl.y = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { gl.y = false; } } return gl.y; };
const can3 = () => !!T3V && gl();
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load ' + src)); document.head.append(s); });
const lateBy = (p, ms) => new Promise((ok, no) => { setTimeout(() => no(new Error('late')), ms); p.then(ok, no); });

const covered = () => document.documentElement.classList.contains('ml-on'), later = [];
new MutationObserver(() => { const y = covered(); if (T) rest(y); if (!y) later.splice(0).forEach(f => f()); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
const uncovered = f => { if (!covered()) f(); else if (!later.includes(f)) later.push(f); };

function home() {
  if (!$('main #who')) return;
  const el = document.createElement('div'); el.id = 'rwTown'; $('main').before(el); const r = el.attachShadow({ mode: 'open' });
  r.innerHTML = '<style></style><div class="hud"></div><div class="st3" hidden><div class="ld"></div><slot></slot></div>'; r.firstChild.textContent = CSS + HOMECSS;
  T = { el, r, hud: $('.hud', r), st: $('.st3', r), stage: null, dock: null, mode: '' }; $('main').classList.add('rwmain');
  r.addEventListener('click', act); labList();
  WORLD.from = fromHash(); if (WORLD.from) { if (no3() || !can3()) { WORLD.from = null; hist('replaceState'); } else { spot = { hall: WORLD.from.hall, room: WORLD.from.room }; mark1('sessionStorage', LISTK, false); } }
  window.addEventListener('popstate', () => { const f = fromHash(); if (!f && !spot) return; spot = f ? { hall: f.hall, room: f.room } : null; wentTo.forEach(g => g(spot)); if (W3) W3.hall(f ? f.hall : null, f ? f.room : '', f ? f.unit : ''); });
  on(hud); showList(listView() || !can3()); const to = /^#labs-[a-z-]+$/.test(location.hash) && T.mode === 'list' && $(location.hash); if (to) { if (to.tagName === 'DETAILS') to.open = true; to.scrollIntoView(); }
  if (!view().look) uncovered(() => setTimeout(() => { if (ov.hidden && !view().look) closet(true); }, 500));
}
function labList() {
  const nav = $('main nav.grades'); if (!nav) return;
  const row = l => '<a class="g sj lab" href="lab/#' + l[0] + '"><span class="sjb" aria-hidden="true">玩</span><div><h3>' + esc(l[1]) + '</h3></div><span class="go" aria-hidden="true">→</span></a>';
  const bench = l => '<a class="g sj lab bench" href="' + LAB_WB + l[0] + '" target="_blank" rel="noopener"><span class="sjb" aria-hidden="true">↗</span><div><h3>' + esc(l[1]) + '實驗台</h3><p class="meta">外部網站，開新分頁' + (l[2] ? '。國中以上' : '') + '</p></div><span class="go" aria-hidden="true">↗</span></a>';
  const fold = (id, n, t, k, inner) => '<details class="gp" id="labs-sci-' + id + '"><summary class="gph"><b>' + esc(n) + '</b><small>' + esc(t) + '</small><span>' + k + ' 個</span></summary><div class="sjs">' + inner + '</div></details>';
  const block = (id, t, inner) => '<h2 class="sec" id="labs-' + id + '">' + t + '</h2><p class="secsub">' + esc(LABS.note) + '。</p><nav class="grades labs" aria-label="' + t + '的實驗">' + inner + '</nav>';
  nav.insertAdjacentHTML('afterend', block('math', '動手玩數學', LABS.halls.math.map(f => '<section class="gp" aria-label="' + esc(f.n) + '"><div class="sjs">' + f.labs.map(row).join('') + '</div></section>').join(''))
    + block('sci', '科學館', LABS.halls.sci.map(f => fold(f.id, f.n, f.t, f.labs.length, f.labs.map(row).join(''))).join('') + fold(FREE.id, FREE.n, '外部網站，開新分頁', LABS.free.length, LABS.free.map(bench).join(''))));
}
function back(hash) { const f = fromHash(hash); if (!f || T.mode !== '3d') return; WORLD.from = f; spot = { hall: f.hall, room: f.room }; hist('replaceState', hash); if (W3) W3.hall(f.hall, f.room, f.unit); }
const rest = y => { if (W3 && T.mode === '3d') { if (y) W3.pause(); else if (ov.hidden) W3.resume(); } };
function showList(y) {
  mark1('sessionStorage', LISTK, y); T.mode = y ? 'list' : '3d'; $('main').hidden = !y; T.st.hidden = y; T.el.classList.toggle('d3', !y); document.documentElement.classList.toggle('rw3', !y);
  hud(view()); window.scrollTo(0, 0); if (y) { if (W3) W3.pause(); said(); } else if (W3) { W3.resume(); said(); } else if (!T.stage) uncovered(open3);
}
const open3 = () => { if (T.mode === '3d' && !T.stage) load3(); };
async function load3() {
  const a = view().look, box = document.createElement('div'); $('.ld', T.r).innerHTML = '<div class="av1">' + (a ? figure(a) : boxPic('ready', 90)) + '</div><p>正在打開小鎮…</p>'; box.className = 'rw-stage'; T.el.append(box); T.stage = box;
  try {
    const go = (async () => { if (!window.Town3D) await script(WORLD.base + 'start.js?v=' + T3V); return Town3D.start(box, WORLD); })(), h = await lateBy(go, 25000).catch(e => { go.then(x => x.stop(), () => {}); throw e; });
    W3 = h; T.dock = h.dock || null; $('.ld', T.r).innerHTML = ''; if (!ov.hidden || T.mode !== '3d' || covered()) h.pause(); said();
  } catch (e) { undo3(); }
}
function undo3() { if (W3) { try { W3.stop(); } catch (e) { } } W3 = null; T.dock = null; if (T.stage) T.stage.remove(); T.stage = null; if (spot) { spot = null; hist('replaceState'); wentTo.forEach(g => g(null)); } if (T.mode === '3d') showList(true); }
const said = () => document.dispatchEvent(new CustomEvent('rw-town'));
let asked = false;
function slow() { if (asked) return; asked = true; toast('<div><b>走起來會卡嗎？</b></div><button type="button" class="b pri" data-a="no3">改用清單</button>', 12000); }
Object.assign(acts, { list: () => showList(true), town: () => { mark1('localStorage', NO3, false); close(); showList(false); }, no3: () => { mark1('localStorage', NO3, true); ts.hidden = true; close(); undo3(); showList(true); }, prizes: () => prizes(), house: () => house() });

function hud(v) {
  const w = v.road.wait, l = T.mode === 'list', bt = (a, t) => '<button type="button" class="b" data-a="' + a + '">' + t + '</button>';
  T.hud.innerHTML = '<div class="hin"><button type="button" class="fc" data-a="closet" aria-label="' + esc(v.me.name) + '，換頭像">' + faceOf(v) + '</button><div class="nm"><div class="l1"><b>' + esc(v.me.name) + '</b><span class="pt">' + num(v.points) + '<small> 分</small></span><span class="bn" role="img" aria-label="開過 ' + v.opened + ' 個寶箱">' + boxPic('open', 24) + v.opened + '</span></div>' + strip(v) + '</div>'
    + (l ? (can3() ? bt('town', '3D 小鎮') : '') : bt('list', '直接選單元')) + (w || l ? '<div class="r2">' + (w ? '<button type="button" class="b pri" data-a="box">開寶箱' + (w > 1 ? '（' + w + '）' : '') + '</button>' : '') + (l ? bt('prizes', '獎品屋') : '') + '</div>' : '') + '</div>';
}
const moves = [], WORLD = {
  base: C.up + 'town3d/', ver: T3V, from: null, get calm() { return calm(); }, get: state, on: f => on(() => f(state())), hall, at: at_, open: openPage, box: tapBox, seen: setSeen, list: () => showList(true),
  go: id => { const h = hallBy(id); if (h) inside(h); }, moved: (x, y) => moves.forEach(f => f(x, y)), slow, fail: () => undo3(), face: a => (a ? face(a) : ''), figure: a => (a ? figure(a) : ''),
};
const TOWN = {
  get mode() { return T ? T.mode : ''; }, get dock() { return T && T.mode === '3d' ? T.dock : null; }, get peers() { return T && T.mode === '3d' && W3 ? W3.peers : null; }, get at() { return spot; }, pos: () => (W3 ? W3.pos() : null), door: id => (W3 ? W3.door(id) : null),
  onMove: f => { moves.push(f); return () => moves.splice(moves.indexOf(f), 1); }, onHall: f => { wentTo.push(f); return () => wentTo.splice(wentTo.indexOf(f), 1); },
};
window.RW = {
  view, on, rules: RULES, areas: AREAS, halls: HALLS, pages, face, figure, world: WORLD, town: TOWN, mode: () => (T ? T.mode : ''),
  openBox: openFlow, closet: () => closet(!view().look), prizes, house, refresh: () => { absorb(me().id, !C.k); tell(); }, enter: id => inside(hallBy(id)), back, rest, answered, setLook, setSeen, pic: picOf, askPhoto: phAsk, onPic: f => { picSubs.push(f); return () => { const i = picSubs.indexOf(f); if (i >= 0) picSubs.splice(i, 1); }; }, toast, sheet, close, shopNews,
};
async function chat() {
  const A = window.MATH_LOGIN_API, q = '?v=' + CHATV; if (!T || !CHATV || !can3() || !A || !A.state().me) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'chat/kid.css' + q; document.head.append(l);
  try { await script('chat/kid.js' + q); await script('chat/town.js' + q); window.TownChatStart(window.RW, A); } catch (e) { }
}
boot(); phBoot(); all(); home(); document.dispatchEvent(new CustomEvent('rw-ready')); chat();
})();
