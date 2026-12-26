// The lessons: how to play, waiting tiles, every pattern, and the rules this table goes by. They open over the game and leave it as it is.
import { TAI, GROUPS, BASE } from './tai.js';
import { parse, countsOf } from './tiles.js';
import { row } from './art.js';
import { fromExample } from './example.js';
import { meldTiles } from './score.js';

export const TABS = { play: '怎麼玩', wait: '聽牌', tai: '台型', rules: '這桌規則' };
const show = (t, w = 30) => row(parse(t.replace(/ /g, '')), { w, gaps: t.split(' ').slice(0, -1).reduce((a, x) => [...a, (a.at(-1) || 0) + parse(x).length], []) }), box = (...l) => `<div class="mj-tiles">${l.map(([cap, tiles, w]) => `<span><small>${cap}</small>${show(tiles, w)}</span>`).join('')}</div>`;
// An example hand in three parts: on the table, in the hand, and the tile that wins. Tiles that do not belong to the pattern are paler.
export function example(ex) {
  const e = fromExample(ex), hot = countsOf([]), flowers = new Set(), all = !ex.hot; for (const k of parse(ex.hot || '')) if (k < 34) hot[k]++; else flowers.add(k); const mark = (ks) => ks.map((k) => all || (k > 33 ? flowers.has(k) : hot[k] > 0 && hot[k]-- > 0));
  const part = (cap, ks, gaps, w = 24) => { const h = mark(ks); return ks.length ? `<span><small>${cap}</small>${row(ks, { w, gaps, hot: h })}</span>` : ''; }, hand = e.win == null || e.win > 33 ? [] : e.hand.slice(0, -1).sort((a, b) => a - b), on = e.melds.flatMap(meldTiles), cuts = []; e.melds.reduce((a, m) => (cuts.push(a), a + meldTiles(m).length), 0);
  const last = e.win == null ? '' : part(e.self ? '自己摸到' : e.rob ? '搶別人的槓' : e.win > 33 ? '別人那一張' : '胡別人打的', [e.win], []); // the winning tile first, so that it is the one that is marked
  return `<div class="mj-tiles">${part('花牌', e.flowers, [])}${part('桌上的', on, cuts.slice(1))}${part('手上的', hand, [])}${last}</div>`;
}
export const pattern = (id, tai) => { const t = TAI[id]; return `<p>${t.say}</p>${t.note ? `<p>${t.note}</p>` : ''}${t.ex ? example(t.ex) : ''}${tai[id] !== t.n ? `<p>這桌改成 ${tai[id] || '不算'}${tai[id] ? ' 台' : ''}，一般是 ${t.n} 台。</p>` : ''}`; };
const PLAY = () => `<section><h3>要湊成什麼</h3><p>手上 16 張，加上胡的那 1 張，湊成<b>五組牌和一對眼睛</b>就胡了。</p>${box(['五組', '123m 456p 777s 234s 999m', 20], ['眼睛', '55p', 20])}<ul><li><b>順子：</b>同一種花色，三個連號，像三四五萬。</li><li><b>刻子：</b>三張一樣的。</li><li><b>眼睛：</b>兩張一樣的。</li></ul></section>
<section><h3>輪到你</h3><p>摸一張，打一張。點一下要打的牌，它會浮起來，再點一次或按「打」才會打出去，點錯了改點別張就好。</p></section>
<section><h3>吃</h3><p>坐你左邊的人（上家）打的牌，可以跟你手上兩張湊成順子。只有上家的牌能吃。</p>${box(['上家打', '5m'], ['你手上', '46m'], ['吃完', '456m'])}</section>
<section><h3>碰</h3><p>不管誰打的，你手上有兩張一樣的，就可以碰成三張。</p>${box(['別人打', '8p'], ['你手上', '88p'], ['碰完', '888p'])}</section>
<section><h3>槓</h3><p>四張一樣的可以槓，槓完從牌牆尾巴補一張。</p><ul><li><b>明槓：</b>你手上有三張，別人打出第四張。</li><li><b>暗槓：</b>四張都是自己摸的，蓋起來，別人看不到是什麼。</li><li><b>加槓：</b>碰過以後，又摸到第四張。別人正好要這張的話，可以搶過去胡。</li></ul></section>
<section><h3>補花</h3><p>春夏秋冬、梅蘭竹菊是花牌，摸到會自動放到桌上，再補一張，不用你按。</p></section>
<section><h3>胡</h3><p>只差一張叫<b>聽牌</b>。那一張別人打出來，按「胡」，由打的人給分。自己摸到叫<b>自摸</b>，三家都給分。</p></section>`;
const WAIT = () => `<section><h3>聽牌是什麼</h3><p>只差一張就胡，叫聽牌。前面四組都湊好了，剩下的牌長什麼樣子，決定你在等哪幾張。</p></section>
${[['兩面聽', '34s 99m', '25s', '兩頭都可以，最好等，最多還有 8 張。'], ['中洞', '46p 99m', '5p', '等中間那張，最多 4 張。'], ['邊張', '12p 99m', '3p', '一、二只能等三；八、九只能等七。'], ['對碰', '55s 77z', '5s7z', '兩對都在等第三張，最多 4 張。'], ['單吊', '6m', '6m', '五組都好了，只差一張當眼睛，最多 3 張。'], ['三面聽', '34567s 99m', '258s', '五張連號，等三種牌。']].map(([n, a, b, t]) => `<section><h3>${n}</h3>${box(['剩下的牌', a], ['在等', b.replace(/([a-z])(?=\d)/g, '$1 ')])}<p>${t}</p></section>`).join('')}
<section><h3>外面還剩幾張</h3><p>每種牌有 4 張。扣掉你手上的、桌上大家吃碰槓的、已經打出來的，就是「剩幾張」。別人蓋著的牌看不到，所以有可能在別人手上。</p></section>
<section><h3>宣告聽牌</h3><p>聽牌的時候可以按「聽」。大家會知道你聽了，之後摸到什麼就打什麼，不能再換；胡了多 1 台。不按也可以胡。</p></section>
<section><h3>過水</h3><p>能胡別人的牌卻沒胡，要等自己再打一張牌以後，才能胡別人的。自己摸到的隨時可以胡。</p></section>`;
const RULES = (tai) => `<section><h3>各家不一樣的地方</h3><p>台數和規則每一家都有點不同，這桌用台灣常見的算法：</p><ul>
<li><b>平胡：</b>五組順子、數字眼睛、沒有字也沒有花、聽兩頭、胡別人的牌，全部符合才算 ${tai.pinghu} 台。自摸不算平胡。</li>
<li><b>花牌：</b>自己座位的花才算台。東是春、梅，南是夏、蘭，西是秋、竹，北是冬、菊。</li>
<li><b>莊家：</b>莊家坐東，多 ${tai.dealer} 台；每連一次莊再多 ${tai.streak} 台。莊家胡牌或流局就連莊。</li>
<li><b>三元牌：</b>小三元、大三元不再加每組的 1 台。小四喜照加圈風和門風，大四喜不加。</li>
<li><b>暗刻：</b>四暗刻、五暗刻照加碰碰胡。</li>
<li><b>兩個人都能胡：</b>只有離打牌的人最近的下家胡，叫攔胡。</li>
<li><b>流局：</b>最後 16 張不摸，沒人胡就流局。最後一張打出來以後只能胡，不能吃碰槓。</li>
<li><b>沒有台也能胡：</b>胡了先給底 ${BASE} 分，每一台再加 1 分。這裡只記分數。</li>
<li><b>沒有玩的：</b>嚦咕嚦咕（七對半）、見花見字、一炮多響。</li></ul><p>每一項幾台，可以在麻將選單的「台數設定」改，下一場開始用。</p></section>`;
export function lessons(tab, tai, open = '') {
  const list = () => Object.entries(GROUPS).map(([g, name]) => `<section><h3>${name}</h3>${Object.entries(TAI).filter(([, t]) => t.g === g).map(([id, t]) => `<details${id === open ? ' open' : ''} id="mj-${id}"><summary>${t.name}<em>${tai[id] ? `${t.each ? '每個 ' : ''}${tai[id]} 台` : '不算'}</em></summary>${pattern(id, tai)}</details>`).join('')}</section>`).join('');
  return `<div class="mj-learn">${tab === 'play' ? PLAY() : tab === 'wait' ? WAIT() : tab === 'rules' ? RULES(tai) : list()}</div>`;
}
