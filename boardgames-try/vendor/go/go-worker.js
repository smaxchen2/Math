(() => {
  // net.ts
  function floatsFromHalf(h) {
    const out = new Float32Array(h.length);
    for (let n = 0; n < h.length; n++) {
      const b = h[n], s = b & 32768 ? -1 : 1, e = b >> 10 & 31, m = b & 1023;
      out[n] = e === 0 ? s * m * 2 ** -24 : s * (1 + m / 1024) * 2 ** (e - 15);
    }
    return out;
  }
  var GoNet = class {
    constructor(spec, instance, weights) {
      this.spec = spec;
      this.x = instance.exports;
      this.W = this.x.alloc(weights.length * 4);
      this.f(this.W, weights.length).set(weights);
      for (const [k, n] of Object.entries({ sp: 361 * 22, gl: 19, t: 361 * 96, a: 361 * 96, b: 361 * 96, c: 361 * 96, d: 361 * 96, p3: 288, g: 96, z: 361 * 4, v: 192 })) this.buf[k] = this.x.alloc(n * 4);
    }
    x;
    W = 0;
    buf = {};
    A = 0;
    f(ptr, n) {
      return new Float32Array(this.x.memory.buffer, ptr, n);
    }
    wp(o) {
      return this.W + o * 4;
    }
    conv(from, to, c, N) {
      this.x.conv(this.buf[from], this.buf[to], this.wp(c.w), N, c.k, c.i, c.o);
    }
    bn(from, to, b) {
      this.x.bnrelu(this.buf[from], this.buf[to], this.wp(b.s), this.wp(b.b), this.A, b.c);
    }
    mm(from, to, m) {
      this.x.matmul(this.buf[from], this.buf[to], this.wp(m.w), m.i, m.o);
    }
    run(spatial, global, N) {
      const s = this.spec, B = this.buf, A = this.A = N * N, f1 = (N - 14) * 0.1, f2 = (N - 14) * (N - 14) * 0.01 - 0.1;
      this.f(B.sp, A * 22).set(spatial);
      this.f(B.gl, 19).set(global);
      this.conv("sp", "t", s.conv1, N);
      this.mm("gl", "g", s.ginput);
      this.x.addch(B.t, B.g, A, 96);
      for (const b of s.blocks) {
        this.bn("t", "a", b.pre);
        if (b.t === "o") this.conv("a", "b", b.w1, N);
        else {
          this.conv("a", "b", b.w1a, N);
          this.conv("a", "c", b.w1b, N);
          this.bn("c", "d", b.gbn);
          this.x.pool(B.d, B.p3, A, b.gbn.c, 0, f1, 0);
          this.mm("p3", "g", b.w1r);
          this.x.addch(B.b, B.g, A, b.w1a.o);
        }
        this.bn("b", "c", b.mid);
        this.conv("c", "d", b.w2, N);
        this.x.add(B.t, B.d, A * 96);
      }
      this.bn("t", "a", s.tip);
      this.conv("a", "b", s.p1, N);
      this.conv("a", "c", s.g1, N);
      this.bn("c", "d", s.g1bn);
      this.x.pool(B.d, B.p3, A, s.g1bn.c, 0, f1, 0);
      this.mm("p3", "g", s.g2b);
      this.x.addch(B.b, B.g, A, s.p1.o);
      this.bn("b", "c", s.p1bn);
      this.conv("c", "z", s.p2, N);
      this.mm("p3", "v", s.pass);
      const policy = this.f(B.z, A).slice(), pass = this.f(B.v, 1)[0];
      this.conv("a", "b", s.v1, N);
      this.bn("b", "c", s.v1bn);
      this.conv("c", "z", s.own, N);
      const own = this.f(B.z, A).map(Math.tanh);
      this.x.pool(B.c, B.p3, A, s.v1bn.c, 1, f1, f2);
      this.mm("p3", "v", s.v2);
      const v = this.f(B.v, s.v2.o), bias = this.f(this.wp(s.v2b), s.v2.o);
      for (let i = 0; i < v.length; i++) v[i] = Math.max(0, v[i] + bias[i]);
      this.mm("v", "g", s.v3);
      const val = this.f(B.g, 3).slice(), b3 = this.f(this.wp(s.v3b), 3);
      this.mm("v", "g", s.sv3);
      const sv = this.f(B.g, 4).slice(), bs = this.f(this.wp(s.sv3b), 4);
      const w = val[0] + b3[0], l = val[1] + b3[1], m = Math.max(w, l), ew = Math.exp(w - m), el = Math.exp(l - m);
      return { policy, pass, win: ew / (ew + el), loss: el / (ew + el), lead: (sv[2] + bs[2]) * 20, own };
    }
  };

  // web-katrain/src/engine/katago/fastBoard.ts
  var BOARD_SIZE = 19;
  var BOARD_AREA = BOARD_SIZE * BOARD_SIZE;
  var PASS_MOVE = BOARD_AREA;
  var EMPTY = 0;
  var BLACK = 1;
  var WHITE = 2;
  function opponentOf(color) {
    return 3 - color;
  }
  var NEIGHBOR_START = new Int16Array(BOARD_AREA);
  var NEIGHBOR_COUNT = new Int8Array(BOARD_AREA);
  var NEIGHBORS = new Int16Array(BOARD_AREA * 4);
  var NEIGHBOR_STARTS = NEIGHBOR_START;
  var NEIGHBOR_COUNTS = NEIGHBOR_COUNT;
  var NEIGHBOR_LIST = NEIGHBORS;
  var VISITED = new Int32Array(BOARD_AREA);
  var LIB_VISITED = new Int32Array(BOARD_AREA);
  var bfsStamp = 0;
  var GROUP_BUF = new Int16Array(BOARD_AREA);
  var STACK_BUF = new Int16Array(BOARD_AREA);
  function collectGroupAndLiberties(stones, start, color, maxLibertiesToCount) {
    bfsStamp++;
    const stamp = bfsStamp;
    let groupLen = 0;
    let stackLen = 0;
    let liberties = 0;
    VISITED[start] = stamp;
    STACK_BUF[stackLen++] = start;
    while (stackLen > 0) {
      const p = STACK_BUF[--stackLen];
      GROUP_BUF[groupLen++] = p;
      const nStart = NEIGHBOR_START[p];
      const nCount = NEIGHBOR_COUNT[p];
      for (let i = 0; i < nCount; i++) {
        const n = NEIGHBORS[nStart + i];
        const c = stones[n];
        if (c === EMPTY) {
          if (liberties < maxLibertiesToCount && LIB_VISITED[n] !== stamp) {
            LIB_VISITED[n] = stamp;
            liberties++;
          }
        } else if (c === color) {
          if (VISITED[n] !== stamp) {
            VISITED[n] = stamp;
            STACK_BUF[stackLen++] = n;
          }
        }
      }
    }
    return { groupLen, liberties };
  }
  var PROCESSED_GROUP = new Int32Array(BOARD_AREA);
  var processedStamp = 0;
  var GROUP_SEEN = new Int32Array(BOARD_AREA);
  var groupSeenStamp = 0;
  var REGION_IDX_BY_POS = new Int16Array(BOARD_AREA);
  var NEXT_EMPTY_OR_OPP = new Int16Array(BOARD_AREA);
  var BORDERS_NONPASSALIVE_BY_HEADPOS = new Uint8Array(BOARD_AREA);
  var GROUP_INDEX_BY_POS = new Int16Array(BOARD_AREA);
  var GROUP_COLOR_BY_GROUP = new Uint8Array(BOARD_AREA);
  var GROUP_START_BY_GROUP = new Int16Array(BOARD_AREA);
  var GROUP_LEN_BY_GROUP = new Int16Array(BOARD_AREA);
  var GROUP_STONES_FLAT = new Int16Array(BOARD_AREA);
  var MAX_REGIONS = (BOARD_AREA + 1) / 2 + 1 | 0;
  var REGION_HEADS = new Int16Array(MAX_REGIONS);
  var VITAL_START = new Uint16Array(MAX_REGIONS);
  var VITAL_LEN = new Uint8Array(MAX_REGIONS);
  var NUM_INTERNAL_SPACES_MAX2 = new Uint8Array(MAX_REGIONS);
  var CONTAINS_OPP = new Uint8Array(MAX_REGIONS);
  var VITAL_LIST = new Int16Array(MAX_REGIONS * 4);
  var REGION_QUEUE = new Int16Array(BOARD_AREA);
  var PLA_GROUPS = new Int16Array(BOARD_AREA);
  var PLA_GROUP_KILLED = new Uint8Array(BOARD_AREA);
  var VITAL_COUNT_BY_GROUP = new Int16Array(BOARD_AREA);
  var initBoardArrays = (size) => {
    BOARD_SIZE = size;
    BOARD_AREA = BOARD_SIZE * BOARD_SIZE;
    PASS_MOVE = BOARD_AREA;
    NEIGHBOR_START = new Int16Array(BOARD_AREA);
    NEIGHBOR_COUNT = new Int8Array(BOARD_AREA);
    NEIGHBORS = new Int16Array(BOARD_AREA * 4);
    let neighOffset = 0;
    for (let y = 0; y < BOARD_SIZE; y++) {
      for (let x = 0; x < BOARD_SIZE; x++) {
        const pos = y * BOARD_SIZE + x;
        NEIGHBOR_START[pos] = neighOffset;
        let count = 0;
        if (x > 0) {
          NEIGHBORS[neighOffset++] = pos - 1;
          count++;
        }
        if (x + 1 < BOARD_SIZE) {
          NEIGHBORS[neighOffset++] = pos + 1;
          count++;
        }
        if (y > 0) {
          NEIGHBORS[neighOffset++] = pos - BOARD_SIZE;
          count++;
        }
        if (y + 1 < BOARD_SIZE) {
          NEIGHBORS[neighOffset++] = pos + BOARD_SIZE;
          count++;
        }
        NEIGHBOR_COUNT[pos] = count;
      }
    }
    NEIGHBOR_STARTS = NEIGHBOR_START;
    NEIGHBOR_COUNTS = NEIGHBOR_COUNT;
    NEIGHBOR_LIST = NEIGHBORS;
    VISITED = new Int32Array(BOARD_AREA);
    LIB_VISITED = new Int32Array(BOARD_AREA);
    GROUP_BUF = new Int16Array(BOARD_AREA);
    STACK_BUF = new Int16Array(BOARD_AREA);
    PROCESSED_GROUP = new Int32Array(BOARD_AREA);
    GROUP_SEEN = new Int32Array(BOARD_AREA);
    bfsStamp = 0;
    processedStamp = 0;
    groupSeenStamp = 0;
    REGION_IDX_BY_POS = new Int16Array(BOARD_AREA);
    NEXT_EMPTY_OR_OPP = new Int16Array(BOARD_AREA);
    BORDERS_NONPASSALIVE_BY_HEADPOS = new Uint8Array(BOARD_AREA);
    GROUP_INDEX_BY_POS = new Int16Array(BOARD_AREA);
    GROUP_COLOR_BY_GROUP = new Uint8Array(BOARD_AREA);
    GROUP_START_BY_GROUP = new Int16Array(BOARD_AREA);
    GROUP_LEN_BY_GROUP = new Int16Array(BOARD_AREA);
    GROUP_STONES_FLAT = new Int16Array(BOARD_AREA);
    MAX_REGIONS = (BOARD_AREA + 1) / 2 + 1 | 0;
    REGION_HEADS = new Int16Array(MAX_REGIONS);
    VITAL_START = new Uint16Array(MAX_REGIONS);
    VITAL_LEN = new Uint8Array(MAX_REGIONS);
    NUM_INTERNAL_SPACES_MAX2 = new Uint8Array(MAX_REGIONS);
    CONTAINS_OPP = new Uint8Array(MAX_REGIONS);
    VITAL_LIST = new Int16Array(MAX_REGIONS * 4);
    REGION_QUEUE = new Int16Array(BOARD_AREA);
    PLA_GROUPS = new Int16Array(BOARD_AREA);
    PLA_GROUP_KILLED = new Uint8Array(BOARD_AREA);
    VITAL_COUNT_BY_GROUP = new Int16Array(BOARD_AREA);
    LADDER_STACK_SIZE = BOARD_AREA * 3 / 2 + 2 | 0;
    LADDER_SCRATCH = {
      bufMoves: new Int16Array(LADDER_BUF_SIZE),
      moveListStarts: new Int32Array(LADDER_STACK_SIZE),
      moveListLens: new Int32Array(LADDER_STACK_SIZE),
      moveListCur: new Int32Array(LADDER_STACK_SIZE),
      recordMoves: new Int16Array(LADDER_STACK_SIZE),
      recordPlayers: new Uint8Array(LADDER_STACK_SIZE),
      recordKoPointBefore: new Int16Array(LADDER_STACK_SIZE),
      recordCaptureStart: new Int32Array(LADDER_STACK_SIZE),
      tmpKoPointBefore: new Int16Array(1),
      tmpCaptureStart: new Int32Array(1),
      captureStack: []
    };
    LADDER_GROUP_SEEN = new Int32Array(BOARD_AREA);
    LADDER_OPP_GROUP_SEEN = new Int32Array(BOARD_AREA);
    LADDER_GROUP_COPY = new Int16Array(BOARD_AREA);
    LADDER_CONNECT_GROUP_SEEN = new Int32Array(BOARD_AREA);
    LADDER_CAPTURED = new Int32Array(BOARD_AREA);
    ladderGroupSeenStamp = 0;
    ladderOppGroupSeenStamp = 0;
    ladderConnectGroupSeenStamp = 0;
    ladderCapturedStamp = 0;
    LADDER_FEATURES_SCRATCH_V7 = {
      copyPos: { stones: new Uint8Array(BOARD_AREA), koPoint: -1 },
      groupStones: new Int16Array(BOARD_AREA),
      workingMoves: []
    };
  };
  function setBoardSize(size) {
    const next = Math.max(2, Math.floor(size));
    if (next === BOARD_SIZE) return;
    initBoardArrays(next);
  }
  function playMove(pos, move, player, captureStack, multiStoneSuicideLegal = false) {
    const koPointBefore = pos.koPoint;
    const captureStart = captureStack.length;
    if (move === PASS_MOVE) {
      pos.koPoint = -1;
      return { koPointBefore, captureStart };
    }
    if (move < 0 || move >= BOARD_AREA) throw new Error(`Invalid move index ${move}`);
    if (pos.stones[move] !== EMPTY) throw new Error("Move on occupied point");
    if (pos.koPoint === move) throw new Error("Move violates simple ko");
    const opp = opponentOf(player);
    pos.stones[move] = player;
    let totalCaptured = 0;
    let capturedSinglePos = -1;
    processedStamp++;
    const pStamp = processedStamp;
    const mStart = NEIGHBOR_START[move];
    const mCount = NEIGHBOR_COUNT[move];
    for (let i = 0; i < mCount; i++) {
      const n = NEIGHBORS[mStart + i];
      if (pos.stones[n] !== opp) continue;
      if (PROCESSED_GROUP[n] === pStamp) continue;
      const { groupLen, liberties } = collectGroupAndLiberties(pos.stones, n, opp, 1);
      for (let j = 0; j < groupLen; j++) PROCESSED_GROUP[GROUP_BUF[j]] = pStamp;
      if (liberties !== 0) continue;
      for (let j = 0; j < groupLen; j++) {
        const gp = GROUP_BUF[j];
        pos.stones[gp] = EMPTY;
        captureStack.push(gp);
      }
      totalCaptured += groupLen;
      if (totalCaptured === 1 && groupLen === 1) capturedSinglePos = GROUP_BUF[0];
      if (totalCaptured > 1) capturedSinglePos = -1;
    }
    const selfGroup = collectGroupAndLiberties(pos.stones, move, player, 2);
    if (selfGroup.liberties === 0) {
      if (multiStoneSuicideLegal && selfGroup.groupLen > 1) {
        for (let j = 0; j < selfGroup.groupLen; j++) {
          const point = GROUP_BUF[j];
          pos.stones[point] = EMPTY;
          captureStack.push(point);
        }
        pos.koPoint = -1;
        return { koPointBefore, captureStart, selfCapture: true };
      }
      pos.stones[move] = EMPTY;
      for (let j = captureStack.length - 1; j >= captureStart; j--) {
        pos.stones[captureStack[j]] = opp;
      }
      captureStack.length = captureStart;
      throw new Error("Illegal suicide move");
    }
    if (totalCaptured === 1 && capturedSinglePos >= 0 && selfGroup.groupLen === 1 && selfGroup.liberties === 1) {
      pos.koPoint = capturedSinglePos;
    } else {
      pos.koPoint = -1;
    }
    return { koPointBefore, captureStart };
  }
  function undoMove(pos, move, player, snapshot, captureStack) {
    const captureEnd = captureStack.length;
    const capturedColor = snapshot.selfCapture ? player : opponentOf(player);
    for (let i = snapshot.captureStart; i < captureEnd; i++) {
      const p = captureStack[i];
      pos.stones[p] = capturedColor;
    }
    if (move !== PASS_MOVE) pos.stones[move] = EMPTY;
    captureStack.length = snapshot.captureStart;
    pos.koPoint = snapshot.koPointBefore;
  }
  function computeLibertyMapInto(stones, out) {
    if (out.length !== BOARD_AREA) throw new Error(`computeLibertyMapInto: expected out length ${BOARD_AREA}, got ${out.length}`);
    out.fill(0);
    groupSeenStamp++;
    const stamp = groupSeenStamp;
    for (let p = 0; p < BOARD_AREA; p++) {
      const c = stones[p];
      if (c === EMPTY) continue;
      if (GROUP_SEEN[p] === stamp) continue;
      const { groupLen, liberties } = collectGroupAndLiberties(stones, p, c, 4);
      const capLibs = liberties >= 4 ? 4 : liberties;
      for (let i = 0; i < groupLen; i++) {
        const gp = GROUP_BUF[i];
        out[gp] = capLibs;
        GROUP_SEEN[gp] = stamp;
      }
    }
    return out;
  }
  function computeLibertyMap(stones) {
    return computeLibertyMapInto(stones, new Uint8Array(BOARD_AREA));
  }
  function buildGroups(stones) {
    GROUP_INDEX_BY_POS.fill(-1);
    let numGroups = 0;
    let flat = 0;
    for (let p = 0; p < BOARD_AREA; p++) {
      const c = stones[p];
      if (c === EMPTY) continue;
      if (GROUP_INDEX_BY_POS[p] !== -1) continue;
      const groupIdx = numGroups++;
      GROUP_COLOR_BY_GROUP[groupIdx] = c;
      GROUP_START_BY_GROUP[groupIdx] = flat;
      let stackLen = 0;
      STACK_BUF[stackLen++] = p;
      GROUP_INDEX_BY_POS[p] = groupIdx;
      let groupLen = 0;
      while (stackLen > 0) {
        const cur = STACK_BUF[--stackLen];
        GROUP_STONES_FLAT[flat++] = cur;
        groupLen++;
        const nStart = NEIGHBOR_START[cur];
        const nCount = NEIGHBOR_COUNT[cur];
        for (let i = 0; i < nCount; i++) {
          const n = NEIGHBORS[nStart + i];
          if (stones[n] !== c) continue;
          if (GROUP_INDEX_BY_POS[n] !== -1) continue;
          GROUP_INDEX_BY_POS[n] = groupIdx;
          STACK_BUF[stackLen++] = n;
        }
      }
      GROUP_LEN_BY_GROUP[groupIdx] = groupLen;
    }
    return numGroups;
  }
  function isAdjacentToColor(stones, pos, color) {
    const nStart = NEIGHBOR_START[pos];
    const nCount = NEIGHBOR_COUNT[pos];
    for (let i = 0; i < nCount; i++) {
      const n = NEIGHBORS[nStart + i];
      if (stones[n] === color) return true;
    }
    return false;
  }
  function isAdjacentToPlaGroup(stones, pos, plaColor, plaGroup) {
    const nStart = NEIGHBOR_START[pos];
    const nCount = NEIGHBOR_COUNT[pos];
    for (let i = 0; i < nCount; i++) {
      const n = NEIGHBORS[nStart + i];
      if (stones[n] !== plaColor) continue;
      if (GROUP_INDEX_BY_POS[n] === plaGroup) return true;
    }
    return false;
  }
  function calculateAreaForPla(args) {
    const { stones, numGroups, plaColor, safeBigTerritories, unsafeBigTerritories, isMultiStoneSuicideLegal, result } = args;
    const oppColor = opponentOf(plaColor);
    REGION_IDX_BY_POS.fill(-1);
    BORDERS_NONPASSALIVE_BY_HEADPOS.fill(0);
    let numRegions = 0;
    let vitalTotal = 0;
    let atLeastOnePla = false;
    const buildRegion = (initialPos, regionIdx) => {
      let tailTarget = initialPos;
      let qh = 0;
      let qt = 1;
      REGION_QUEUE[0] = initialPos;
      REGION_IDX_BY_POS[initialPos] = regionIdx;
      let hasVital = VITAL_LEN[regionIdx] > 0;
      while (qh !== qt) {
        const pos = REGION_QUEUE[qh++];
        if (hasVital && (isMultiStoneSuicideLegal || stones[pos] === EMPTY)) {
          const vStart = VITAL_START[regionIdx];
          const oldLen = VITAL_LEN[regionIdx];
          let newLen = 0;
          for (let i = 0; i < oldLen; i++) {
            const g = VITAL_LIST[vStart + i];
            if (isAdjacentToPlaGroup(stones, pos, plaColor, g)) {
              VITAL_LIST[vStart + newLen] = g;
              newLen++;
            }
          }
          VITAL_LEN[regionIdx] = newLen;
          hasVital = newLen > 0;
        }
        if (NUM_INTERNAL_SPACES_MAX2[regionIdx] < 2 && !isAdjacentToColor(stones, pos, plaColor)) {
          NUM_INTERNAL_SPACES_MAX2[regionIdx] = NUM_INTERNAL_SPACES_MAX2[regionIdx] + 1;
        }
        if (stones[pos] === oppColor) CONTAINS_OPP[regionIdx] = 1;
        NEXT_EMPTY_OR_OPP[pos] = tailTarget;
        tailTarget = pos;
        const nStart = NEIGHBOR_START[pos];
        const nCount = NEIGHBOR_COUNT[pos];
        for (let i = 0; i < nCount; i++) {
          const n = NEIGHBORS[nStart + i];
          const c = stones[n];
          if (c !== EMPTY && c !== oppColor) continue;
          if (REGION_IDX_BY_POS[n] !== -1) continue;
          REGION_IDX_BY_POS[n] = regionIdx;
          REGION_QUEUE[qt++] = n;
        }
      }
      return tailTarget;
    };
    for (let p = 0; p < BOARD_AREA; p++) {
      if (REGION_IDX_BY_POS[p] !== -1) continue;
      const c = stones[p];
      if (c !== EMPTY) {
        if (c === plaColor) atLeastOnePla = true;
        continue;
      }
      const regionIdx = numRegions++;
      REGION_HEADS[regionIdx] = p;
      VITAL_START[regionIdx] = vitalTotal;
      VITAL_LEN[regionIdx] = 0;
      NUM_INTERNAL_SPACES_MAX2[regionIdx] = 0;
      CONTAINS_OPP[regionIdx] = 0;
      let initialVLen = 0;
      {
        const nStart = NEIGHBOR_START[p];
        const nCount = NEIGHBOR_COUNT[p];
        for (let i = 0; i < nCount; i++) {
          const adj = NEIGHBORS[nStart + i];
          if (stones[adj] !== plaColor) continue;
          const g = GROUP_INDEX_BY_POS[adj];
          let alreadyPresent = false;
          for (let j = 0; j < initialVLen; j++) {
            if (VITAL_LIST[vitalTotal + j] === g) {
              alreadyPresent = true;
              break;
            }
          }
          if (!alreadyPresent) {
            VITAL_LIST[vitalTotal + initialVLen] = g;
            initialVLen++;
            if (initialVLen >= 4) break;
          }
        }
      }
      VITAL_LEN[regionIdx] = initialVLen;
      const tail = buildRegion(p, regionIdx);
      NEXT_EMPTY_OR_OPP[p] = tail;
      vitalTotal += VITAL_LEN[regionIdx];
    }
    let numPlaGroups = 0;
    for (let g = 0; g < numGroups; g++) {
      if (GROUP_COLOR_BY_GROUP[g] === plaColor) {
        PLA_GROUPS[numPlaGroups++] = g;
        PLA_GROUP_KILLED[g] = 0;
        VITAL_COUNT_BY_GROUP[g] = 0;
      }
    }
    for (let i = 0; i < numRegions; i++) {
      const vStart = VITAL_START[i];
      const vLen = VITAL_LEN[i];
      for (let j = 0; j < vLen; j++) {
        const g = VITAL_LIST[vStart + j];
        VITAL_COUNT_BY_GROUP[g] = VITAL_COUNT_BY_GROUP[g] + 1;
      }
    }
    while (true) {
      let killedAnything = false;
      for (let i = 0; i < numPlaGroups; i++) {
        const g = PLA_GROUPS[i];
        if (PLA_GROUP_KILLED[g]) continue;
        if (VITAL_COUNT_BY_GROUP[g] >= 2) continue;
        PLA_GROUP_KILLED[g] = 1;
        killedAnything = true;
        const start = GROUP_START_BY_GROUP[g];
        const len = GROUP_LEN_BY_GROUP[g];
        for (let t = 0; t < len; t++) {
          const cur = GROUP_STONES_FLAT[start + t];
          const nStart = NEIGHBOR_START[cur];
          const nCount = NEIGHBOR_COUNT[cur];
          for (let k = 0; k < nCount; k++) {
            const adj = NEIGHBORS[nStart + k];
            const regionIdx = REGION_IDX_BY_POS[adj];
            if (regionIdx < 0) continue;
            const headPos = REGION_HEADS[regionIdx];
            if (BORDERS_NONPASSALIVE_BY_HEADPOS[headPos]) continue;
            const ac = stones[adj];
            if (ac !== EMPTY && ac !== oppColor) continue;
            BORDERS_NONPASSALIVE_BY_HEADPOS[headPos] = 1;
            const vs = VITAL_START[regionIdx];
            const vl = VITAL_LEN[regionIdx];
            for (let u = 0; u < vl; u++) {
              const gg = VITAL_LIST[vs + u];
              VITAL_COUNT_BY_GROUP[gg] = VITAL_COUNT_BY_GROUP[gg] - 1;
            }
          }
        }
      }
      if (!killedAnything) break;
    }
    for (let i = 0; i < numPlaGroups; i++) {
      const g = PLA_GROUPS[i];
      if (PLA_GROUP_KILLED[g]) continue;
      const start = GROUP_START_BY_GROUP[g];
      const len = GROUP_LEN_BY_GROUP[g];
      for (let t = 0; t < len; t++) {
        result[GROUP_STONES_FLAT[start + t]] = plaColor;
      }
    }
    for (let i = 0; i < numRegions; i++) {
      const headPos = REGION_HEADS[i];
      let shouldMark = NUM_INTERNAL_SPACES_MAX2[i] <= 1 && !BORDERS_NONPASSALIVE_BY_HEADPOS[headPos] && atLeastOnePla;
      shouldMark = shouldMark || safeBigTerritories && !CONTAINS_OPP[i] && !BORDERS_NONPASSALIVE_BY_HEADPOS[headPos] && atLeastOnePla;
      if (shouldMark) {
        let cur = headPos;
        do {
          result[cur] = plaColor;
          cur = NEXT_EMPTY_OR_OPP[cur];
        } while (cur !== headPos);
      } else {
        const shouldMarkIfEmpty = unsafeBigTerritories && !CONTAINS_OPP[i] && atLeastOnePla;
        if (shouldMarkIfEmpty) {
          let cur = headPos;
          do {
            if (result[cur] === EMPTY) result[cur] = plaColor;
            cur = NEXT_EMPTY_OR_OPP[cur];
          } while (cur !== headPos);
        }
      }
    }
  }
  function computeAreaMapV7KataGo(stones, isMultiStoneSuicideLegal = false) {
    return computeAreaMapV7KataGoInto(stones, new Uint8Array(BOARD_AREA), isMultiStoneSuicideLegal);
  }
  function computeAreaMapV7KataGoInto(stones, out, isMultiStoneSuicideLegal = false) {
    if (out.length !== BOARD_AREA) throw new Error(`computeAreaMapV7KataGoInto: expected out length ${BOARD_AREA}, got ${out.length}`);
    out.fill(EMPTY);
    const numGroups = buildGroups(stones);
    calculateAreaForPla({
      stones,
      numGroups,
      plaColor: BLACK,
      safeBigTerritories: true,
      unsafeBigTerritories: true,
      isMultiStoneSuicideLegal,
      result: out
    });
    calculateAreaForPla({
      stones,
      numGroups,
      plaColor: WHITE,
      safeBigTerritories: true,
      unsafeBigTerritories: true,
      isMultiStoneSuicideLegal,
      result: out
    });
    for (let p = 0; p < BOARD_AREA; p++) {
      if (out[p] === EMPTY) out[p] = stones[p];
    }
    return out;
  }
  function groupLibertyCount(stones, p) {
    const color = stones[p];
    if (color === EMPTY) return 0;
    return collectGroupAndLiberties(stones, p, color, 2).liberties;
  }
  var INDEPENDENT_LIFE_SEKI = new Uint8Array(BOARD_AREA);
  var INDEPENDENT_LIFE_QUEUE = new Int16Array(BOARD_AREA);
  var INDEPENDENT_LIFE_BASIC = new Uint8Array(BOARD_AREA);
  function computeIndependentLifeAreaInto(stones, out, options = {}) {
    if (out.length !== BOARD_AREA) {
      throw new Error(`computeIndependentLifeAreaInto: expected out length ${BOARD_AREA}, got ${out.length}`);
    }
    if (INDEPENDENT_LIFE_BASIC.length !== BOARD_AREA) INDEPENDENT_LIFE_BASIC = new Uint8Array(BOARD_AREA);
    const basicArea = INDEPENDENT_LIFE_BASIC;
    computeAreaMapV7KataGoInto(stones, basicArea, options.isMultiStoneSuicideLegal ?? false);
    out.fill(EMPTY);
    const seki = INDEPENDENT_LIFE_SEKI.subarray(0, BOARD_AREA);
    seki.fill(0);
    const queue = INDEPENDENT_LIFE_QUEUE;
    for (let p = 0; p < BOARD_AREA; p++) {
      const owner = basicArea[p];
      if (owner === EMPTY || seki[p]) continue;
      let isSeki = false;
      if (stones[p] === owner && groupLibertyCount(stones, p) === 1) isSeki = true;
      if (!isSeki) {
        const nStart = NEIGHBOR_START[p];
        const nCount = NEIGHBOR_COUNT[p];
        for (let i = 0; i < nCount; i++) {
          const n = NEIGHBORS[nStart + i];
          if (stones[n] === EMPTY && basicArea[n] === EMPTY) {
            isSeki = true;
            break;
          }
        }
      }
      if (!isSeki) continue;
      let head = 0;
      let tail = 0;
      seki[p] = 1;
      queue[tail++] = p;
      while (head !== tail) {
        const next = queue[head++];
        const nStart = NEIGHBOR_START[next];
        const nCount = NEIGHBOR_COUNT[next];
        for (let i = 0; i < nCount; i++) {
          const adj = NEIGHBORS[nStart + i];
          if (basicArea[adj] === owner && !seki[adj]) {
            seki[adj] = 1;
            queue[tail++] = adj;
          }
        }
      }
    }
    let whiteMinusBlack = 0;
    for (let p = 0; p < BOARD_AREA; p++) {
      const owner = basicArea[p];
      if (owner === EMPTY || seki[p] || out[p] === owner) continue;
      whiteMinusBlack += owner === WHITE ? 1 : -1;
      out[p] = owner;
      let head = 0;
      let tail = 0;
      queue[tail++] = p;
      while (head !== tail) {
        const next = queue[head++];
        const nStart = NEIGHBOR_START[next];
        const nCount = NEIGHBOR_COUNT[next];
        for (let i = 0; i < nCount; i++) {
          const adj = NEIGHBORS[nStart + i];
          if (basicArea[adj] === owner && out[adj] !== owner) {
            out[adj] = owner;
            queue[tail++] = adj;
          }
        }
      }
    }
    if (options.keepTerritories) {
      for (let p = 0; p < BOARD_AREA; p++) {
        const owner = basicArea[p];
        if (owner === EMPTY || owner === stones[p]) continue;
        let adjChainInAtari = false;
        if (options.excludeTerritoryAdjacentToAtari && stones[p] === EMPTY) {
          const nStart = NEIGHBOR_START[p];
          const nCount = NEIGHBOR_COUNT[p];
          for (let i = 0; i < nCount; i++) {
            const adj = NEIGHBORS[nStart + i];
            if (stones[adj] === owner && groupLibertyCount(stones, adj) === 1) {
              adjChainInAtari = true;
              break;
            }
          }
        }
        if (!adjChainInAtari) out[p] = owner;
      }
    }
    if (options.keepStones) {
      for (let p = 0; p < BOARD_AREA; p++) {
        const owner = basicArea[p];
        if (owner !== EMPTY && owner === stones[p]) out[p] = owner;
      }
    }
    return { whiteMinusBlackIndependentLifeRegionCount: whiteMinusBlack };
  }
  function computeIndependentLifeArea(stones, options = {}) {
    const area = new Uint8Array(BOARD_AREA);
    const { whiteMinusBlackIndependentLifeRegionCount } = computeIndependentLifeAreaInto(stones, area, options);
    return { area, whiteMinusBlackIndependentLifeRegionCount };
  }
  var LADDER_STACK_SIZE = BOARD_AREA * 3 / 2 + 2 | 0;
  var LADDER_BUF_SIZE = 8192;
  var LADDER_SEARCH_NODE_BUDGET = 25e3;
  var LADDER_SCRATCH = {
    bufMoves: new Int16Array(LADDER_BUF_SIZE),
    moveListStarts: new Int32Array(LADDER_STACK_SIZE),
    moveListLens: new Int32Array(LADDER_STACK_SIZE),
    moveListCur: new Int32Array(LADDER_STACK_SIZE),
    recordMoves: new Int16Array(LADDER_STACK_SIZE),
    recordPlayers: new Uint8Array(LADDER_STACK_SIZE),
    recordKoPointBefore: new Int16Array(LADDER_STACK_SIZE),
    recordCaptureStart: new Int32Array(LADDER_STACK_SIZE),
    tmpKoPointBefore: new Int16Array(1),
    tmpCaptureStart: new Int32Array(1),
    captureStack: []
  };
  var LADDER_GROUP_SEEN = new Int32Array(BOARD_AREA);
  var ladderGroupSeenStamp = 0;
  var LADDER_OPP_GROUP_SEEN = new Int32Array(BOARD_AREA);
  var ladderOppGroupSeenStamp = 0;
  var LADDER_GROUP_COPY = new Int16Array(BOARD_AREA);
  var LADDER_CONNECT_GROUP_SEEN = new Int32Array(BOARD_AREA);
  var ladderConnectGroupSeenStamp = 0;
  var LADDER_CAPTURED = new Int32Array(BOARD_AREA);
  var ladderCapturedStamp = 0;
  function isAdjacent(a, b) {
    if (a === b) return false;
    const d = a - b;
    if (d === 1 || d === -1) return (a / BOARD_SIZE | 0) === (b / BOARD_SIZE | 0);
    return d === BOARD_SIZE || d === -BOARD_SIZE;
  }
  function getNumImmediateLiberties(stones, pos) {
    let num = 0;
    const nStart = NEIGHBOR_START[pos];
    const nCount = NEIGHBOR_COUNT[pos];
    for (let i = 0; i < nCount; i++) {
      const n = NEIGHBORS[nStart + i];
      if (stones[n] === EMPTY) num++;
    }
    return num;
  }
  function findLibertiesIntoBuf(stones, start, color, buf, bufIdx, max) {
    bfsStamp++;
    const stamp = bfsStamp;
    let stackLen = 0;
    let groupLen = 0;
    let liberties = 0;
    VISITED[start] = stamp;
    STACK_BUF[stackLen++] = start;
    while (stackLen > 0) {
      const p = STACK_BUF[--stackLen];
      GROUP_BUF[groupLen++] = p;
      const nStart = NEIGHBOR_START[p];
      const nCount = NEIGHBOR_COUNT[p];
      for (let i = 0; i < nCount; i++) {
        const n = NEIGHBORS[nStart + i];
        const c = stones[n];
        if (c === EMPTY) {
          if (liberties < max && LIB_VISITED[n] !== stamp) {
            LIB_VISITED[n] = stamp;
            buf[bufIdx + liberties] = n;
            liberties++;
          }
        } else if (c === color) {
          if (VISITED[n] !== stamp) {
            VISITED[n] = stamp;
            STACK_BUF[stackLen++] = n;
          }
        }
      }
    }
    return liberties;
  }
  function getNumLibertiesCapped(stones, loc, cap) {
    const c = stones[loc];
    if (c === EMPTY) return 0;
    return collectGroupAndLiberties(stones, loc, c, cap).liberties;
  }
  function wouldBeKoCapture(stones, loc, pla) {
    if (stones[loc] !== EMPTY) return false;
    const opp = opponentOf(pla);
    let oppCapturableLoc = -1;
    const nStart = NEIGHBOR_START[loc];
    const nCount = NEIGHBOR_COUNT[loc];
    if (nCount < 4) {
    }
    for (let i = 0; i < nCount; i++) {
      const adj = NEIGHBORS[nStart + i];
      const c = stones[adj];
      if (c !== opp) return false;
      if (getNumLibertiesCapped(stones, adj, 2) === 1) {
        if (oppCapturableLoc !== -1) return false;
        oppCapturableLoc = adj;
      }
    }
    if (oppCapturableLoc === -1) return false;
    const oppGroup = collectGroupAndLiberties(stones, oppCapturableLoc, opp, 2);
    if (oppGroup.liberties !== 1) return false;
    return oppGroup.groupLen === 1;
  }
  function hasLibertyGainingCaptures(stones, loc) {
    const pla = stones[loc];
    if (pla === EMPTY) return false;
    const opp = opponentOf(pla);
    const g = collectGroupAndLiberties(stones, loc, pla, 2);
    for (let i = 0; i < g.groupLen; i++) LADDER_GROUP_COPY[i] = GROUP_BUF[i];
    for (let i = 0; i < g.groupLen; i++) {
      const p = LADDER_GROUP_COPY[i];
      const nStart = NEIGHBOR_START[p];
      const nCount = NEIGHBOR_COUNT[p];
      for (let j = 0; j < nCount; j++) {
        const adj = NEIGHBORS[nStart + j];
        if (stones[adj] !== opp) continue;
        if (getNumLibertiesCapped(stones, adj, 2) === 1) return true;
      }
    }
    return false;
  }
  function countHeuristicConnectionLibertiesX2(stones, loc, pla) {
    let numLibsX2 = 0;
    const nStart = NEIGHBOR_START[loc];
    const nCount = NEIGHBOR_COUNT[loc];
    for (let i = 0; i < nCount; i++) {
      const adj = NEIGHBORS[nStart + i];
      if (stones[adj] !== pla) continue;
      const libs = getNumLibertiesCapped(stones, adj, 20);
      if (libs > 1) numLibsX2 += libs * 2 - 3;
    }
    return numLibsX2;
  }
  function getBoundNumLibertiesAfterPlay(stones, loc, pla) {
    const opp = opponentOf(pla);
    let numImmediateLibs = 0;
    let numCaps = 0;
    let potentialLibsFromCaps = 0;
    let numConnectionLibs = 0;
    let maxConnectionLibs = 0;
    const nStart = NEIGHBOR_START[loc];
    const nCount = NEIGHBOR_COUNT[loc];
    for (let i = 0; i < nCount; i++) {
      const adj = NEIGHBORS[nStart + i];
      const c = stones[adj];
      if (c === EMPTY) {
        numImmediateLibs++;
      } else if (c === opp) {
        const capInfo = collectGroupAndLiberties(stones, adj, opp, 2);
        if (capInfo.liberties === 1) {
          numCaps++;
          potentialLibsFromCaps += capInfo.groupLen;
        }
      } else if (c === pla) {
        const libs = getNumLibertiesCapped(stones, adj, 20);
        const connLibs = libs - 1;
        numConnectionLibs += connLibs;
        if (connLibs > maxConnectionLibs) maxConnectionLibs = connLibs;
      }
    }
    const lowerBound = numCaps + (maxConnectionLibs > numImmediateLibs ? maxConnectionLibs : numImmediateLibs);
    const upperBound = numImmediateLibs + potentialLibsFromCaps + numConnectionLibs;
    return { lowerBound, upperBound };
  }
  function getNumLibertiesAfterPlay(stones, loc, pla, max) {
    if (stones[loc] !== EMPTY) return 0;
    const opp = opponentOf(pla);
    ladderCapturedStamp++;
    const capStamp = ladderCapturedStamp;
    const libs = new Int16Array(16);
    let numLibs = 0;
    const addLib = (p) => {
      for (let i = 0; i < numLibs; i++) if (libs[i] === p) return false;
      libs[numLibs++] = p;
      return true;
    };
    const nStart = NEIGHBOR_START[loc];
    const nCount = NEIGHBOR_COUNT[loc];
    for (let i = 0; i < nCount; i++) {
      const adj = NEIGHBORS[nStart + i];
      const c = stones[adj];
      if (c === EMPTY) {
        addLib(adj);
        if (numLibs >= max) return max;
      } else if (c === opp) {
        const oppInfo = collectGroupAndLiberties(stones, adj, opp, 2);
        if (oppInfo.liberties === 1) {
          addLib(adj);
          if (numLibs >= max) return max;
          for (let j = 0; j < oppInfo.groupLen; j++) LADDER_CAPTURED[GROUP_BUF[j]] = capStamp;
        }
      }
    }
    ladderConnectGroupSeenStamp++;
    const seenStamp = ladderConnectGroupSeenStamp;
    const wouldBeEmpty = (p) => {
      const c = stones[p];
      if (c === EMPTY) return true;
      return c === opp && LADDER_CAPTURED[p] === capStamp;
    };
    for (let i = 0; i < nCount; i++) {
      const adj = NEIGHBORS[nStart + i];
      if (stones[adj] !== pla) continue;
      if (LADDER_CONNECT_GROUP_SEEN[adj] === seenStamp) continue;
      const g = collectGroupAndLiberties(stones, adj, pla, max);
      for (let j = 0; j < g.groupLen; j++) LADDER_CONNECT_GROUP_SEEN[GROUP_BUF[j]] = seenStamp;
      for (let j = 0; j < g.groupLen; j++) {
        const cur = GROUP_BUF[j];
        const cs = NEIGHBOR_START[cur];
        const cc = NEIGHBOR_COUNT[cur];
        for (let k = 0; k < cc; k++) {
          const possibleLib = NEIGHBORS[cs + k];
          if (possibleLib === loc) continue;
          if (!wouldBeEmpty(possibleLib)) continue;
          addLib(possibleLib);
          if (numLibs >= max) return max;
        }
      }
    }
    return numLibs;
  }
  function findLibertyGainingCaptures(stones, loc, buf, bufStart) {
    const pla = stones[loc];
    if (pla === EMPTY) return 0;
    const opp = opponentOf(pla);
    ladderOppGroupSeenStamp++;
    const seenStamp = ladderOppGroupSeenStamp;
    const g = collectGroupAndLiberties(stones, loc, pla, 2);
    for (let i = 0; i < g.groupLen; i++) LADDER_GROUP_COPY[i] = GROUP_BUF[i];
    let numFound = 0;
    for (let i = 0; i < g.groupLen; i++) {
      const p = LADDER_GROUP_COPY[i];
      const nStart = NEIGHBOR_START[p];
      const nCount = NEIGHBOR_COUNT[p];
      for (let j = 0; j < nCount; j++) {
        const adj = NEIGHBORS[nStart + j];
        if (stones[adj] !== opp) continue;
        if (LADDER_OPP_GROUP_SEEN[adj] === seenStamp) continue;
        const libCount = findLibertiesIntoBuf(stones, adj, opp, buf, bufStart + numFound, 2);
        const groupLen = collectGroupAndLiberties(stones, adj, opp, 2).groupLen;
        for (let k = 0; k < groupLen; k++) LADDER_OPP_GROUP_SEEN[GROUP_BUF[k]] = seenStamp;
        if (libCount === 1) {
          numFound += 1;
          if (bufStart + numFound >= buf.length) return numFound;
        }
      }
    }
    return numFound;
  }
  function undoMoveRaw(pos, move, player, koPointBefore, captureStart, captureStack) {
    const captureEnd = captureStack.length;
    const opp = opponentOf(player);
    if (move !== PASS_MOVE) pos.stones[move] = EMPTY;
    for (let i = captureStart; i < captureEnd; i++) {
      const p = captureStack[i];
      pos.stones[p] = opp;
    }
    captureStack.length = captureStart;
    pos.koPoint = koPointBefore;
  }
  function tryPlayMoveNoThrow(pos, move, player, captureStack, koPointBeforeOut, captureStartOut, recordIdx) {
    const koPointBefore = pos.koPoint;
    const captureStart = captureStack.length;
    koPointBeforeOut[recordIdx] = koPointBefore;
    captureStartOut[recordIdx] = captureStart;
    if (move === PASS_MOVE) {
      pos.koPoint = -1;
      return true;
    }
    if (move < 0 || move >= BOARD_AREA) return false;
    if (pos.stones[move] !== EMPTY) return false;
    if (pos.koPoint === move) return false;
    const opp = opponentOf(player);
    pos.stones[move] = player;
    let totalCaptured = 0;
    let capturedSinglePos = -1;
    processedStamp++;
    const pStamp = processedStamp;
    const mStart = NEIGHBOR_START[move];
    const mCount = NEIGHBOR_COUNT[move];
    for (let i = 0; i < mCount; i++) {
      const n = NEIGHBORS[mStart + i];
      if (pos.stones[n] !== opp) continue;
      if (PROCESSED_GROUP[n] === pStamp) continue;
      const { groupLen, liberties } = collectGroupAndLiberties(pos.stones, n, opp, 1);
      for (let j = 0; j < groupLen; j++) PROCESSED_GROUP[GROUP_BUF[j]] = pStamp;
      if (liberties !== 0) continue;
      for (let j = 0; j < groupLen; j++) {
        const gp = GROUP_BUF[j];
        pos.stones[gp] = EMPTY;
        captureStack.push(gp);
      }
      totalCaptured += groupLen;
      if (totalCaptured === 1 && groupLen === 1) capturedSinglePos = GROUP_BUF[0];
      if (totalCaptured > 1) capturedSinglePos = -1;
    }
    const selfGroup = collectGroupAndLiberties(pos.stones, move, player, 2);
    if (selfGroup.liberties === 0) {
      undoMoveRaw(pos, move, player, koPointBefore, captureStart, captureStack);
      return false;
    }
    if (totalCaptured === 1 && capturedSinglePos >= 0 && selfGroup.groupLen === 1 && selfGroup.liberties === 1) {
      pos.koPoint = capturedSinglePos;
    } else {
      pos.koPoint = -1;
    }
    return true;
  }
  function searchIsLadderCaptured(pos, loc, defenderFirst, scratch2) {
    if (loc < 0 || loc >= BOARD_AREA) return false;
    const c = pos.stones[loc];
    if (c !== BLACK && c !== WHITE) return false;
    const libs0 = getNumLibertiesCapped(pos.stones, loc, 3);
    if (libs0 > 2 || defenderFirst && libs0 > 1) return false;
    const pla = c;
    const opp = opponentOf(pla);
    const koSaved = pos.koPoint;
    if (defenderFirst) pos.koPoint = -1;
    const { bufMoves, moveListStarts, moveListLens, moveListCur, recordMoves, recordPlayers, recordKoPointBefore, recordCaptureStart, captureStack } = scratch2;
    const stackSize = LADDER_STACK_SIZE;
    let stackIdx = 0;
    let searchNodeCount = 0;
    moveListCur[0] = -1;
    moveListStarts[0] = 0;
    moveListLens[0] = 0;
    let returnValue = false;
    let returnedFromDeeper = false;
    while (true) {
      if (stackIdx <= -1) {
        pos.koPoint = koSaved;
        return returnValue;
      }
      if (stackIdx >= stackSize - 1) {
        returnValue = true;
        returnedFromDeeper = true;
        stackIdx--;
        continue;
      }
      if (searchNodeCount >= LADDER_SEARCH_NODE_BUDGET) {
        for (let i = stackIdx - 1; i >= 0; i--) {
          undoMoveRaw(pos, recordMoves[i], recordPlayers[i], recordKoPointBefore[i], recordCaptureStart[i], captureStack);
        }
        pos.koPoint = koSaved;
        return false;
      }
      const isDefender = defenderFirst && stackIdx % 2 === 0 || !defenderFirst && stackIdx % 2 === 1;
      if (moveListCur[stackIdx] === -1) {
        const libs = getNumLibertiesCapped(pos.stones, loc, 3);
        if (!isDefender && libs <= 1) {
          returnValue = true;
          returnedFromDeeper = true;
          stackIdx--;
          continue;
        }
        if (!isDefender && libs >= 3) {
          returnValue = false;
          returnedFromDeeper = true;
          stackIdx--;
          continue;
        }
        if (isDefender && libs >= 2) {
          returnValue = false;
          returnedFromDeeper = true;
          stackIdx--;
          continue;
        }
        if (isDefender && pos.koPoint !== -1) {
          returnValue = false;
          returnedFromDeeper = true;
          stackIdx--;
          continue;
        }
        const start = moveListStarts[stackIdx];
        let moveListLen = 0;
        if (isDefender) {
          moveListLen = findLibertyGainingCaptures(pos.stones, loc, bufMoves, start);
          moveListLen += findLibertiesIntoBuf(pos.stones, loc, pla, bufMoves, start + moveListLen, 1);
          if (moveListLen <= 0) {
            returnValue = true;
            returnedFromDeeper = true;
            stackIdx--;
            continue;
          }
          const lastMove = bufMoves[start + moveListLen - 1];
          const bounds = getBoundNumLibertiesAfterPlay(pos.stones, lastMove, pla);
          if (bounds.lowerBound >= 3) {
            returnValue = false;
            returnedFromDeeper = true;
            stackIdx--;
            continue;
          }
          if (moveListLen === 1 && bounds.upperBound <= 1) {
            returnValue = true;
            returnedFromDeeper = true;
            stackIdx--;
            continue;
          }
        } else {
          moveListLen += findLibertiesIntoBuf(pos.stones, loc, pla, bufMoves, start, 2);
          if (moveListLen !== 2) {
            returnValue = false;
            returnedFromDeeper = true;
            stackIdx--;
            continue;
          }
          let libsA = getNumImmediateLiberties(pos.stones, bufMoves[start]);
          let libsB = getNumImmediateLiberties(pos.stones, bufMoves[start + 1]);
          if (libsA === 0 && libsB === 0 && wouldBeKoCapture(pos.stones, bufMoves[start], opp) && wouldBeKoCapture(pos.stones, bufMoves[start + 1], opp)) {
            if (getNumLibertiesAfterPlay(pos.stones, bufMoves[start], pla, 3) <= 2 && getNumLibertiesAfterPlay(pos.stones, bufMoves[start + 1], pla, 3) <= 2) {
              if (!hasLibertyGainingCaptures(pos.stones, loc)) {
                returnValue = true;
                returnedFromDeeper = true;
                stackIdx--;
                continue;
              }
            }
          }
          if (!isAdjacent(bufMoves[start], bufMoves[start + 1])) {
            if (libsA >= 3 && libsB >= 3) {
              returnValue = false;
              returnedFromDeeper = true;
              stackIdx--;
              continue;
            } else if (libsA >= 3) {
              moveListLen = 1;
            } else if (libsB >= 3) {
              bufMoves[start] = bufMoves[start + 1];
              moveListLen = 1;
            }
          }
          if (moveListLen > 1) {
            libsA = libsA * 2 + countHeuristicConnectionLibertiesX2(pos.stones, bufMoves[start], pla);
            libsB = libsB * 2 + countHeuristicConnectionLibertiesX2(pos.stones, bufMoves[start + 1], pla);
            if (libsB > libsA) {
              const tmp = bufMoves[start];
              bufMoves[start] = bufMoves[start + 1];
              bufMoves[start + 1] = tmp;
            }
          }
        }
        moveListLens[stackIdx] = moveListLen;
        moveListCur[stackIdx] = 0;
      } else {
        if (returnedFromDeeper) {
          undoMoveRaw(
            pos,
            recordMoves[stackIdx],
            recordPlayers[stackIdx],
            recordKoPointBefore[stackIdx],
            recordCaptureStart[stackIdx],
            captureStack
          );
        }
        if (isDefender && !returnValue) {
          returnedFromDeeper = true;
          stackIdx--;
          continue;
        }
        if (!isDefender && returnValue) {
          returnedFromDeeper = true;
          stackIdx--;
          continue;
        }
        moveListCur[stackIdx] = moveListCur[stackIdx] + 1 | 0;
      }
      if (moveListCur[stackIdx] >= moveListLens[stackIdx]) {
        returnValue = isDefender;
        returnedFromDeeper = true;
        stackIdx--;
        continue;
      }
      const move = bufMoves[moveListStarts[stackIdx] + moveListCur[stackIdx]];
      const p = isDefender ? pla : opp;
      recordMoves[stackIdx] = move;
      recordPlayers[stackIdx] = p;
      if (!tryPlayMoveNoThrow(pos, move, p, captureStack, recordKoPointBefore, recordCaptureStart, stackIdx)) {
        returnValue = isDefender;
        returnedFromDeeper = false;
        continue;
      }
      searchNodeCount++;
      stackIdx++;
      moveListCur[stackIdx] = -1;
      moveListStarts[stackIdx] = moveListStarts[stackIdx - 1] + moveListLens[stackIdx - 1];
      moveListLens[stackIdx] = 0;
    }
  }
  function searchIsLadderCapturedAttackerFirst2Libs(pos, loc, scratch2, outWorkingMoves) {
    if (loc < 0 || loc >= BOARD_AREA) return false;
    const c = pos.stones[loc];
    if (c !== BLACK && c !== WHITE) return false;
    if (getNumLibertiesCapped(pos.stones, loc, 3) !== 2) return false;
    const pla = c;
    const opp = opponentOf(pla);
    const tmpLibs = new Int16Array(2);
    const libCount = findLibertiesIntoBuf(pos.stones, loc, pla, tmpLibs, 0, 2);
    if (libCount !== 2) return false;
    const move0 = tmpLibs[0];
    const move1 = tmpLibs[1];
    let move0Works = false;
    let move1Works = false;
    outWorkingMoves.length = 0;
    scratch2.captureStack.length = 0;
    if (tryPlayMoveNoThrow(pos, move0, opp, scratch2.captureStack, scratch2.tmpKoPointBefore, scratch2.tmpCaptureStart, 0)) {
      move0Works = searchIsLadderCaptured(pos, loc, true, scratch2);
      undoMoveRaw(pos, move0, opp, scratch2.tmpKoPointBefore[0], scratch2.tmpCaptureStart[0], scratch2.captureStack);
    }
    if (tryPlayMoveNoThrow(pos, move1, opp, scratch2.captureStack, scratch2.tmpKoPointBefore, scratch2.tmpCaptureStart, 0)) {
      move1Works = searchIsLadderCaptured(pos, loc, true, scratch2);
      undoMoveRaw(pos, move1, opp, scratch2.tmpKoPointBefore[0], scratch2.tmpCaptureStart[0], scratch2.captureStack);
    }
    if (move0Works || move1Works) {
      if (move0Works) outWorkingMoves.push(move0);
      if (move1Works) outWorkingMoves.push(move1);
      return true;
    }
    return false;
  }
  var LADDER_FEATURES_SCRATCH_V7 = {
    copyPos: { stones: new Uint8Array(BOARD_AREA), koPoint: -1 },
    groupStones: new Int16Array(BOARD_AREA),
    workingMoves: []
  };
  function computeLadderFeaturesV7KataGoInto(args) {
    const { stones, koPoint, currentPlayer, outLadderedStones, outLadderWorkingMoves } = args;
    outLadderedStones.fill(0);
    outLadderWorkingMoves.fill(0);
    const opp = opponentOf(currentPlayer);
    ladderGroupSeenStamp++;
    const seenStamp = ladderGroupSeenStamp;
    const copyPos = LADDER_FEATURES_SCRATCH_V7.copyPos;
    const groupStones = LADDER_FEATURES_SCRATCH_V7.groupStones;
    const workingMoves = LADDER_FEATURES_SCRATCH_V7.workingMoves;
    for (let p = 0; p < BOARD_AREA; p++) {
      const c = stones[p];
      if (c === EMPTY) continue;
      if (LADDER_GROUP_SEEN[p] === seenStamp) continue;
      const g = collectGroupAndLiberties(stones, p, c, 3);
      for (let i = 0; i < g.groupLen; i++) LADDER_GROUP_SEEN[GROUP_BUF[i]] = seenStamp;
      if (g.liberties !== 1 && g.liberties !== 2) continue;
      groupStones.set(GROUP_BUF.subarray(0, g.groupLen));
      copyPos.stones.set(stones);
      copyPos.koPoint = koPoint;
      LADDER_SCRATCH.captureStack.length = 0;
      let laddered = false;
      workingMoves.length = 0;
      if (g.liberties === 1) {
        laddered = searchIsLadderCaptured(copyPos, p, true, LADDER_SCRATCH);
      } else {
        laddered = searchIsLadderCapturedAttackerFirst2Libs(copyPos, p, LADDER_SCRATCH, workingMoves);
      }
      if (!laddered) continue;
      for (let i = 0; i < g.groupLen; i++) outLadderedStones[groupStones[i]] = 1;
      if (g.liberties === 2 && c === opp && workingMoves.length > 0) {
        for (let i = 0; i < workingMoves.length; i++) outLadderWorkingMoves[workingMoves[i]] = 1;
      }
    }
  }
  function computeLadderedStonesV7KataGoInto(args) {
    const { stones, koPoint, outLadderedStones } = args;
    outLadderedStones.fill(0);
    ladderGroupSeenStamp++;
    const seenStamp = ladderGroupSeenStamp;
    const copyPos = LADDER_FEATURES_SCRATCH_V7.copyPos;
    const groupStones = LADDER_FEATURES_SCRATCH_V7.groupStones;
    const workingMoves = LADDER_FEATURES_SCRATCH_V7.workingMoves;
    for (let p = 0; p < BOARD_AREA; p++) {
      const c = stones[p];
      if (c === EMPTY) continue;
      if (LADDER_GROUP_SEEN[p] === seenStamp) continue;
      const g = collectGroupAndLiberties(stones, p, c, 3);
      for (let i = 0; i < g.groupLen; i++) LADDER_GROUP_SEEN[GROUP_BUF[i]] = seenStamp;
      if (g.liberties !== 1 && g.liberties !== 2) continue;
      groupStones.set(GROUP_BUF.subarray(0, g.groupLen));
      copyPos.stones.set(stones);
      copyPos.koPoint = koPoint;
      LADDER_SCRATCH.captureStack.length = 0;
      workingMoves.length = 0;
      let ladderedGroup = false;
      if (g.liberties === 1) ladderedGroup = searchIsLadderCaptured(copyPos, p, true, LADDER_SCRATCH);
      else ladderedGroup = searchIsLadderCapturedAttackerFirst2Libs(copyPos, p, LADDER_SCRATCH, workingMoves);
      if (!ladderedGroup) continue;
      for (let i = 0; i < g.groupLen; i++) outLadderedStones[groupStones[i]] = 1;
    }
  }
  initBoardArrays(BOARD_SIZE);

  // web-katrain/src/utils/goRules.ts
  var presets = {
    japanese: {
      id: "japanese",
      label: "Japanese",
      summary: "Territory scoring, seki tax, simple ko.",
      scoring: "territory",
      ko: "simple",
      tax: "seki",
      multiStoneSuicideLegal: false,
      hasButton: false,
      friendlyPassOk: false,
      handicapBonus: "zero",
      defaultKomi: 6.5,
      sgf: "Japanese"
    },
    korean: {
      id: "korean",
      label: "Korean",
      summary: "Same as Japanese: territory scoring, seki tax, simple ko.",
      scoring: "territory",
      ko: "simple",
      tax: "seki",
      multiStoneSuicideLegal: false,
      hasButton: false,
      friendlyPassOk: false,
      handicapBonus: "zero",
      defaultKomi: 6.5,
      sgf: "Korean"
    },
    chinese: {
      id: "chinese",
      label: "Chinese",
      summary: "Area scoring, simple ko, White gets a point per handicap stone.",
      scoring: "area",
      ko: "simple",
      tax: "none",
      multiStoneSuicideLegal: false,
      hasButton: false,
      friendlyPassOk: true,
      handicapBonus: "n",
      defaultKomi: 7.5,
      sgf: "Chinese"
    },
    aga: {
      id: "aga",
      label: "AGA",
      summary: "Area scoring, situational superko, White gets N\u22121 for handicap.",
      scoring: "area",
      ko: "situational",
      tax: "none",
      multiStoneSuicideLegal: false,
      hasButton: false,
      friendlyPassOk: true,
      handicapBonus: "n-minus-one",
      defaultKomi: 7.5,
      sgf: "AGA"
    },
    "new-zealand": {
      id: "new-zealand",
      label: "New Zealand",
      summary: "Area scoring, situational superko, suicide is legal.",
      scoring: "area",
      ko: "situational",
      tax: "none",
      multiStoneSuicideLegal: true,
      hasButton: false,
      friendlyPassOk: true,
      handicapBonus: "zero",
      defaultKomi: 7,
      sgf: "New Zealand"
    },
    "stone-scoring": {
      id: "stone-scoring",
      label: "Ancient Chinese",
      summary: "Area scoring with a two-point tax per living group (stone scoring).",
      scoring: "area",
      ko: "simple",
      tax: "all",
      multiStoneSuicideLegal: false,
      hasButton: false,
      friendlyPassOk: true,
      handicapBonus: "zero",
      defaultKomi: 7.5,
      sgf: "Stone Scoring"
    },
    "tromp-taylor": {
      id: "tromp-taylor",
      label: "Tromp-Taylor",
      summary: "Area scoring, positional superko, suicide is legal.",
      scoring: "area",
      ko: "positional",
      tax: "none",
      multiStoneSuicideLegal: true,
      hasButton: false,
      friendlyPassOk: false,
      handicapBonus: "zero",
      defaultKomi: 7.5,
      sgf: "Tromp-Taylor"
    }
  };
  var RULES = {
    ...presets,
    "chinese-ogs": {
      ...presets.chinese,
      id: "chinese-ogs",
      label: "Chinese (OGS / KGS)",
      sgf: "Chinese-OGS",
      ko: "positional",
      summary: "Chinese scoring with positional superko."
    },
    "ancient-territory": {
      ...presets.japanese,
      id: "ancient-territory",
      label: "Ancient territory",
      sgf: "Ancient-Territory",
      tax: "all",
      summary: "Territory scoring with a two-point tax per living group."
    },
    "aga-button": {
      ...presets.aga,
      id: "aga-button",
      label: "AGA button",
      sgf: "AGA-Button",
      hasButton: true,
      defaultKomi: 7,
      summary: "The first pass earns half a point. Two more passes end play."
    },
    ing: {
      ...presets["tromp-taylor"],
      id: "ing",
      label: "Ing / GOE",
      sgf: "Ing",
      friendlyPassOk: true,
      summary: "Area scoring, positional superko, multi-stone suicide and friendly pass."
    }
  };
  var RULES_OPTIONS = [
    RULES.japanese,
    RULES.chinese,
    RULES.korean,
    RULES.aga,
    RULES["new-zealand"],
    RULES["tromp-taylor"],
    RULES["stone-scoring"],
    RULES["chinese-ogs"],
    RULES["ancient-territory"],
    RULES["aga-button"],
    RULES.ing
  ];
  var rulesOf = (rules) => RULES[rules] ?? RULES.japanese;
  var isAreaScoring = (rules) => rulesOf(rules).scoring === "area";
  var isSuicideLegal = (rules) => rulesOf(rules).multiStoneSuicideLegal;
  var areaFeatureModeForRules = (rules) => {
    const def = rulesOf(rules);
    if (def.scoring !== "area") return "none";
    return def.tax === "none" ? "pass-alive" : "independent-life";
  };

  // web-katrain/src/utils/territoryBalance.ts
  function stoneBalance(board) {
    let balance = 0;
    for (const row of board) for (const stone of row) {
      if (stone) balance += stone === "black" ? 1 : -1;
    }
    return balance;
  }
  function inputBalance(position) {
    if (isAreaScoring(position.rules)) return 0;
    if (position.territoryBalance !== void 0) return position.territoryBalance;
    if (!position.moveHistory.length) return stoneBalance(position.board);
    let balance = 0;
    for (const move of position.moveHistory) {
      if (move.x >= 0 && move.y >= 0) balance += move.player === "black" ? 1 : -1;
    }
    return balance;
  }

  // web-katrain/src/engine/katago/historyV7.ts
  function historyFeaturesV7(args) {
    const { recentMoves, currentPlayer } = args;
    const rules = rulesOf(args.rules);
    const last = recentMoves.length - 1;
    const buttonIndex = rules.hasButton ? recentMoves.findIndex((m) => m.move === PASS_MOVE) : -1;
    const afterPass = !(args.encorePhase && args.maxHistory === 0) && last !== buttonIndex && recentMoves[last]?.move === PASS_MOVE;
    const afterTwoPasses = (args.maxHistory ?? 5) >= 2 && afterPass && last - 1 !== buttonIndex && recentMoves[last - 1]?.move === PASS_MOVE;
    const passWouldEndGame = (rules.scoring === "area" || args.encorePhase === 2) && afterPass;
    let losingOrDraw = false;
    if (passWouldEndGame && args.enablePassingHacks && args.areaMap) {
      const own = currentPlayer === "black" ? 1 : 2;
      const opponent = 3 - own;
      let score = args.selfKomi ?? 0;
      for (const point of args.areaMap) score += point === own ? 1 : point === opponent ? -1 : 0;
      losingOrDraw = score <= 0;
    }
    const suppress = passWouldEndGame && (args.conservativePassAndIsRoot === true || rules.friendlyPassOk && !afterTwoPasses || losingOrDraw);
    if (suppress) return { turnsIncluded: 0, passWouldEndPhase: false };
    let cap = Math.max(0, Math.min(5, args.maxHistory ?? 5));
    for (let offset = 0; offset < cap && last - offset > 0; offset++) {
      if (last - offset - 1 !== buttonIndex && recentMoves[last - offset].move === PASS_MOVE && recentMoves[last - offset - 1].move === PASS_MOVE) {
        cap = Math.min(cap, offset + 1);
        break;
      }
    }
    let turnsIncluded = 0;
    let expected = currentPlayer === "black" ? "white" : "black";
    for (let offset = 0; offset < cap; offset++) {
      const move = recentMoves[last - offset];
      if (!move || move.player !== expected) break;
      turnsIncluded++;
      expected = expected === "black" ? "white" : "black";
    }
    return { turnsIncluded, passWouldEndPhase: afterPass };
  }

  // web-katrain/src/utils/superko.ts
  var positionalKey = (board) => {
    let key = `${board.length}:`;
    let packed = 0;
    let count = 0;
    for (const row of board) {
      for (const stone of row) {
        packed = packed * 3 + (stone === "black" ? 1 : stone === "white" ? 2 : 0);
        if (++count === 3) {
          key += String.fromCharCode(65 + packed);
          packed = 0;
          count = 0;
        }
      }
    }
    if (count > 0) key += String.fromCharCode(65 + packed * 3 ** (3 - count));
    return key;
  };
  var situationalKey = (board, playerToMove) => `${playerToMove[0]}|${positionalKey(board)}`;

  // web-katrain/src/engine/katago/superkoHistory.ts
  function stonesRepetitionKey(stones, player) {
    let key = `${player === BLACK ? "b" : "w"}|${BOARD_SIZE}:`;
    for (let p = 0; p < BOARD_AREA; p += 3) {
      key += String.fromCharCode(65 + stones[p] * 9 + (stones[p + 1] ?? 0) * 3 + (stones[p + 2] ?? 0));
    }
    return key;
  }
  function hashKey(key) {
    let h0 = 2166136261;
    let h1 = 2654435769;
    for (let i = 0; i < key.length; i++) {
      const c = key.charCodeAt(i);
      h0 = Math.imul(h0 ^ c, 16777619);
      h1 = Math.imul(h1 ^ c, 2246822507);
    }
    return [h0, h1];
  }
  var SuperkoHistory = class _SuperkoHistory {
    ko;
    base;
    path = /* @__PURE__ */ new Set();
    baseOccupied = new Uint8Array(BOARD_AREA);
    occupied = new Uint8Array(BOARD_AREA);
    baseHash = [0, 0];
    hash0 = 0;
    hash1 = 0;
    constructor(ko, history) {
      this.ko = ko;
      this.base = new Set(history.map((key) => this.normalize(key)));
      for (const key of this.base) {
        const [h0, h1] = hashKey(key);
        this.baseHash[0] ^= h0;
        this.baseHash[1] ^= h1;
        const boardKey = ko === "situational" ? key.slice(2) : key;
        const prefix = `${BOARD_SIZE}:`;
        if (!boardKey.startsWith(prefix) || boardKey.length !== prefix.length + Math.ceil(BOARD_AREA / 3)) {
          throw new Error("Repetition history has the wrong board size");
        }
        for (let p = 0; p < BOARD_AREA; p++) {
          const value = boardKey.charCodeAt(prefix.length + Math.floor(p / 3)) - 65;
          if (value < 0 || value > 26) throw new Error("Invalid repetition history encoding");
          if (Math.floor(value / 3 ** (2 - p % 3)) % 3 !== 0) this.baseOccupied[p] = 1;
        }
      }
      this.reset();
    }
    normalize(key) {
      if (!/^[bw]\|/.test(key)) throw new Error("Repetition history is missing its player");
      return this.ko === "situational" ? key : key.slice(2);
    }
    ignoreBase = false;
    takeButton() {
      this.ignoreBase = true;
      this.path.clear();
      this.occupied.fill(0);
      this.hash0 = this.hash1 = 0;
    }
    reset() {
      this.ignoreBase = false;
      this.path.clear();
      this.occupied.set(this.baseOccupied);
      [this.hash0, this.hash1] = this.baseHash;
    }
    withPosition(stones, player) {
      const history = [...this.base].map((key) => this.ko === "situational" ? key : `b|${key}`);
      history.push(stonesRepetitionKey(stones, player));
      return new _SuperkoHistory(this.ko, history);
    }
    isSymmetryInvariant(map) {
      const transformed = new Uint8Array(BOARD_AREA);
      for (const key of this.base) {
        const boardKey = this.ko === "situational" ? key.slice(2) : key;
        const offset = boardKey.indexOf(":") + 1;
        for (let p = 0; p < BOARD_AREA; p++) {
          const packed = boardKey.charCodeAt(offset + Math.floor(p / 3)) - 65;
          transformed[map[p]] = Math.floor(packed / 3 ** (2 - p % 3)) % 3;
        }
        const player = this.ko === "situational" && key[0] === "w" ? 2 : 1;
        if (!this.base.has(this.normalize(stonesRepetitionKey(transformed, player)))) return false;
      }
      return true;
    }
    push(stones, playerToMove) {
      const key = this.normalize(stonesRepetitionKey(stones, playerToMove));
      if ((this.ignoreBase || !this.base.has(key)) && !this.path.has(key)) {
        this.path.add(key);
        const [h0, h1] = hashKey(key);
        this.hash0 ^= h0;
        this.hash1 ^= h1;
      }
      for (let p = 0; p < BOARD_AREA; p++) if (stones[p] !== EMPTY) this.occupied[p] = 1;
    }
    /** Re-rooting can preserve children only when the new request describes the
     * same history set as the old root followed by that one legal move. */
    isContinuation(history, stones, player) {
      if (this.ko !== history.ko) return false;
      const expected = new Set(this.base);
      expected.add(this.normalize(stonesRepetitionKey(stones, player)));
      return expected.size === history.base.size && [...expected].every((key) => history.base.has(key));
    }
    bannedMoves(pos, player, suicideLegal, libertyMap) {
      const banned = new Uint8Array(BOARD_AREA);
      const libs = libertyMap ?? computeLibertyMap(pos.stones);
      const captures = [];
      const opponent = opponentOf(player);
      for (let p = 0; p < BOARD_AREA; p++) {
        if (pos.stones[p] !== EMPTY || p === pos.koPoint) continue;
        let gainsLiberty = false;
        let joinsFriend = false;
        for (let i = 0; i < NEIGHBOR_COUNTS[p]; i++) {
          const n = NEIGHBOR_LIST[NEIGHBOR_STARTS[p] + i];
          const color = pos.stones[n];
          if (color === EMPTY || color === opponent && libs[n] === 1 || color === player && libs[n] > 1) gainsLiberty = true;
          if (color === player) joinsFriend = true;
        }
        const selfCapture = !gainsLiberty;
        if (selfCapture && !(suicideLegal && joinsFriend)) continue;
        if (!this.occupied[p] && !selfCapture) continue;
        const undo = playMove(pos, p, player, captures, suicideLegal);
        try {
          const key = this.normalize(stonesRepetitionKey(pos.stones, opponent));
          if (!this.ignoreBase && this.base.has(key) || this.path.has(key)) banned[p] = 1;
        } finally {
          undoMove(pos, p, player, undo, captures);
        }
      }
      return banned;
    }
  };
  function createSuperkoHistory(args) {
    const ko = rulesOf(args.rules).ko;
    if (ko === "simple") return null;
    return new SuperkoHistory(ko, [...args.repetitionHistory ?? [], situationalKey(args.board, args.currentPlayer)]);
  }
  function positionSuperkoBans(args, pos, libs) {
    return createSuperkoHistory(args)?.bannedMoves(pos, args.currentPlayer === "black" ? 1 : 2, isSuicideLegal(args.rules), libs);
  }

  // web-katrain/src/utils/gameLogic.ts
  var getOpponent = (player) => player === "black" ? "white" : "black";

  // web-katrain/src/engine/katago/featuresV7Fast.ts
  var INPUT_SPATIAL_CHANNELS_V7 = 22;
  var KOMI_CLIP_RADIUS = 20;
  var idxNHWC = (x, y, c) => (y * BOARD_SIZE + x) * INPUT_SPATIAL_CHANNELS_V7 + c;
  function playerToColor(p) {
    return p === "black" ? BLACK : WHITE;
  }
  function fillInputsV7Fast(args) {
    const { stones, koPoint, currentPlayer, recentMoves, komi } = args;
    const rules = args.rules ?? "japanese";
    const playoutDoublingAdvantage = args.playoutDoublingAdvantage ?? 0;
    const pla = currentPlayer;
    const opp = getOpponent(pla);
    const plaColor = playerToColor(pla);
    const oppColor = playerToColor(opp);
    const spatial = args.outSpatial;
    const global = args.outGlobal;
    spatial.fill(0);
    global.fill(0);
    for (let pos = 0; pos < BOARD_SIZE * BOARD_SIZE; pos++) spatial[pos * INPUT_SPATIAL_CHANNELS_V7 + 0] = 1;
    if (koPoint >= 0 && koPoint < BOARD_SIZE * BOARD_SIZE) {
      const x = koPoint % BOARD_SIZE;
      const y = koPoint / BOARD_SIZE | 0;
      spatial[idxNHWC(x, y, 6)] = 1;
    }
    if (args.superkoBanned) {
      for (let p = 0; p < BOARD_SIZE * BOARD_SIZE; p++) if (args.superkoBanned[p]) spatial[p * INPUT_SPATIAL_CHANNELS_V7 + 6] = 1;
    }
    const libs = args.libertyMap ?? computeLibertyMap(stones);
    for (let y = 0; y < BOARD_SIZE; y++) {
      for (let x = 0; x < BOARD_SIZE; x++) {
        const pos = y * BOARD_SIZE + x;
        const v = stones[pos];
        if (v === EMPTY) continue;
        if (v === plaColor) spatial[idxNHWC(x, y, 1)] = 1;
        else if (v === oppColor) spatial[idxNHWC(x, y, 2)] = 1;
        const l = libs[pos];
        if (l === 1) spatial[idxNHWC(x, y, 3)] = 1;
        else if (l === 2) spatial[idxNHWC(x, y, 4)] = 1;
        else if (l === 3) spatial[idxNHWC(x, y, 5)] = 1;
      }
    }
    if (args.ladderedStones || args.prevLadderedStones || args.prevPrevLadderedStones || args.ladderWorkingMoves) {
      const l0 = args.ladderedStones;
      const l1 = args.prevLadderedStones;
      const l2 = args.prevPrevLadderedStones;
      const lm = args.ladderWorkingMoves;
      for (let y = 0; y < BOARD_SIZE; y++) {
        for (let x = 0; x < BOARD_SIZE; x++) {
          const pos = y * BOARD_SIZE + x;
          if (l0 && l0[pos]) spatial[idxNHWC(x, y, 14)] = 1;
          if (l1 && l1[pos]) spatial[idxNHWC(x, y, 15)] = 1;
          if (l2 && l2[pos]) spatial[idxNHWC(x, y, 16)] = 1;
          if (lm && lm[pos]) spatial[idxNHWC(x, y, 17)] = 1;
        }
      }
    }
    const drawEquivalentWinsForWhite = args.drawEquivalentWinsForWhite ?? 0.5;
    const button = rules === "aga-button" ? recentMoves.find((m) => m.move === PASS_MOVE) : void 0;
    const gameResultWillBeInteger = Math.trunc(komi) === komi !== (rules === "aga-button");
    const drawAdjustment = gameResultWillBeInteger ? drawEquivalentWinsForWhite - 0.5 : 0;
    const whiteKomiAdjusted = komi + drawAdjustment + (button ? button.player === "white" ? 0.5 : -0.5 : 0);
    const selfKomi = pla === "white" ? whiteKomiAdjusted : -whiteKomiAdjusted;
    const areaMode = areaFeatureModeForRules(rules);
    const hasAreaFeature = areaMode !== "none" || args.encorePhase === 2;
    let area;
    if (hasAreaFeature) {
      area = args.areaMap ?? (areaMode === "independent-life" ? computeIndependentLifeArea(stones, { keepStones: true, isMultiStoneSuicideLegal: isSuicideLegal(rules) }).area : computeAreaMapV7KataGo(stones, isSuicideLegal(rules)));
      for (let y = 0; y < BOARD_SIZE; y++) {
        for (let x = 0; x < BOARD_SIZE; x++) {
          const pos = y * BOARD_SIZE + x;
          const v = area[pos];
          if (v === plaColor) {
            spatial[idxNHWC(x, y, 18)] = 1;
          } else if (v === oppColor) {
            spatial[idxNHWC(x, y, 19)] = 1;
          }
        }
      }
    }
    const history = args.historyFeatures ?? historyFeaturesV7({
      recentMoves,
      currentPlayer,
      rules,
      selfKomi,
      areaMap: area,
      conservativePassAndIsRoot: args.conservativePassAndIsRoot,
      enablePassingHacks: args.enablePassingHacks,
      maxHistory: args.maxHistory
    });
    const historyPlanes = [9, 10, 11, 12, 13];
    const passGlobals = [0, 1, 2, 3, 4];
    const expectedPlayers = [opp, pla, opp, pla, opp];
    for (let i = 0; i < history.turnsIncluded; i++) {
      const m = recentMoves[recentMoves.length - 1 - i];
      if (!m) break;
      if (m.player !== expectedPlayers[i]) break;
      if (m.move === PASS_MOVE) {
        global[passGlobals[i]] = 1;
      } else {
        const x = m.move % BOARD_SIZE;
        const y = m.move / BOARD_SIZE | 0;
        spatial[idxNHWC(x, y, historyPlanes[i])] = 1;
      }
    }
    const komiClipBound = BOARD_SIZE * BOARD_SIZE + KOMI_CLIP_RADIUS;
    const clampedSelfKomi = Math.max(-komiClipBound, Math.min(komiClipBound, selfKomi));
    global[5] = clampedSelfKomi / 20;
    const ruleset = rulesOf(rules);
    if (ruleset.ko === "positional") {
      global[6] = 1;
      global[7] = 0.5;
    } else if (ruleset.ko === "situational") {
      global[6] = 1;
      global[7] = -0.5;
    }
    if (ruleset.multiStoneSuicideLegal) global[8] = 1;
    if (ruleset.scoring === "territory") global[9] = 1;
    if (ruleset.tax === "seki") {
      global[10] = 1;
    } else if (ruleset.tax === "all") {
      global[10] = 1;
      global[11] = 1;
    }
    if (ruleset.hasButton && !button) global[17] = 1;
    if (args.encorePhase) global[12] = 1;
    if (args.secondEncoreStart) {
      global[13] = 1;
      for (let p = 0; p < args.secondEncoreStart.length; p++) {
        const stone = args.secondEncoreStart[p];
        if (stone) spatial[p * INPUT_SPATIAL_CHANNELS_V7 + (stone === plaColor ? 20 : 21)] = 1;
      }
    }
    global[14] = history.passWouldEndPhase ? 1 : 0;
    if (playoutDoublingAdvantage !== 0) {
      global[15] = 1;
      global[16] = 0.5 * playoutDoublingAdvantage;
    }
    if (ruleset.scoring === "area" || args.encorePhase === 2) {
      const boardAreaIsEven = BOARD_SIZE * BOARD_SIZE % 2 === 0;
      const drawableKomisAreEven = boardAreaIsEven;
      let komiFloor;
      if (drawableKomisAreEven) komiFloor = Math.floor(clampedSelfKomi / 2) * 2;
      else komiFloor = Math.floor((clampedSelfKomi - 1) / 2) * 2 + 1;
      let delta = clampedSelfKomi - komiFloor;
      if (delta < 0) delta = 0;
      if (delta > 2) delta = 2;
      let wave;
      if (delta < 0.5) wave = delta;
      else if (delta < 1.5) wave = 1 - delta;
      else wave = delta - 2;
      global[18] = wave;
    }
  }

  // web-katrain/src/engine/katago/positionInputsV7.ts
  var scratch = null;
  function getScratch() {
    if (scratch && scratch.area === BOARD_AREA) return scratch;
    const koSimStones = new Uint8Array(BOARD_AREA);
    scratch = {
      area: BOARD_AREA,
      stones: new Uint8Array(BOARD_AREA),
      prevStones: new Uint8Array(BOARD_AREA),
      prevPrevStones: new Uint8Array(BOARD_AREA),
      koSimStones,
      koSimPos: { stones: koSimStones, koPoint: -1 },
      koCaptureStack: [],
      libertyMap: new Uint8Array(BOARD_AREA),
      areaMap: new Uint8Array(BOARD_AREA),
      ladderedStones: new Uint8Array(BOARD_AREA),
      ladderWorkingMoves: new Uint8Array(BOARD_AREA),
      prevLadderedStones: new Uint8Array(BOARD_AREA),
      prevPrevLadderedStones: new Uint8Array(BOARD_AREA)
    };
    return scratch;
  }
  function playerToColor2(p) {
    return p === "black" ? BLACK : WHITE;
  }
  function boardStateToStonesInto(board, out) {
    out.fill(0);
    for (let y = 0; y < BOARD_SIZE; y++) {
      const row = board[y];
      for (let x = 0; x < BOARD_SIZE; x++) {
        const v = row?.[x] ?? null;
        if (!v) continue;
        out[y * BOARD_SIZE + x] = v === "black" ? BLACK : WHITE;
      }
    }
  }
  function movesToRecentMoves(moves) {
    const out = new Array(moves.length);
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      out[i] = {
        move: m.x < 0 || m.y < 0 ? PASS_MOVE : m.y * BOARD_SIZE + m.x,
        player: m.player
      };
    }
    return out;
  }
  function computeKoPointAfterMove(previousStones, move) {
    if (!move || move.x < 0 || move.y < 0) return -1;
    const s = getScratch();
    s.koSimStones.set(previousStones);
    s.koSimPos.koPoint = -1;
    s.koCaptureStack.length = 0;
    try {
      playMove(s.koSimPos, move.y * BOARD_SIZE + move.x, playerToColor2(move.player), s.koCaptureStack);
      return s.koSimPos.koPoint;
    } catch {
      return -1;
    }
  }
  function fillInputsV7FastForPosition(args) {
    const s = getScratch();
    boardStateToStonesInto(args.board, s.stones);
    if (args.previousBoard) boardStateToStonesInto(args.previousBoard, s.prevStones);
    else s.prevStones.set(s.stones);
    if (args.previousPreviousBoard) boardStateToStonesInto(args.previousPreviousBoard, s.prevPrevStones);
    else s.prevPrevStones.set(s.prevStones);
    const lastMove = args.moveHistory.length > 0 ? args.moveHistory[args.moveHistory.length - 1] : null;
    const prevMove = args.moveHistory.length >= 2 ? args.moveHistory[args.moveHistory.length - 2] : null;
    const koPoint = args.previousBoard ? computeKoPointAfterMove(s.prevStones, lastMove) : -1;
    const prevKoPoint = args.previousPreviousBoard ? computeKoPointAfterMove(s.prevPrevStones, prevMove) : -1;
    const prevPrevKoPoint = -1;
    const recentMoves = movesToRecentMoves(args.moveHistory);
    const history = historyFeaturesV7({
      recentMoves,
      currentPlayer: args.currentPlayer,
      rules: args.rules,
      maxHistory: args.maxHistory,
      conservativePassAndIsRoot: args.conservativePassAndIsRoot
    });
    const numTurnsOfHistoryIncluded = history.turnsIncluded;
    const prevLadderStones = numTurnsOfHistoryIncluded < 1 ? s.stones : s.prevStones;
    const prevLadderKoPoint = numTurnsOfHistoryIncluded < 1 ? koPoint : prevKoPoint;
    const prevPrevLadderStones = numTurnsOfHistoryIncluded < 2 ? prevLadderStones : s.prevPrevStones;
    const prevPrevLadderKoPoint = numTurnsOfHistoryIncluded < 2 ? prevLadderKoPoint : prevPrevKoPoint;
    computeLibertyMapInto(s.stones, s.libertyMap);
    const areaMode = areaFeatureModeForRules(args.rules);
    const useAreaFeature = areaMode !== "none";
    const multiStoneSuicideLegal = isSuicideLegal(args.rules);
    if (areaMode === "pass-alive") computeAreaMapV7KataGoInto(s.stones, s.areaMap, multiStoneSuicideLegal);
    else if (areaMode === "independent-life") {
      computeIndependentLifeAreaInto(s.stones, s.areaMap, { keepStones: true, isMultiStoneSuicideLegal: multiStoneSuicideLegal });
    }
    computeLadderFeaturesV7KataGoInto({
      stones: s.stones,
      koPoint,
      currentPlayer: playerToColor2(args.currentPlayer),
      outLadderedStones: s.ladderedStones,
      outLadderWorkingMoves: s.ladderWorkingMoves
    });
    computeLadderedStonesV7KataGoInto({
      stones: prevLadderStones,
      koPoint: prevLadderKoPoint,
      outLadderedStones: s.prevLadderedStones
    });
    computeLadderedStonesV7KataGoInto({
      stones: prevPrevLadderStones,
      koPoint: prevPrevLadderKoPoint,
      outLadderedStones: s.prevPrevLadderedStones
    });
    fillInputsV7Fast({
      superkoBanned: positionSuperkoBans(args, { stones: s.stones, koPoint }, s.libertyMap),
      stones: s.stones,
      koPoint,
      currentPlayer: args.currentPlayer,
      recentMoves,
      historyFeatures: history,
      komi: args.komi + inputBalance(args),
      rules: args.rules,
      conservativePassAndIsRoot: args.conservativePassAndIsRoot,
      playoutDoublingAdvantage: args.playoutDoublingAdvantage,
      libertyMap: s.libertyMap,
      areaMap: useAreaFeature ? s.areaMap : void 0,
      ladderedStones: s.ladderedStones,
      prevLadderedStones: s.prevLadderedStones,
      prevPrevLadderedStones: s.prevPrevLadderedStones,
      ladderWorkingMoves: s.ladderWorkingMoves,
      outSpatial: args.outSpatial,
      outGlobal: args.outGlobal
    });
  }

  // search.ts
  var other = (c) => c === 1 ? 2 : 1;
  var keyOf = (s) => String.fromCharCode(...s);
  var Position = class _Position {
    constructor(size, komi, setup, first = 1) {
      this.size = size;
      this.komi = komi;
      setBoardSize(size);
      this.stones = new Uint8Array(BOARD_AREA);
      if (setup) this.stones.set(setup);
      this.turn = first;
      this.seen.add(keyOf(this.stones));
    }
    stones;
    ko = -1;
    seen = /* @__PURE__ */ new Set();
    hist = [];
    moves = [];
    turn;
    play(move) {
      const before = this.stones.slice();
      const pos = { stones: this.stones, koPoint: this.ko };
      if (move !== PASS_MOVE) {
        try {
          playMove(pos, move, this.turn, []);
        } catch {
          this.stones.set(before);
          return false;
        }
        if (this.seen.has(keyOf(this.stones))) {
          this.stones.set(before);
          return false;
        }
        this.seen.add(keyOf(this.stones));
      } else pos.koPoint = -1;
      this.ko = pos.koPoint;
      this.hist.push({ s: before });
      this.moves.push({ move, c: this.turn });
      this.turn = other(this.turn);
      return true;
    }
    clone() {
      const p = Object.create(_Position.prototype);
      Object.assign(p, { size: this.size, komi: this.komi, stones: this.stones.slice(), ko: this.ko, seen: new Set(this.seen), hist: this.hist.slice(-3), moves: this.moves.slice(-6), turn: this.turn });
      return p;
    }
  };
  var rows = (s) => Array.from({ length: BOARD_SIZE }, (_, y) => Array.from({ length: BOARD_SIZE }, (_2, x) => {
    const v = s[y * BOARD_SIZE + x];
    return v === 1 ? "black" : v === 2 ? "white" : null;
  }));
  function evaluate(net, p) {
    const sp = new Float32Array(BOARD_AREA * 22), gl = new Float32Array(19), h = p.hist;
    fillInputsV7FastForPosition({
      board: rows(p.stones),
      previousBoard: h.length ? rows(h[h.length - 1].s) : void 0,
      previousPreviousBoard: h.length > 1 ? rows(h[h.length - 2].s) : void 0,
      currentPlayer: p.turn === 1 ? "black" : "white",
      komi: p.komi,
      rules: "chinese",
      conservativePassAndIsRoot: false,
      moveHistory: p.moves.map((m) => ({ x: m.move === PASS_MOVE ? -1 : m.move % BOARD_SIZE, y: m.move === PASS_MOVE ? -1 : Math.floor(m.move / BOARD_SIZE), player: m.c === 1 ? "black" : "white" })),
      outSpatial: sp,
      outGlobal: gl
    });
    return net.run(sp, gl, BOARD_SIZE);
  }
  function ownEye(p, move, c) {
    const N = BOARD_SIZE, x = move % N, y = move / N | 0, libs = computeLibertyMap(p.stones);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = x + dx, b = y + dy;
      if (a < 0 || b < 0 || a >= N || b >= N) continue;
      const q = b * N + a;
      if (p.stones[q] !== c || libs[q] === 1) return false;
    }
    return true;
  }
  function legalPriors(p, o, temp = 1) {
    const out = [];
    for (let m = 0; m < BOARD_AREA; m++) {
      if (p.stones[m] || m === p.ko || ownEye(p, m, p.turn)) continue;
      const s = p.stones.slice();
      let ok = true;
      try {
        playMove({ stones: s, koPoint: p.ko }, m, p.turn, []);
      } catch {
        ok = false;
      }
      if (ok && !p.seen.has(keyOf(s))) out.push({ move: m, l: o.policy[m] });
    }
    out.push({ move: PASS_MOVE, l: o.pass });
    const mx = Math.max(...out.map((e) => e.l));
    let sum = 0;
    const r = out.map((e) => {
      const v = Math.exp((e.l - mx) / temp);
      sum += v;
      return { move: e.move, prior: v };
    });
    r.forEach((e) => e.prior /= sum);
    return r.sort((a, b) => b.prior - a.prior);
  }
  var util = (o) => 0.85 * (o.win - o.loss) + 0.15 * Math.tanh(o.lead / 12);
  function choose(net, q, now, rnd) {
    const root = new Position(q.size, q.komi, q.setup, q.first ?? 1);
    for (const m of q.moves) if (!root.play(m)) throw new Error("bad history at " + m);
    const o = evaluate(net, root), pri = legalPriors(root, o);
    const last = root.moves[root.moves.length - 1], opened = root.moves.length;
    const res = (move, visits2 = 1) => ({ move, winrate: o.win, lead: o.lead, visits: visits2, top: pri.slice(0, 5).map((e) => ({ move: e.move, n: 0, prior: e.prior })) });
    if (last?.move === PASS_MOVE && (o.lead > 0 || pri[0].move === PASS_MOVE)) return res(PASS_MOVE);
    if (q.level === "easy" || q.level === "normal") {
      const T = q.level === "easy" ? 2.2 : 0.9, keep = q.level === "easy" ? 14 : 4;
      if (pri[0].move === PASS_MOVE && pri[0].prior > 0.5) return res(PASS_MOVE);
      let list = legalPriors(root, o, T).filter((e) => e.move !== PASS_MOVE).slice(0, keep);
      if (!list.length) return res(PASS_MOVE);
      if (q.level === "normal") list = list.filter((e) => e.prior > list[0].prior * 0.15);
      let r = rnd() * list.reduce((a, e) => a + e.prior, 0);
      for (const e of list) if ((r -= e.prior) <= 0) return res(e.move);
      return res(list[0].move);
    }
    const tree = { move: -1, prior: 1, n: 0, w: 0, kids: pri.map((e) => ({ ...e, n: 0, w: 0, kids: null })) };
    const end = now() + q.ms, rootU = util(o);
    let visits = 0;
    while (now() < end && visits < 1600 || visits < 2) {
      const p = root.clone(), path = [tree];
      let node = tree, u = 0, sign = 1;
      for (; ; ) {
        if (!node.kids) {
          const l = p.moves.length, over = l > 1 && p.moves[l - 1].move === PASS_MOVE && p.moves[l - 2].move === PASS_MOVE;
          const e = evaluate(net, p);
          u = util(e);
          if (!over) node.kids = legalPriors(p, e).slice(0, 40).map((k) => ({ ...k, n: 0, w: 0, kids: null }));
          else node.kids = null;
          break;
        }
        const parentQ = node === tree ? rootU : -node.w / Math.max(1, node.n), sq = Math.sqrt(node.n + 1);
        let best = null, bs = -1e9;
        for (const k of node.kids) {
          const qv = k.n ? k.w / k.n : parentQ - 0.2, s = qv + 1.2 * k.prior * sq / (1 + k.n);
          if (s > bs) {
            bs = s;
            best = k;
          }
        }
        if (!p.play(best.move)) {
          node.kids = node.kids.filter((k) => k !== best);
          if (!node.kids.length) {
            u = 0;
            break;
          }
          continue;
        }
        node = best;
        path.push(node);
      }
      let v = -u;
      for (let i = path.length - 1; i >= 0; i--) {
        path[i].n++;
        path[i].w += v;
        v = -v;
      }
      visits++;
    }
    const kids = tree.kids.slice().sort((a, b2) => b2.n - a.n || b2.prior - a.prior), b = kids[0];
    void opened;
    void last;
    return { move: b.move, winrate: (b.w / Math.max(1, b.n) + 1) / 2, lead: o.lead, visits, top: kids.slice(0, 5).map((k) => ({ move: k.move, n: k.n, prior: k.prior })) };
  }
  function ownership(net, q) {
    const p = new Position(q.size, q.komi, q.setup, q.first ?? 1);
    for (const m of q.moves) p.play(m);
    while (p.moves.length && p.moves[p.moves.length - 1].move === PASS_MOVE) {
      const s = p.hist.pop();
      p.stones = s.s;
      p.moves.pop();
      p.turn = other(p.turn);
    }
    const o = evaluate(net, p), sgn = p.turn === 1 ? 1 : -1;
    return { own: Array.from(o.own, (v) => v * sgn), lead: o.lead * sgn };
  }

  // worker.ts
  var ready = null;
  var url = (f) => new URL(f, self.location.href).href;
  async function load() {
    const spec = await (await fetch(url("g170-b6c96.json"))).json();
    const h = new Uint16Array(await (await fetch(url("g170-b6c96.bin"))).arrayBuffer());
    let mod;
    try {
      mod = await WebAssembly.instantiate(await (await fetch(url("net-simd.wasm"))).arrayBuffer(), {});
    } catch {
      mod = await WebAssembly.instantiate(await (await fetch(url("net-plain.wasm"))).arrayBuffer(), {});
    }
    return new GoNet(spec, mod.instance, floatsFromHalf(h));
  }
  self.onmessage = async (e) => {
    const { id, op, q } = e.data;
    try {
      const net = await (ready ??= load());
      self.postMessage({ id, r: op === "own" ? ownership(net, q) : op === "load" ? true : choose(net, q, () => performance.now(), Math.random) });
    } catch (err) {
      if (op === "load") ready = null;
      self.postMessage({ id, error: String(err) });
    }
  };
})();
