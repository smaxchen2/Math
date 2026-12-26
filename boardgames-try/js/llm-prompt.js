// The question put to a language model. No imports, so the page and the server build exactly the same text.
const NAME = { go: '圍棋', xiangqi: '象棋', chess: '西洋棋' }, SIDE = { go: ['黑（X）', '白（O）'], xiangqi: ['紅', '黑'], chess: ['白（大寫）', '黑（小寫）'] };
export function prompt(f, bad = '') {
  const go = f.kind === 'go';
  return `你正在下一盤${NAME[f.kind]}，你是${SIDE[f.kind][f.side]}方，輪到你下第 ${f.ply + 1} 手。請挑出你認為最好的一步。

目前盤面：
${f.board}

${f.history.length ? '最近的棋步：' + f.history.join(' ') : '這是第一手。'}
${f.check ? '你正被將軍，一定要解開。\n' : ''}${go ? `中國規則，貼目 ${f.komi}。空點都可以下${f.ban.length ? '，但這些不行：' + f.ban.join(' ') : ''}。寫法是直行字母加橫列數字，例如 D4。覺得沒有地方可下就回答 pass。` : `只能從這些合法棋步裡選一個，照抄寫法：\n${f.legal.join('、')}`}
${bad ? `\n你剛才回答「${bad}」，那一步不合規則。請換一步。\n` : ''}
先想清楚：對方下一步會不會吃你的子、你有沒有能吃或能將死的棋。最後只回答一個 JSON 物件，不要其他文字：
{"move":"你的棋步","say":"用繁體中文說一句想法，二十個字以內"}`;
}
