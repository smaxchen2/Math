/* 聊天的一句話能不能送。只在伺服器跑：名單不放進小孩的網頁。
   check(這一句, [同一個人五分鐘內前幾句]) →
     { w: '' }                 可以送
     { w: 'sad'|'bad'|'info'|'link'|'out' }  不送，w 是原因
     { w: '', f: 'mind'|'care' }             送出去，但管理頁標起來（care：可能有人受傷，家長頁不顯示）
   擋得住的是常見寫法；諧音、暗號、真名、意思很壞但字很乾淨的話，擋不住。 */
const N = { 零: 0, 〇: 0, '○': 0, 洞: 0, 一: 1, 壹: 1, 幺: 1, 二: 2, 貳: 2, 兩: 2, 三: 3, 參: 3, 四: 4, 肆: 4, 五: 5, 伍: 5, 六: 6, 陸: 6, 七: 7, 柒: 7, 八: 8, 捌: 8, 九: 9, 玖: 9 };
const NUM = /[零〇○洞一壹幺二貳兩三參四肆五伍六陸七柒八捌九玖]/g;
export const norm = s => String(s == null ? '' : s).normalize('NFKC').toLowerCase().replace(/[\u200b-\u200f\u2028-\u202e\u2060\ufeff\ufe0e\ufe0f]/g, '').replace(/\s+/g, ' ').trim();
/* 只留字：空格、標點、符號夾在中間的都算同一個詞 */
const tight = s => s.replace(/[^\p{L}\p{N}]/gu, '');

const SAD = /自殺|自殘|割腕|不想活|想死(?!你)|想要死|死掉算了|死了算了|活著(好|很|沒|真).{0,3}(累|意思|意義|痛苦)|(我|好)想消失|跳樓|傷害自己|結束生命|killmyself|suicide|wanttodie/;
const CARE = /(爸|媽|阿公|阿嬤|叔|伯|舅|姑|姨|老師|教練|哥|姐|姊|大人|他|她).{0,3}(打|揍|踢|摸|親|脫)我(?!的?(手機|電話|頭像|球))/;

const SAFE = /幹(嘛|麼|什麼|甚麼|部|活|勁|練|細胞|線|道|事|得好|得不錯|掉)|(樹|能|骨|主|才|苦|實|軀|枝|莖|精|肯|敢)幹|可靠|依靠|靠近|靠邊|停靠/g;
const BAD = new RegExp([
  '幹', 'ㄍㄢ', 'ㄍㄋ', '操(你|妳|他|她|雞|機)', '肏', '靠(北|腰|杯|夭|爸|么)', '哭(爸|夭)', '^靠+$',
  '(他|去你|你他|妳他)媽', '(?<![媽我你妳他她的])媽的', '(雞|機|幾|積)(掰|巴|歪)', '^gy+$', '(蝦|殺|沙|啥)小(?!朋友|孩)', '三小(?!時|題|段|節|隊|組|朋友|格|瓶|塊|孩|步|張|點|包|杯|塔|隻|星)', '懶(叫|覺)', '王八', '混(蛋|帳)', '渾蛋', '婊', '妓女', '賤(人|貨|種)', '(犯|下|很|好|真)賤', '屌', '屁眼', '龜頭', '陰莖', '做愛', '打炮', '約炮', '色情', '強暴', '裸(體|照)', '奶子', '^a片', '看a片',
  '白(痴|癡|吃$|目)', '智障', '低能', '腦殘', '弱智', '北七', '廢物', '笨蛋', '蠢(蛋|豬|貨|材)?', '(你|妳|他|她)(真|很|好|超|是|有夠|怎麼這麼|就是)*(笨|白痴|醜|臭|噁心|87)', '豬頭', '(死|肥|蠢)豬', '死(胖子|肥|小孩|全家|三八|變態)', '醜(八怪|女|男)', '肥(婆|仔)', '去死', '找死', '去你的', '滾(開|蛋|啦|遠|$)', '(是|像|死|臭)(個)?垃圾(?!車|桶|袋|分類|場)', '變態', '殺(了|死)(你|妳|他|她)', '打死(你|妳|他|她)', '揍(你|妳|扁)',
  'f+u+c+k+', 'bitch', 'asshole', 'motherf', 'nigg', 'pussy', 'killyou',
].join('|'));
const BADW = /\b(shit+|bullshit|damn|dick|wtf|stfu|kys|idiot|stupid|moron|dumb|loser|sb|nmsl|cnm|tmd|gnn|gan)\b/;
const MIND = /討厭(你|妳|他|她)|(不要|別|不|都不)(跟|和|理|找)(你|妳|他|她|.{1,4}玩)|不(要|准)理|排擠|閉嘴|噁心|打架|好醜|秘密|(來|到)我家|去你家|(見|碰)面|約在|出來玩|單獨|借我錢|給我錢|內褲/;
const OUT = /(不要|別|不可以|不能|不准|不用)(跟|告訴|和|讓|給|說給).{0,3}(爸|媽|大人|老師|家長|管理)|(傳|給我|拍|看)(你|妳|你的|妳的|我)?(看)?.{0,3}(照片|自拍)|開視訊|視訊通話/;
const APP = '(line|賴|ig|instagram|fb|facebook|臉書|wechat|微信|discord|dc|抖音|tiktok|threads|telegram|whatsapp|snapchat|小紅書)';
const LINK = new RegExp('https?:|www\\.|[a-z0-9-]{2,}\\s?(\\.|點|dot)\\s?(com|net|org|tw|cn|io|me|app|gg|ly|co|cc|tv|link|xyz|site|edu|gov)(?![a-z])|[a-z0-9._-]+@[a-z0-9-]+|@[a-z0-9._]{3,}');
const APPS = new RegExp('(加|我的|你的|妳的|傳|給|用|開|有|玩).{0,3}' + APP + '(?![a-z])|(?<![a-z])' + APP + '.{0,2}(id|帳號|號碼|群|:|是)|^加(我|你)?(賴|line|ig)|(我的|你的|遊戲)id');
const PASSW = /密碼(是|叫|:|=)*[a-z0-9]{3,}|(你|妳)的密碼|(給|告訴|跟).{0,3}(我|你|妳).{0,3}密碼|password(is)?[a-z0-9]{3,}/;

/* ---- 號碼 ---- */
const trivial = d => /^(\d)\1*$/.test(d) || '01234567890123456789'.includes(d) || '98765432109876543210'.includes(d) || /0{4,}$/.test(d);
const digits = s => s.replace(NUM, c => N[c]);
function phone(s) {
  const t = digits(s);
  if (/\+?886[\s-]*9/.test(t)) return true;
  for (const m of t.matchAll(/\d(?:[\s\-.,,、_()·~*#/]{0,3}\d){6,}/g)) {
    const raw = m[0], d = raw.replace(/\D/g, '');
    if (/^09/.test(d) && d.length >= 8) return true;
    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(raw) || (/^\d+\.\d+$/.test(raw) && !/^0[2-9]/.test(raw)) || trivial(d)) continue;   // 12,345,678、3.1415926、12345678 是在說數字
    return true;
  }
  return false;
}
/* 拆成好幾句傳的號碼：前面幾句都只有數字，接起來是 09 開頭 */
function split(prev, s) {
  const only = x => { const d = digits(norm(x)); return /^[\d\s\-.,]+$/.test(d) ? d.replace(/\D/g, '') : ''; };
  let all = only(s); if (!all) return false;
  for (let i = prev.length - 1; i >= 0; i--) { const d = only(prev[i]); if (!d) break; all = d + all; }
  return /09\d{6,}/.test(all) || (/^0[2-8]/.test(all) && all.length >= 9);
}
/* ---- 地址 ---- */
const D = '[0-9零一二三四五六七八九十百]+';
const ADDR = new RegExp('(路|街|大道|巷|弄).{0,6}' + D + '(號|巷|弄)|' + D + '巷' + D + '(弄|號)|' + D + '號' + D + '樓|(我家|我住|住在|家在|我們家).{0,12}(路|街|巷|弄|社區|大樓|站|區|里|隔壁|對面|附近|樓上|樓下)');
/* ---- 學校、班級 ---- */
const CLASS = /[1-6一二三四五六]年(級)?[0-9一二三四五六七八九十甲乙丙丁戊己庚辛忠孝仁愛信義和平]+班/;
const SCHOOL = /(?:^|我們|你們|他們|我|你|妳|他|她|學校)(.{0,8}?)(國小|附小|實小|小學|國中|附中|中學)(?!生|數學|的?(題|課|程度|考))/g;
const GENERIC = /考|哪|什麼|甚麼|幾|升|私立|公立|以後|將來|畢業|現在|以前|今年|明年|還沒|已經|都|一樣|不|私/;
const school = t => { for (const m of t.matchAll(SCHOOL)) { const n = m[1].replace(/^(就|是|在|讀|念|唸|上|的|叫|來自)+/, '').replace(/(是|在|讀|念|唸|的)+$/, ''); if (n.length >= 2 && !GENERIC.test(m[1])) return true; } return false; };

export function check(text, prev = []) {
  const s = norm(text), t = tight(s), near = prev.slice(-3).map(norm), short = near.concat(s).filter(x => tight(x).length <= 3).map(tight).join('');   // 一個字一個字傳的
  if (SAD.test(t)) return { w: 'sad' };
  const cut = x => x.replace(SAFE, '。');
  if (BAD.test(cut(t)) || BADW.test(s) || BADW.test(s.replace(/\b(\w) (?=\w\b)/g, '$1')) || (tight(s).length <= 3 && short !== t && BAD.test(cut(short)))) return { w: 'bad' };
  if (phone(s) || split(prev.slice(-5), s) || ADDR.test(t) || CLASS.test(t) || school(t) || PASSW.test(t)) return { w: 'info' };
  if (LINK.test(s) || APPS.test(s)) return { w: 'link' };
  if (OUT.test(t)) return { w: 'out' };
  if (CARE.test(t)) return { w: '', f: 'care' };
  if (MIND.test(t)) return { w: '', f: 'mind' };
  return { w: '' };
}
/* 擋下來的個人資料，管理頁也不留號碼 */
export const hideNum = s => { const c = Array.from(String(s)); let n = 0; return c.map(x => (/\p{Nd}/u.test(x) || N[x] !== undefined ? (++n > 2 ? '•' : x) : x)).join(''); };
