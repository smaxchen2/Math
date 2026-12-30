/* 把聊天放進練功房首頁（3D 或平面小鎮都一樣）。要先有 kid.js、kid.css。
   TownChatStart(RW, MATH_LOGIN_API) → stop()。沒登入、伺服器說聊天關著，就什麼都不會出現。
   用到的是 math-site/reward 的 RW.town：peers、pos、onMove、onHall、at，還有 document 的 rw-town 事件（畫好了、換 3D／平面時） */
function TownChatStart(RW, API) {
  const KEY = 'town-chat-v1', all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, me = () => (API.state().me || {});
  const mem = {}, seen = { get: () => mem[me().id] || (mem[me().id] = all()[me().id] || {}), set: x => { mem[me().id] = x; try { localStorage.setItem(KEY, JSON.stringify(Object.assign(all(), { [me().id]: x }))); } catch (e) { /* 這一次有效就好 */ } } };
  const dock = document.createElement('div'), host = document.getElementById('rwTown'), send = m => API.send(m), code = () => TownChat.code(RW.view().look);
  const who = p => { const s = RW.pic ? RW.pic(p.f) : ''; return RW.face(TownChat.look(p.v) || (s ? { b: 'bear' } : null), { pic: s }); };      // 有放照片的畫照片，沒有的畫動物
  dock.className = 'tc-over'; dock.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:30;pointer-events:none'; document.body.append(dock);   // 在房子上面，在開寶箱、換頭像的小視窗（45、60）下面
  let chat = null, at = '', look = code();
  const away = () => { if (chat) chat.hide(); dock.hidden = true; };
  function drop() { if (host) host.style.bottom = ''; if (chat) { try { chat.stop(); } catch (e) { /* 3D 已經拆掉了 */ } chat = null; } }
  function where() {                                              // 在小鎮上才有聊天；進了館、按了「直接選單元」就收起來
    if (!chat) return; const s = RW.town.at, k = host && host.hidden ? 'list' : s && s.hall ? s.hall : 'town'; if (k === at) return; at = k;
    if (k === 'town') { dock.hidden = false; chat.up(); } else { away(); send(k === 'list' ? { k: 'ch', o: 'out' } : { k: 'ch', o: 'room', r: k }); }
  }
  function fresh() {
    drop(); const peers = RW.town.peers; if (!peers) { if (at && at !== 'list') send({ k: 'ch', o: 'out' }); at = 'list'; dock.hidden = true; return; }   /* 3D 沒開著（看單元清單、跑不動）：沒有聊天，別人也看不到他 */
    try { peers.set([]); } catch (e) { /* 沒有舊的 */ }
    chat = TownChat({ peers, dock, send, seen, me: { n: me().name || '' }, pos: () => RW.town.pos(), av: code, back: () => { at = ''; where(); },
      onShow: h => { if (host) host.style.bottom = h && innerWidth < 860 ? h - 20 + 'px' : ''; /* 手機上對話窗打開時，小鎮縮到上面，還看得到自己和別人 */ },
      pic: f => (RW.pic ? RW.pic(f) : ''), face: p => who(p) || '<svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="5" fill="#9aa5a0"/></svg>' });
    at = ''; dock.hidden = false; where();
  }
  const off = [RW.onPic && RW.onPic(() => { if (chat) chat.pics(); }), API.on('ch', m => { if (!chat) return; if (at === 'town' || m.on === false) chat.got(m); else if (!m.o && m.on) { at = ''; where(); } }), RW.town.onMove((x, y) => { if (chat && at === 'town') chat.moved(x, y); }), RW.town.onHall(() => setTimeout(where, 0)),
    RW.on(() => { const c = code(); if (c !== look) { look = c; if (c) send({ k: 'ch', o: 'av', v: c }); } })];
  const eye = host ? new MutationObserver(where) : null; if (eye) eye.observe(host, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('rw-town', fresh); fresh();
  return () => { off.forEach(f => f && f()); if (eye) eye.disconnect(); document.removeEventListener('rw-town', fresh); drop(); dock.remove(); };
}
