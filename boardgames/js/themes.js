// A theme is colours, pieces, and a cast. The rules, engines and screens never look inside one.
import { hero, HEROES } from './art/heroes.js';
import { idol, IDOLS } from './art/idols.js';
export const THEMES = {
  sanguo: {
    name: '三國武將', cast: hero, who: HEROES, box: '92 88 216 216',
    levels: { easy: 'zhangfei', normal: 'zhaoyun', hard: 'guanyu', max: 'zhugeliang' }, ai: ['caocao', 'zhouyu', 'lvbu'], me: ['sunshangxiang', 'zhouyu', 'caocao', 'lvbu'],
    say: { easy: '看我一矛定勝負！', normal: '請賜教。', hard: '刀下無虛招。', max: '此局，已在算中。' },
    colors: { wood: ['#e9c584', '#dcae63', '#c9934a'], line: '#4a2a14', stoneB: ['#6d7282', '#23242e', '#07070b'], stoneW: ['#ffffff', '#f1ece2', '#c3b9a8'], disc: ['#fffaf0', '#f3e3c2', '#d9bd8a'], edge: '#a87f45', rim: '#8a6230', red: '#b3161f', ink: '#14202b', frame: '#4c1418', light: '#efd9ae', dark: '#a8483a', gold: '#e8b64c', white: ['#fffaf0', '#e6d3ac', '#3a2418', '#c9973a'], black: ['#33303f', '#1b1924', '#0b0a10', '#e2b04a'], last: '#f5c542', lastLine: '#1c6f5c', pick: '#1f9e83', target: '#1f9e83', hint: '#2b6fd0' },
  },
  idol: {
    name: '棋星女團', cast: idol, who: IDOLS, box: '86 42 228 228',
    levels: { easy: 'tang', normal: 'guo', hard: 'fei', max: 'mo' }, ai: ['xing', 'guo', 'mo'], me: ['xing', 'guo', 'tang', 'fei'],
    say: { easy: '一起玩嘛，輸了也沒關係！', normal: '跟得上我的節奏嗎？', hard: '這一步，全場安可。', max: '隊長出手，要認真囉。' },
    colors: { wood: ['#fff1e2', '#ffe2d2', '#ffcfcf'], goWood: ['#ffd3bd', '#f9bab5', '#ee9fb0'], line: '#a4527a', stoneB: ['#8d6fa8', '#43264f', '#1f0f29'], stoneW: ['#ffffff', '#fff6fa', '#f0bcd2'], disc: ['#ffffff', '#fff3f7', '#ffd0df'], edge: '#e58fb0', rim: '#d56a95', red: '#d3134f', ink: '#262a63', frame: '#c23a78', light: '#ffe9f1', dark: '#f39bbb', gold: '#ffe9a8', white: ['#ffffff', '#ffe3ee', '#8a2d5a', '#ff6fa6'], black: ['#4b2a5e', '#33193f', '#1c0c26', '#6ff0cf'], last: '#ffd84d', lastLine: '#0f8f78', pick: '#12a58a', target: '#12a58a', hint: '#4a63e0' },
  },
};
