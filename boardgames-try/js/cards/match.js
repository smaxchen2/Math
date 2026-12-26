// What the screens of the card games share: a match over several hands, with the points of each hand and all of them together.
export const sign = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
export const MATCH = {
  records: '我的紀錄', keepSel: true, secret: true, keepSides: true, giveUp: '結束', giveAsk: '要結束嗎？', giveTip: (x) => (x.room ? '電腦會接著幫你打。' : '這一場就到這裡，不會存起來。'), closeLabel: '看大家的牌',
  modes: { ai: '對電腦', watch: '<span class="nb">看電腦</span><span class="nb">對電腦</span>', net: '連線對打' }, level: (s) => (s.mode === 'watch' ? '電腦的程度' : s.mode === 'ai' ? '對手' : ''),
  fields: [{ name: 'of', title: '打幾局', options: { 1: '1 局', 4: '4 局', 8: '8 局' }, cls: '', tip: '四個人玩，只算分數。' }],
  chip: (v, i) => (v.of > 1 && i === v.seat ? `<span class="cd-sum">${sign(v.sum[i])} 分</span>` : ''), nextLabel: (v) => (v.end?.last ? '再來一場' : '下一局'),
  score: (v, x) => v.end.got.map((s, i) => `<span>${x.esc(x.players[i].name)}<b>${sign(s)}</b>${v.of > 1 ? `共 ${sign(v.end.sum[i])}` : '分'}</span>`).join(''),
  // After the last hand: who has the most points of all.
  whole: (e, p) => (e.last && e.sum.some((s, i) => s !== e.got[i]) ? `。總分最高的是${p.filter((_, i) => e.sum[i] === Math.max(...e.sum)).map((x) => x.name).join('和')}` : ''),
};
