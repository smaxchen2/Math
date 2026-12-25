// A theme is colours, pieces, and a cast. The rules, engines and screens never look inside one.
import { hero, HEROES } from './art/heroes.js';
export const THEMES = {
  sanguo: {
    name: '三國武將', cast: hero, who: HEROES, box: '92 88 216 216',
    levels: { easy: 'zhangfei', normal: 'zhaoyun', hard: 'guanyu', max: 'zhugeliang' }, me: ['sunshangxiang', 'zhouyu', 'caocao', 'lvbu'],
    say: { easy: '看我一矛定勝負！', normal: '請賜教。', hard: '刀下無虛招。', max: '此局，已在算中。' },
    colors: { wood: ['#e9c584', '#dcae63', '#c9934a'], line: '#4a2a14', stoneB: ['#6d7282', '#23242e', '#07070b'], stoneW: ['#ffffff', '#f1ece2', '#c3b9a8'], disc: ['#fffaf0', '#f3e3c2', '#d9bd8a'], edge: '#a87f45', rim: '#8a6230', red: '#b3161f', ink: '#14202b', frame: '#4c1418', light: '#efd9ae', dark: '#a8483a', gold: '#e8b64c', white: ['#fffaf0', '#e6d3ac', '#3a2418', '#c9973a'], black: ['#33303f', '#1b1924', '#0b0a10', '#e2b04a'], last: '#f5c542', lastLine: '#1c6f5c', pick: '#1f9e83', target: '#1f9e83', hint: '#2b6fd0' },
  },
};
