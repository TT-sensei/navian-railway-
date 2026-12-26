import { BoardState, Direction, PathStep, PlayMode, RouteEvaluation, StageDef, TileData, TileKind } from '../types';

export const DIR_DELTA: Record<Direction, { dr: number; dc: number }> = {
  N: { dr: -1, dc: 0 },
  E: { dr: 0, dc: 1 },
  S: { dr: 1, dc: 0 },
  W: { dr: 0, dc: -1 },
};

export const OPPOSITE_DIR: Record<Direction, Direction> = {
  N: 'S',
  E: 'W',
  S: 'N',
  W: 'E',
};

const KIND_CONNECTIONS: Record<TileKind, Direction[]> = {
  empty: [],
  straight_ns: ['N', 'S'],
  straight_ew: ['E', 'W'],
  curve_ne: ['N', 'E'],
  curve_es: ['E', 'S'],
  curve_sw: ['S', 'W'],
  curve_wn: ['W', 'N'],
  tee_nes: ['N', 'E', 'S'],
  tee_esw: ['E', 'S', 'W'],
  tee_swn: ['S', 'W', 'N'],
  tee_wne: ['W', 'N', 'E'],
  cross: ['N', 'E', 'S', 'W'],
  start: [],
  waypoint: [],
  goal: [],
  obstacle: [],
  warp: [],
};

const CW_ORDER: Direction[] = ['N', 'E', 'S', 'W'];

export function rotateDirCW(dir: Direction, steps = 1): Direction {
  const idx = CW_ORDER.indexOf(dir);
  return CW_ORDER[(idx + ((steps % 4) + 4)) % 4];
}

export function getTileConnections(tile: TileData): Direction[] {
  const base =
    tile.connections && tile.connections.length > 0
      ? tile.connections
      : KIND_CONNECTIONS[tile.kind] ?? [];
  const rot = tile.rotationSteps ? ((tile.rotationSteps % 4) + 4) % 4 : 0;
  if (rot === 0) return base;
  return base.map((d) => rotateDirCW(d, rot));
}

function parseDirs(str: string): Direction[] {
  const dirs: Direction[] = [];
  for (const ch of str) {
    if (ch === 'N' || ch === 'E' || ch === 'S' || ch === 'W') {
      dirs.push(ch);
    }
  }
  return dirs;
}

const TRACK_TOKEN_MAP: Record<string, TileKind> = {
  NS: 'straight_ns',
  EW: 'straight_ew',
  NE: 'curve_ne',
  ES: 'curve_es',
  SW: 'curve_sw',
  WN: 'curve_wn',
  NES: 'tee_nes',
  ESW: 'tee_esw',
  SWN: 'tee_swn',
  WNE: 'tee_wne',
  X: 'cross',
};

function parseToken(rawToken: string, id: number, stationNames: Record<string, string>): TileData {
  const isBridge = rawToken.endsWith('~');
  const token = isBridge ? rawToken.slice(0, -1) : rawToken;

  if (token === '.') {
    return { id, kind: 'empty', fixed: false };
  }
  if (token === 'O') {
    return { id, kind: 'obstacle', fixed: true };
  }
  if (token.startsWith('S:')) {
    return {
      id,
      kind: 'start',
      connections: parseDirs(token.slice(2)),
      fixed: true,
      stationName: stationNames.start ?? 'スタート駅',
    };
  }
  if (token.startsWith('G:')) {
    return {
      id,
      kind: 'goal',
      connections: parseDirs(token.slice(2)),
      fixed: true,
      stationName: stationNames.goal ?? 'ゴール駅',
    };
  }
  if (/^W\d+:/.test(token)) {
    // e.g. W1:EW, W2:ES
    const [head, dirPart] = token.split(':');
    const order = parseInt(head.slice(1), 10) || 1;
    return {
      id,
      kind: 'waypoint',
      connections: parseDirs(dirPart ?? 'EW'),
      fixed: true,
      waypointOrder: order,
      stationName: stationNames[`w${order}`] ?? `中継駅${order}`,
      isBridge,
    };
  }
  if (token.startsWith('P:')) {
    // e.g. P:A:W
    const [, pairId, dirPart] = token.split(':');
    return {
      id,
      kind: 'warp',
      warpPair: pairId || 'A',
      connections: parseDirs(dirPart ?? 'W'),
      fixed: true,
    };
  }
  if (token.startsWith('SW:')) {
    // Volcano heat/bridge switch, e.g. SW:A:EW
    const [, swId, trackPart] = token.split(':');
    return {
      id,
      kind: TRACK_TOKEN_MAP[trackPart] ?? 'straight_ew',
      fixed: true,
      switchId: swId || 'A',
      switchVisual: 'heat',
      isBridge,
    };
  }
  if (token.startsWith('LB:')) {
    // Volcano lava bridge gate, e.g. LB:A:NE
    const [, gateId, trackPart] = token.split(':');
    return {
      id,
      kind: TRACK_TOKEN_MAP[trackPart] ?? 'straight_ew',
      fixed: true,
      gateId: gateId || 'A',
      gateVisual: 'lava',
      isBridge,
    };
  }
  if (token.startsWith('SK:')) {
    // Aurora color signal key, e.g. SK:C:EW
    const [, swId, trackPart] = token.split(':');
    return {
      id,
      kind: TRACK_TOKEN_MAP[trackPart] ?? 'straight_ew',
      fixed: true,
      switchId: swId || 'C',
      switchVisual: 'signal',
      isBridge,
    };
  }
  if (token.startsWith('SG:')) {
    // Aurora color signal gate, e.g. SG:C:NS
    const [, gateId, trackPart] = token.split(':');
    return {
      id,
      kind: TRACK_TOKEN_MAP[trackPart] ?? 'straight_ew',
      fixed: true,
      gateId: gateId || 'C',
      gateVisual: 'signal',
      isBridge,
    };
  }
  if (token.startsWith('PV:')) {
    // Deep Sea pearl valve switch, e.g. PV:A:SW
    const [, swId, trackPart] = token.split(':');
    return {
      id,
      kind: TRACK_TOKEN_MAP[trackPart] ?? 'straight_ew',
      fixed: true,
      switchId: swId || 'A',
      switchVisual: 'pearl',
      isBridge,
    };
  }
  if (token.startsWith('WG:')) {
    // Deep Sea water-pressure gate, e.g. WG:A:NE
    const [, gateId, trackPart] = token.split(':');
    return {
      id,
      kind: TRACK_TOKEN_MAP[trackPart] ?? 'straight_ew',
      fixed: true,
      gateId: gateId || 'A',
      gateVisual: 'pressure',
      isBridge,
    };
  }
  if (token.startsWith('ST:')) {
    // Starlight Skyway star switch, e.g. ST:A:SW
    const [, swId, trackPart] = token.split(':');
    return {
      id,
      kind: TRACK_TOKEN_MAP[trackPart] ?? 'straight_ew',
      fixed: true,
      switchId: swId || 'A',
      switchVisual: 'star',
      isBridge,
    };
  }
  if (token.startsWith('SB:')) {
    // Starlight Skyway starlight bridge gate, e.g. SB:A:NS
    const [, gateId, trackPart] = token.split(':');
    return {
      id,
      kind: TRACK_TOKEN_MAP[trackPart] ?? 'straight_ew',
      fixed: true,
      gateId: gateId || 'A',
      gateVisual: 'starbridge',
      isBridge,
    };
  }
  if (token.startsWith('O1:')) {
    // Directional one-way current / sky-stream track, e.g. O1:E, O1:S
    const dir = (parseDirs(token.slice(3))[0] ?? 'E') as Direction;
    const kind: TileKind = dir === 'N' || dir === 'S' ? 'straight_ns' : 'straight_ew';
    return {
      id,
      kind,
      fixed: true,
      oneWayExit: dir,
      isBridge,
    };
  }
  if (token.startsWith('RL:')) {
    // Linked rotating gear panel, e.g. RL:A:EW
    const [, groupId, trackPart] = token.split(':');
    return {
      id,
      kind: TRACK_TOKEN_MAP[trackPart] ?? 'straight_ew',
      fixed: true,
      rotatable: true,
      gearGroup: groupId || 'A',
      rotationSteps: 0,
      isBridge,
    };
  }
  if (token.startsWith('SP:')) {
    // Rush Mode signal/rest stop tile, e.g. SP:SW, SP:NE, SP:EW
    const trackPart = token.slice(3);
    return {
      id,
      kind: TRACK_TOKEN_MAP[trackPart] ?? 'straight_ew',
      fixed: true,
      isRestStop: true,
      isBridge,
    };
  }
  if (token.startsWith('SE:')) {
    // Special Event stop tile, e.g. SE:EW, SE:SW
    const trackPart = token.slice(3);
    return {
      id,
      kind: TRACK_TOKEN_MAP[trackPart] ?? 'straight_ew',
      fixed: true,
      isSpecialEvent: true,
      specialEventLabel: '🎁イベント',
      isBridge,
    };
  }
  if (token.startsWith('BJ:')) {
    // Switchable Branch Junction tile, e.g. BJ:W:E:S (entry:standardExit:bonusExit)
    const parts = token.split(':');
    const entry = (parseDirs(parts[1] ?? 'W')[0] ?? 'W') as Direction;
    const exit0 = (parseDirs(parts[2] ?? 'E')[0] ?? 'E') as Direction;
    const exit1 = (parseDirs(parts[3] ?? 'S')[0] ?? 'S') as Direction;
    return {
      id,
      kind: 'cross',
      connections: [entry, exit0, exit1],
      fixed: true,
      branchJunction: {
        entry,
        exits: [exit0, exit1],
        selected: 0,
        labels: ['直通ルート', '🎁ボーナス分岐'],
      },
      isBridge,
    };
  }
  if (token.startsWith('R:')) {
    // Standalone rotating gear panel, e.g. R:EW, R:WN
    const trackPart = token.slice(2);
    return {
      id,
      kind: TRACK_TOKEN_MAP[trackPart] ?? 'straight_ew',
      fixed: true,
      rotatable: true,
      rotationSteps: 0,
      isBridge,
    };
  }

  return {
    id,
    kind: TRACK_TOKEN_MAP[token] ?? 'straight_ew',
    fixed: false,
    isBridge,
  };
}

/**
 * Returns the expanded board size used in ドキドキモード (Rush Mode).
 * 3x3 -> 5x5, 4x4 -> 6x6, 5x5 -> 6x6, 6x6 -> 7x7.
 */
export function getRushBoardSize(stage: StageDef): number {
  if (stage.size <= 3) return 5;
  if (stage.size === 4) return 6;
  return Math.min(7, stage.size + 1);
}

/**
 * Returns the countdown duration (seconds) before auto-departure in ドキドキモード.
 */
export function getRushCountdownSeconds(boardSize: number): number {
  if (boardSize <= 5) return 16;
  if (boardSize === 6) return 18;
  return 20;
}

const FILLER_TRACK_TOKENS = ['EW', 'NS', 'NE', 'ES', 'SW', 'WN'];

function buildExpandedLayout(baseLayout: string[][], baseSize: number, targetSize: number): string[][] {
  const n = baseSize;
  const m = targetSize;
  const layout: string[][] = [];

  for (let r = 0; r < m; r++) {
    const row: string[] = [];
    for (let c = 0; c < m; c++) {
      if (r < n && c < n) {
        row.push(baseLayout[r]?.[c] ?? '.');
      } else {
        row.push(FILLER_TRACK_TOKENS[(r * 3 + c * 5) % FILLER_TRACK_TOKENS.length]);
      }
    }
    layout.push(row);
  }

  // Extend the Goal into the expanded border when Goal sits on the outer edge,
  // so the actual railway route uses the expanded space!
  // Place a fixed Signal/Rest Stop (SP:...) on the expanded corner so longer Rush Mode
  // routes naturally have a breathing-room pause point!
  if (m > n) {
    const br = layout[n - 1][n - 1];
    const tr = layout[0][n - 1];
    if (br === 'G:W') {
      // Extend right along row n-1, pause at corner (n-1, m-1), then turn down to (m-1, m-1)
      layout[n - 1][n - 1] = 'EW';
      for (let c = n; c < m - 1; c++) {
        layout[n - 1][c] = 'EW';
      }
      layout[n - 1][m - 1] = 'SP:SW';
      for (let r = n; r < m - 1; r++) {
        layout[r][m - 1] = 'NS';
      }
      layout[m - 1][m - 1] = 'G:N';
    } else if (br === 'G:N') {
      // Extend down along col n-1, pause at corner (m-1, n-1), then turn right to (m-1, m-1)
      layout[n - 1][n - 1] = 'NS';
      for (let r = n; r < m - 1; r++) {
        layout[r][n - 1] = 'NS';
      }
      layout[m - 1][n - 1] = 'SP:NE';
      for (let c = n; c < m - 1; c++) {
        layout[m - 1][c] = 'EW';
      }
      layout[m - 1][m - 1] = 'G:W';
    } else if (tr === 'G:S') {
      // Extend right along row 0 to (0, m-1), with a signal stop at (0, n-1)
      layout[0][n - 1] = 'SP:ES';
      for (let c = n; c < m - 1; c++) {
        layout[0][c] = 'EW';
      }
      layout[0][m - 1] = 'G:W';
    }
  }

  return layout;
}

/**
 * Determines how many empty spaces a stage board should have.
 * Larger boards (4x4, 5x5, 6x6+) and Rush Mode get 2–3 empty spaces
 * so players can slide panels freely in multiple regions of the board.
 */
export function getTargetEmptyCount(stage: StageDef, mode: PlayMode, boardSize: number): number {
  if (typeof stage.emptyCount === 'number' && stage.emptyCount >= 1) {
    const base = Math.max(1, Math.min(3, Math.floor(stage.emptyCount)));
    return mode === 'rush' && boardSize >= 5 ? Math.min(3, base + 1) : base;
  }
  if (boardSize <= 3) return 1;
  if (boardSize === 4) return 2;
  if (boardSize === 5) return mode === 'rush' ? 3 : 2;
  return 3;
}

export function buildSolvedBoard(
  stage: StageDef,
  mode: PlayMode = 'normal',
  variantId?: string
): BoardState {
  const variants = stage.randomVariants;
  const chosenVariant =
    variants && variants.length > 0
      ? (variantId ? variants.find((v) => v.id === variantId) : undefined) ?? variants[0]
      : undefined;

  const baseLayout = chosenVariant ? chosenVariant.solvedLayout : stage.solvedLayout;
  const stationNames = chosenVariant ? chosenVariant.stationNames : stage.stationNames;
  const size = mode === 'rush' ? getRushBoardSize(stage) : stage.size;
  const layout = mode === 'rush' ? buildExpandedLayout(baseLayout, stage.size, size) : baseLayout;
  const grid: TileData[][] = [];
  const emptyCells: Array<{ row: number; col: number }> = [];
  let waypointCount = 0;
  let nextId = 1;

  for (let r = 0; r < size; r++) {
    const row: TileData[] = [];
    for (let c = 0; c < size; c++) {
      const token = layout[r]?.[c] ?? '.';
      const tile = parseToken(token, nextId++, stationNames);
      if (tile.kind === 'empty') {
        emptyCells.push({ row: r, col: c });
      }
      if (tile.kind === 'waypoint' && tile.waypointOrder) {
        waypointCount = Math.max(waypointCount, tile.waypointOrder);
      }
      row.push(tile);
    }
    grid.push(row);
  }

  const board: BoardState = {
    size,
    grid,
    emptyCells,
    emptyRow: emptyCells[0]?.row ?? 0,
    emptyCol: emptyCells[0]?.col ?? 0,
    waypointCount,
    undoHistory: [],
    activeVariantId: chosenVariant?.id,
    activeVariantName: chosenVariant?.name,
    activeVariantDesc: chosenVariant?.desc,
    activeStationNames: stationNames,
  };

  // Collect all tiles used by the standard route AND any alternate branch junction route
  // so extra empty spaces never break either branch!
  const targetEmptyCount = getTargetEmptyCount(stage, mode, size);
  if (board.emptyCells.length < targetEmptyCount) {
    const routeCoords = new Set<string>();
    const baseEval = evaluateRoute(board);
    for (const s of baseEval.steps) routeCoords.add(`${s.row},${s.col}`);

    const branchTiles: TileData[] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (board.grid[r][c].branchJunction) branchTiles.push(board.grid[r][c]);
      }
    }
    if (branchTiles.length > 0) {
      for (const bt of branchTiles) bt.branchJunction!.selected = 1;
      const altEval = evaluateRoute(board);
      for (const s of altEval.steps) routeCoords.add(`${s.row},${s.col}`);
      for (const bt of branchTiles) bt.branchJunction!.selected = 0;
    }

    while (board.emptyCells.length < targetEmptyCount) {
      const candidates: Array<{ r: number; c: number; minDist: number }> = [];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const t = board.grid[r][c];
          if (t.fixed || t.kind === 'empty') continue;
          if (routeCoords.has(`${r},${c}`)) continue;
          let minDist = Infinity;
          for (const ec of board.emptyCells) {
            const d = Math.abs(r - ec.row) + Math.abs(c - ec.col);
            if (d < minDist) minDist = d;
          }
          if (!Number.isFinite(minDist)) minDist = 0;
          candidates.push({ r, c, minDist });
        }
      }
      if (candidates.length === 0) break;

      // Spread empty spaces across different parts of the board (farthest first)
      candidates.sort((a, b) => b.minDist - a.minDist || (a.r + a.c) - (b.r + b.c));

      let placed = false;
      for (const cand of candidates) {
        const original = board.grid[cand.r][cand.c];
        board.grid[cand.r][cand.c] = { id: original.id, kind: 'empty', fixed: false };
        if (evaluateRoute(board).status === 'valid') {
          board.emptyCells.push({ row: cand.r, col: cand.c });
          placed = true;
          break;
        }
        // Revert if removing this tile somehow broke the route
        board.grid[cand.r][cand.c] = original;
      }
      if (!placed) break;
    }

    if (board.emptyCells.length > 0) {
      board.emptyRow = board.emptyCells[0].row;
      board.emptyCol = board.emptyCells[0].col;
    }
  }

  return board;
}

export function findAdjacentEmptyCells(
  board: BoardState,
  row: number,
  col: number,
  lockedCoords?: Set<string>
): Array<{ row: number; col: number }> {
  if (row < 0 || row >= board.size || col < 0 || col >= board.size) return [];
  if (lockedCoords && lockedCoords.has(`${row},${col}`)) return [];
  const tile = board.grid[row][col];
  if (tile.fixed || tile.kind === 'empty') return [];

  const result: Array<{ row: number; col: number }> = [];
  for (const ec of board.emptyCells) {
    if (lockedCoords && lockedCoords.has(`${ec.row},${ec.col}`)) continue;
    const dist = Math.abs(row - ec.row) + Math.abs(col - ec.col);
    if (dist === 1) {
      result.push(ec);
    }
  }
  return result;
}

export function canSlideTile(
  board: BoardState,
  row: number,
  col: number,
  lockedCoords?: Set<string>
): boolean {
  return findAdjacentEmptyCells(board, row, col, lockedCoords).length > 0;
}

export function canRotateTile(
  board: BoardState,
  row: number,
  col: number,
  lockedCoords?: Set<string>
): boolean {
  if (row < 0 || row >= board.size || col < 0 || col >= board.size) return false;
  if (lockedCoords && lockedCoords.has(`${row},${col}`)) return false;
  const tile = board.grid[row][col];
  if (!tile.rotatable) return false;
  // If linked gear group, ensure none of the linked tiles are currently train-locked
  if (lockedCoords && tile.gearGroup) {
    for (let r = 0; r < board.size; r++) {
      for (let c = 0; c < board.size; c++) {
        const t = board.grid[r][c];
        if (t.rotatable && t.gearGroup === tile.gearGroup && lockedCoords.has(`${r},${c}`)) {
          return false;
        }
      }
    }
  }
  return true;
}

/**
 * Rotates a gear panel 90 degrees clockwise (and all panels sharing its gearGroup).
 * Returns all affected tiles so the renderer can animate them smoothly.
 */
export function rotateTile(
  board: BoardState,
  row: number,
  col: number,
  lockedCoords?: Set<string>
): Array<{ row: number; col: number; tileId: number }> {
  if (!canRotateTile(board, row, col, lockedCoords)) return [];
  const target = board.grid[row][col];
  const affected: Array<{ row: number; col: number; tileId: number }> = [];

  if (target.gearGroup) {
    for (let r = 0; r < board.size; r++) {
      for (let c = 0; c < board.size; c++) {
        const t = board.grid[r][c];
        if (t.rotatable && t.gearGroup === target.gearGroup) {
          t.rotationSteps = ((t.rotationSteps ?? 0) + 1) % 4;
          affected.push({ row: r, col: c, tileId: t.id });
        }
      }
    }
  } else {
    target.rotationSteps = ((target.rotationSteps ?? 0) + 1) % 4;
    affected.push({ row, col, tileId: target.id });
  }
  return affected;
}

export function canToggleBranch(
  board: BoardState,
  row: number,
  col: number,
  lockedCoords?: Set<string>
): boolean {
  if (row < 0 || row >= board.size || col < 0 || col >= board.size) return false;
  if (lockedCoords && lockedCoords.has(`${row},${col}`)) return false;
  return Boolean(board.grid[row][col].branchJunction);
}

export function toggleBranchJunction(
  board: BoardState,
  row: number,
  col: number,
  lockedCoords?: Set<string>
): { selected: 0 | 1; tileId: number } | null {
  if (!canToggleBranch(board, row, col, lockedCoords)) return null;
  const tile = board.grid[row][col];
  const bj = tile.branchJunction!;
  bj.selected = bj.selected === 0 ? 1 : 0;
  return { selected: bj.selected, tileId: tile.id };
}

export function slideTile(
  board: BoardState,
  row: number,
  col: number,
  recordUndo = true,
  lockedCoords?: Set<string>,
  targetEmpty?: { row: number; col: number }
): { toRow: number; toCol: number } | null {
  const adj = findAdjacentEmptyCells(board, row, col, lockedCoords);
  if (adj.length === 0) return null;

  let chosen = adj[0];
  if (targetEmpty) {
    const exact = adj.find((e) => e.row === targetEmpty.row && e.col === targetEmpty.col);
    if (exact) chosen = exact;
  } else if (adj.length > 1 && board.undoHistory.length > 0) {
    const top = board.undoHistory[board.undoHistory.length - 1];
    if (top.row === row && top.col === col) {
      const match = adj.find((e) => e.row === top.toRow && e.col === top.toCol);
      if (match) chosen = match;
    }
  }

  const er = chosen.row;
  const ec = chosen.col;
  const tile = board.grid[row][col];
  const empty = board.grid[er][ec];
  board.grid[er][ec] = tile;
  board.grid[row][col] = empty;

  // Update the moved empty cell in board.emptyCells
  const idx = board.emptyCells.findIndex((e) => e.row === er && e.col === ec);
  if (idx >= 0) {
    board.emptyCells[idx] = { row, col };
  }
  if (board.emptyCells.length > 0) {
    board.emptyRow = board.emptyCells[0].row;
    board.emptyCol = board.emptyCells[0].col;
  }

  if (recordUndo) {
    const top = board.undoHistory[board.undoHistory.length - 1];
    if (top && top.row === row && top.col === col && top.toRow === er && top.toCol === ec) {
      board.undoHistory.pop();
    } else {
      board.undoHistory.push({ row: er, col: ec, toRow: row, toCol: col });
    }
  }
  return { toRow: er, toCol: ec };
}

/**
 * Returns the cardinal directions in which the tile at (row, col) has an immediate adjacent empty cell.
 */
export function getMovableDirections(
  board: BoardState,
  row: number,
  col: number,
  lockedCoords?: Set<string>
): Direction[] {
  const adj = findAdjacentEmptyCells(board, row, col, lockedCoords);
  const dirs: Direction[] = [];
  for (const ec of adj) {
    const dr = ec.row - row;
    const dc = ec.col - col;
    if (dr === -1 && dc === 0) dirs.push('N');
    else if (dr === 0 && dc === 1) dirs.push('E');
    else if (dr === 1 && dc === 0) dirs.push('S');
    else if (dr === 0 && dc === -1) dirs.push('W');
  }
  return dirs;
}

/**
 * Finds whether sliding the tile at (row, col) in `dir` can push 1 or more unlocked movable tiles
 * into an unlocked empty space along that row/column.
 */
export function findSlideChainInDirection(
  board: BoardState,
  row: number,
  col: number,
  dir: Direction,
  lockedCoords?: Set<string>
): { cells: Array<{ row: number; col: number }>; emptyRow: number; emptyCol: number } | null {
  if (row < 0 || row >= board.size || col < 0 || col >= board.size) return null;
  if (lockedCoords && lockedCoords.has(`${row},${col}`)) return null;
  const startTile = board.grid[row][col];
  if (startTile.fixed || startTile.kind === 'empty') return null;

  const { dr, dc } = DIR_DELTA[dir];
  const cells: Array<{ row: number; col: number }> = [{ row, col }];
  let r = row + dr;
  let c = col + dc;

  while (r >= 0 && r < board.size && c >= 0 && c < board.size) {
    if (lockedCoords && lockedCoords.has(`${r},${c}`)) return null;
    const tile = board.grid[r][c];
    if (tile.kind === 'empty') {
      return { cells, emptyRow: r, emptyCol: c };
    }
    if (tile.fixed) return null;
    cells.push({ row: r, col: c });
    r += dr;
    c += dc;
  }

  return null;
}

/**
 * Slides the tile at (row, col) in the specified cardinal direction `dir` (including pushing
 * any unlocked movable tiles in front of it into an empty space along the same row/column).
 * Returns the list of moved tiles with their source and destination coordinates.
 */
export function slideTileInDirection(
  board: BoardState,
  row: number,
  col: number,
  dir: Direction,
  recordUndo = true,
  lockedCoords?: Set<string>
): Array<{ tileId: number; fromRow: number; fromCol: number; toRow: number; toCol: number }> {
  const chain = findSlideChainInDirection(board, row, col, dir, lockedCoords);
  if (!chain) return [];

  const moved: Array<{ tileId: number; fromRow: number; fromCol: number; toRow: number; toCol: number }> = [];
  let targetRow = chain.emptyRow;
  let targetCol = chain.emptyCol;

  // Slide from the tile closest to the empty cell backwards to (row, col)
  for (let i = chain.cells.length - 1; i >= 0; i--) {
    const cell = chain.cells[i];
    const tile = board.grid[cell.row][cell.col];
    const res = slideTile(board, cell.row, cell.col, recordUndo, lockedCoords, {
      row: targetRow,
      col: targetCol,
    });
    if (!res) break;
    moved.push({
      tileId: tile.id,
      fromRow: cell.row,
      fromCol: cell.col,
      toRow: res.toRow,
      toCol: res.toCol,
    });
    targetRow = cell.row;
    targetCol = cell.col;
  }

  return moved;
}

export function generateSolvableBoard(
  stage: StageDef,
  mode: PlayMode = 'normal',
  lastVariantId?: string
): BoardState {
  let chosenVariantId: string | undefined;
  if (stage.randomVariants && stage.randomVariants.length > 0) {
    const pool =
      stage.randomVariants.length > 1 && lastVariantId
        ? stage.randomVariants.filter((v) => v.id !== lastVariantId)
        : stage.randomVariants;
    const pick = pool[Math.floor(Math.random() * pool.length)] ?? stage.randomVariants[0];
    chosenVariantId = pick.id;
  }
  const board = buildSolvedBoard(stage, mode, chosenVariantId);
  let lastMovedTileId = -1;
  const emptyMoveCounts = board.emptyCells.map(() => 0);

  const attemptShuffle = (steps: number) => {
    for (let i = 0; i < steps; i++) {
      // Balance shuffle moves across all empty spaces so multiple areas become playable
      const emptyOrder = board.emptyCells
        .map((_, idx) => ({ idx, count: emptyMoveCounts[idx] + Math.random() * 0.6 }))
        .sort((a, b) => a.count - b.count);

      let moved = false;
      for (const entry of emptyOrder) {
        const emptyCell = board.emptyCells[entry.idx];
        const neighbors: Array<{ r: number; c: number; tileId: number }> = [];
        for (const dir of ['N', 'E', 'S', 'W'] as Direction[]) {
          const nr = emptyCell.row + DIR_DELTA[dir].dr;
          const nc = emptyCell.col + DIR_DELTA[dir].dc;
          if (nr < 0 || nr >= board.size || nc < 0 || nc >= board.size) continue;
          const tile = board.grid[nr][nc];
          if (!tile.fixed && tile.kind !== 'empty' && tile.id !== lastMovedTileId) {
            neighbors.push({ r: nr, c: nc, tileId: tile.id });
          }
        }
        if (neighbors.length === 0) continue;
        const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
        const res = slideTile(board, pick.r, pick.c, true, undefined, {
          row: emptyCell.row,
          col: emptyCell.col,
        });
        if (res) {
          lastMovedTileId = pick.tileId;
          emptyMoveCounts[entry.idx]++;
          moved = true;
          break;
        }
      }
      if (!moved) break;
    }
  };

  // In Rush Mode, keep shuffle count exciting yet fair for real-time solving.
  // With multiple empty spaces, distribute a few extra gentle shuffles across the spaces.
  const baseShuffles =
    mode === 'rush' ? Math.max(10, Math.min(18, stage.shuffleMoves + 4)) : stage.shuffleMoves;
  const emptyBonus = board.emptyCells.length >= 3 ? 4 : board.emptyCells.length === 2 ? 2 : 0;
  const targetShuffles = Math.min(22, baseShuffles + emptyBonus);
  attemptShuffle(targetShuffles);

  // Scramble rotatable gear panels in a guaranteed-solvable way
  const scrambledGroups = new Set<string>();
  for (let r = 0; r < board.size; r++) {
    for (let c = 0; c < board.size; c++) {
      const t = board.grid[r][c];
      if (!t.rotatable) continue;
      if (t.gearGroup) {
        if (scrambledGroups.has(t.gearGroup)) continue;
        scrambledGroups.add(t.gearGroup);
        // Check if every tile in this linked group is straight (180 deg would be a no-op!)
        let allStraight = true;
        for (let rr = 0; rr < board.size; rr++) {
          for (let cc = 0; cc < board.size; cc++) {
            const g = board.grid[rr][cc];
            if (g.rotatable && g.gearGroup === t.gearGroup) {
              if (g.kind !== 'straight_ns' && g.kind !== 'straight_ew') {
                allStraight = false;
              }
            }
          }
        }
        const turns = allStraight ? 1 : 1 + Math.floor(Math.random() * 3);
        for (let k = 0; k < turns; k++) {
          rotateTile(board, r, c);
        }
      } else {
        const isStraight = t.kind === 'straight_ns' || t.kind === 'straight_ew';
        const turns = isStraight ? 1 : 1 + Math.floor(Math.random() * 3);
        for (let k = 0; k < turns; k++) {
          rotateTile(board, r, c);
        }
      }
    }
  }

  // Ensure the shuffled board always requires sliding or rotating to solve
  let retries = 0;
  while (evaluateRoute(board).status === 'valid' && retries < 24) {
    attemptShuffle(10);
    retries++;
  }
  return board;
}

export function getHintTile(
  board: BoardState,
  lockedCoords?: Set<string>
): { row: number; col: number; action: 'slide' | 'rotate' } | null {
  if (board.undoHistory.length > 0) {
    const target = board.undoHistory[board.undoHistory.length - 1];
    const adj = findAdjacentEmptyCells(board, target.row, target.col, lockedCoords);
    if (adj.some((e) => e.row === target.toRow && e.col === target.toCol)) {
      return { row: target.row, col: target.col, action: 'slide' };
    }
    if (adj.length > 0) {
      return { row: target.row, col: target.col, action: 'slide' };
    }
  }
  for (let r = 0; r < board.size; r++) {
    for (let c = 0; c < board.size; c++) {
      const t = board.grid[r][c];
      if (!t.rotatable || !canRotateTile(board, r, c, lockedCoords)) continue;
      const rot = ((t.rotationSteps ?? 0) % 4 + 4) % 4;
      const isStraight = t.kind === 'straight_ns' || t.kind === 'straight_ew';
      const needsTurn = isStraight ? rot % 2 !== 0 : rot !== 0;
      if (needsTurn) {
        return { row: r, col: c, action: 'rotate' };
      }
    }
  }
  for (const ec of board.emptyCells) {
    for (const dir of ['N', 'E', 'S', 'W'] as Direction[]) {
      const nr = ec.row + DIR_DELTA[dir].dr;
      const nc = ec.col + DIR_DELTA[dir].dc;
      if (canSlideTile(board, nr, nc, lockedCoords)) {
        return { row: nr, col: nc, action: 'slide' };
      }
    }
  }
  return null;
}

export function findWarpPartner(
  board: BoardState,
  pairId: string,
  fromR: number,
  fromC: number
): { row: number; col: number; tile: TileData } | null {
  for (let r = 0; r < board.size; r++) {
    for (let c = 0; c < board.size; c++) {
      if (r === fromR && c === fromC) continue;
      const t = board.grid[r][c];
      if (t.kind === 'warp' && t.warpPair === pairId) {
        return { row: r, col: c, tile: t };
      }
    }
  }
  return null;
}

function switchBit(id: string): number {
  switch (id) {
    case 'A': return 1;
    case 'B': return 2;
    case 'C': return 4;
    case 'M': return 8;
    default: return 0;
  }
}

function maskToSwitchSet(mask: number): Set<string> {
  const s = new Set<string>();
  if (mask & 1) s.add('A');
  if (mask & 2) s.add('B');
  if (mask & 4) s.add('C');
  if (mask & 8) s.add('M');
  return s;
}

/**
 * Exact rail graph evaluation from Start -> Waypoint 1 -> ... -> Waypoint N -> Goal.
 * Uses BFS over state (row, col, enterDir, nextWaypointOrder, switchMask) so T-junctions,
 * Cross tiles, Lava Bridge Switches, and Color Signal Gates are evaluated accurately!
 */
export function evaluateRoute(board: BoardState): RouteEvaluation {
  let startR = -1;
  let startC = -1;
  for (let r = 0; r < board.size; r++) {
    for (let c = 0; c < board.size; c++) {
      if (board.grid[r][c].kind === 'start') {
        startR = r;
        startC = c;
      }
    }
  }

  const connectedCoords = new Set<string>();
  const allActivatedSwitches = new Set<string>();
  if (startR < 0) {
    return {
      status: 'incomplete',
      steps: [],
      reachedWaypoints: [],
      connectedCoords,
      activatedSwitches: allActivatedSwitches,
      message: 'スタート駅が見つかりません。',
    };
  }

  const startTile = board.grid[startR][startC];
  const startDirs = getTileConnections(startTile);
  connectedCoords.add(`${startR},${startC}`);

  interface SearchNode {
    row: number;
    col: number;
    enterDir: Direction | null;
    nextWp: number;
    switchMask: number;
    steps: PathStep[];
    visitedEdgeKeys: Set<string>;
  }

  const queue: SearchNode[] = [];
  const bestStateVisited = new Set<string>();

  for (const exitDir of startDirs) {
    const firstStep: PathStep = {
      row: startR,
      col: startC,
      enterDir: null,
      exitDir,
      isStation: true,
      stationName: startTile.stationName,
    };
    const nr = startR + DIR_DELTA[exitDir].dr;
    const nc = startC + DIR_DELTA[exitDir].dc;
    if (nr >= 0 && nr < board.size && nc >= 0 && nc < board.size) {
      const nextTile = board.grid[nr][nc];
      const enterFrom = OPPOSITE_DIR[exitDir];
      if (getTileConnections(nextTile).includes(enterFrom)) {
        queue.push({
          row: nr,
          col: nc,
          enterDir: enterFrom,
          nextWp: 1,
          switchMask: 0,
          steps: [firstStep],
          visitedEdgeKeys: new Set([`${startR},${startC}->${nr},${nc}`]),
        });
      }
    }
  }

  let reachedGoalOutOfOrder = false;
  let wrongWaypointHit = false;
  let blockedByGate: 'lava' | 'signal' | 'pressure' | 'starbridge' | 'oneway' | undefined;
  let longestPartial: SearchNode | null = null;
  const maxReachedWaypoints = new Set<number>();

  while (queue.length > 0) {
    const node = queue.shift()!;
    const tile = board.grid[node.row][node.col];

    // Check directional one-way track constraint
    if (tile.oneWayExit && node.enterDir !== OPPOSITE_DIR[tile.oneWayExit]) {
      blockedByGate = 'oneway';
      continue;
    }

    // Check if tile is a gated bridge or signal/pressure/star gate
    if (tile.gateId) {
      const reqBit = switchBit(tile.gateId);
      if ((node.switchMask & reqBit) === 0) {
        blockedByGate = tile.gateVisual ?? 'lava';
        continue;
      }
    }

    connectedCoords.add(`${node.row},${node.col}`);

    // Activate switch if present
    let switchMask = node.switchMask;
    if (tile.switchId) {
      switchMask |= switchBit(tile.switchId);
      allActivatedSwitches.add(tile.switchId);
    }

    const hasVisitedEvent = node.steps.some((step) => step.isSpecialEvent) || Boolean(tile.isSpecialEvent);
    const hasUsedBonusBranch = node.steps.some((step) => step.branchChoice === 1);
    const stateKey = `${node.row},${node.col},${node.enterDir},${node.nextWp},${switchMask},${hasVisitedEvent ? 1 : 0},${hasUsedBonusBranch ? 1 : 0}`;
    if (bestStateVisited.has(stateKey)) continue;
    bestStateVisited.add(stateKey);

    if (!longestPartial || node.steps.length > longestPartial.steps.length) {
      longestPartial = node;
    }

    // Check Goal
    if (tile.kind === 'goal') {
      const finalSteps: PathStep[] = [
        ...node.steps,
        {
          row: node.row,
          col: node.col,
          enterDir: node.enterDir,
          exitDir: null,
          isStation: true,
          stationName: tile.stationName,
          isGoal: true,
        },
      ];
      if (node.nextWp > board.waypointCount) {
        const allWps: number[] = [];
        for (let i = 1; i <= board.waypointCount; i++) allWps.push(i);
        const visitedSpecialEvent = finalSteps.some((s) => s.isSpecialEvent);
        const usedBonusBranch = finalSteps.some((s) => s.branchChoice === 1);
        return {
          status: 'valid',
          steps: finalSteps,
          reachedWaypoints: allWps,
          connectedCoords,
          activatedSwitches: maskToSwitchSet(switchMask),
          visitedSpecialEvent,
          usedBonusBranch,
          message: visitedSpecialEvent
            ? '✨ バッチリ！🎁スペシャルイベント駅も通る最高ルートが完成！「出発！」を押そう！'
            : 'バッチリ！すべての駅が順番につながったよ！「出発！」を押そう！',
        };
      } else {
        reachedGoalOutOfOrder = true;
        continue;
      }
    }

    // Check Waypoint
    let nextWp = node.nextWp;
    if (tile.kind === 'waypoint' && tile.waypointOrder) {
      if (tile.waypointOrder === nextWp) {
        maxReachedWaypoints.add(tile.waypointOrder);
        nextWp++;
      } else if (tile.waypointOrder > nextWp) {
        wrongWaypointHit = true;
      }
    }

    // Handle Warp Tunnel
    if (tile.kind === 'warp' && tile.warpPair) {
      const partner = findWarpPartner(board, tile.warpPair, node.row, node.col);
      if (partner) {
        const partnerDirs = getTileConnections(partner.tile);
        for (const pExit of partnerDirs) {
          const pr = partner.row + DIR_DELTA[pExit].dr;
          const pc = partner.col + DIR_DELTA[pExit].dc;
          if (pr < 0 || pr >= board.size || pc < 0 || pc >= board.size) continue;
          const destTile = board.grid[pr][pc];
          const destEnter = OPPOSITE_DIR[pExit];
          if (!getTileConnections(destTile).includes(destEnter)) continue;
          const edgeKey = `${partner.row},${partner.col}->${pr},${pc}`;
          if (node.visitedEdgeKeys.has(edgeKey)) continue;
          connectedCoords.add(`${partner.row},${partner.col}`);
          const nextVisited = new Set(node.visitedEdgeKeys);
          nextVisited.add(edgeKey);
          queue.push({
            row: pr,
            col: pc,
            enterDir: destEnter,
            nextWp,
            switchMask,
            steps: [
              ...node.steps,
              {
                row: node.row,
                col: node.col,
                enterDir: node.enterDir,
                exitDir: null,
                isStation: false,
                isWarpJump: true,
              },
              {
                row: partner.row,
                col: partner.col,
                enterDir: null,
                exitDir: pExit,
                isStation: false,
                isWarpJump: true,
              },
            ],
            visitedEdgeKeys: nextVisited,
          });
        }
      }
      continue;
    }

    // Standard track / waypoint / switch / gate / one-way / branchJunction continuation
    let conns: Direction[];
    let branchChoice: 0 | 1 | undefined;
    if (tile.branchJunction) {
      const bj = tile.branchJunction;
      if (node.enterDir === bj.entry) {
        conns = [bj.exits[bj.selected]];
        branchChoice = bj.selected;
      } else if (node.enterDir === bj.exits[bj.selected]) {
        conns = [bj.entry];
        branchChoice = bj.selected;
      } else {
        conns = [];
      }
    } else if (tile.oneWayExit) {
      conns = [tile.oneWayExit];
    } else {
      conns = getTileConnections(tile);
    }

    for (const exitDir of conns) {
      if (exitDir === node.enterDir) continue;
      const nr = node.row + DIR_DELTA[exitDir].dr;
      const nc = node.col + DIR_DELTA[exitDir].dc;
      if (nr < 0 || nr >= board.size || nc < 0 || nc >= board.size) continue;
      const nextTile = board.grid[nr][nc];
      const nextEnter = OPPOSITE_DIR[exitDir];
      if (!getTileConnections(nextTile).includes(nextEnter)) continue;
      const edgeKey = `${node.row},${node.col}->${nr},${nc}`;
      if (node.visitedEdgeKeys.has(edgeKey)) continue;
      const nextVisited = new Set(node.visitedEdgeKeys);
      nextVisited.add(edgeKey);
      queue.push({
        row: nr,
        col: nc,
        enterDir: nextEnter,
        nextWp,
        switchMask,
        steps: [
          ...node.steps,
          {
            row: node.row,
            col: node.col,
            enterDir: node.enterDir,
            exitDir,
            isStation: tile.kind === 'waypoint',
            stationName: tile.stationName,
            waypointOrder: tile.waypointOrder,
            activatesSwitch: tile.switchId,
            gateId: tile.gateId,
            isRestStop: tile.isRestStop,
            isSpecialEvent: tile.isSpecialEvent,
            branchChoice,
          },
        ],
        visitedEdgeKeys: nextVisited,
      });
    }
  }

  const reachedList = Array.from(maxReachedWaypoints).sort((a, b) => a - b);
  if (blockedByGate === 'lava') {
    return {
      status: 'incomplete',
      steps: longestPartial?.steps ?? [],
      reachedWaypoints: reachedList,
      connectedCoords,
      activatedSwitches: allActivatedSwitches,
      blockedByGate,
      message: '🔥スイッチを先に通ってから溶岩ブリッジ(🌋)をわたろう！',
    };
  }
  if (blockedByGate === 'signal') {
    return {
      status: 'incomplete',
      steps: longestPartial?.steps ?? [],
      reachedWaypoints: reachedList,
      connectedCoords,
      activatedSwitches: allActivatedSwitches,
      blockedByGate,
      message: '🔑同じ色の信号キーを通ってから信号ゲート(🚦)を進もう！',
    };
  }
  if (blockedByGate === 'pressure') {
    return {
      status: 'incomplete',
      steps: longestPartial?.steps ?? [],
      reachedWaypoints: reachedList,
      connectedCoords,
      activatedSwitches: allActivatedSwitches,
      blockedByGate,
      message: '🫧真珠バルブを先に通ってから水圧ゲート(🌊)を進もう！',
    };
  }
  if (blockedByGate === 'starbridge') {
    return {
      status: 'incomplete',
      steps: longestPartial?.steps ?? [],
      reachedWaypoints: reachedList,
      connectedCoords,
      activatedSwitches: allActivatedSwitches,
      blockedByGate,
      message: '⭐星スイッチを先に通ってからスターブリッジ(✨)をわたろう！',
    };
  }
  if (blockedByGate === 'oneway') {
    return {
      status: 'incomplete',
      steps: longestPartial?.steps ?? [],
      reachedWaypoints: reachedList,
      connectedCoords,
      activatedSwitches: allActivatedSwitches,
      blockedByGate,
      message: '▶一方通行レールの矢印の向きに合わせて線路をつなごう！',
    };
  }
  if (reachedGoalOutOfOrder || wrongWaypointHit) {
    return {
      status: 'wrong_order',
      steps: longestPartial?.steps ?? [],
      reachedWaypoints: reachedList,
      connectedCoords,
      activatedSwitches: allActivatedSwitches,
      message: '駅の順番がちがうよ！① → ② … の順番で通るように線路をつなぎ直そう！',
    };
  }

  return {
    status: 'incomplete',
    steps: longestPartial?.steps ?? [],
    reachedWaypoints: reachedList,
    connectedCoords,
    activatedSwitches: allActivatedSwitches,
    message: '線路がまだゴールまでつながっていないよ！光るパネルを動かしてみよう。',
  };
}

/**
 * Builds the initial Start step for dynamic Rush Mode train departure.
 */
export function buildStartStep(board: BoardState): PathStep | null {
  for (let r = 0; r < board.size; r++) {
    for (let c = 0; c < board.size; c++) {
      const t = board.grid[r][c];
      if (t.kind === 'start') {
        const dirs = getTileConnections(t);
        return {
          row: r,
          col: c,
          enterDir: null,
          exitDir: dirs[0] ?? 'E',
          isStation: true,
          stationName: t.stationName,
        };
      }
    }
  }
  return null;
}

/**
 * Resolves the next tile step dynamically from the LIVE board during ドキドキモード.
 * Returns either the next PathStep(s) or a derail reason if the track ahead is disconnected/blocked.
 */
export function resolveNextDynamicStep(
  board: BoardState,
  currentStep: PathStep,
  activeSwitches: Set<string>
): { ok: true; nextSteps: PathStep[] } | { ok: false; reason: string } {
  const curTile = board.grid[currentStep.row]?.[currentStep.col];
  if (!curTile) {
    return { ok: false, reason: '線路が途切れた！' };
  }

  // Handle Warp Tunnel exit
  if (curTile.kind === 'warp' && curTile.warpPair && currentStep.exitDir === null) {
    const partner = findWarpPartner(board, curTile.warpPair, currentStep.row, currentStep.col);
    if (!partner) {
      return { ok: false, reason: 'ワープ先が見つからない！' };
    }
    const partnerExit = getTileConnections(partner.tile)[0] ?? null;
    if (!partnerExit) {
      return { ok: false, reason: 'ワープ先の線路がつながっていない！' };
    }
    return {
      ok: true,
      nextSteps: [
        {
          row: partner.row,
          col: partner.col,
          enterDir: null,
          exitDir: partnerExit,
          isStation: false,
          isWarpJump: true,
        },
      ],
    };
  }

  const exitDir = currentStep.exitDir;
  if (!exitDir) {
    return { ok: false, reason: '線路が途切れた！' };
  }

  const nr = currentStep.row + DIR_DELTA[exitDir].dr;
  const nc = currentStep.col + DIR_DELTA[exitDir].dc;
  if (nr < 0 || nr >= board.size || nc < 0 || nc >= board.size) {
    return { ok: false, reason: '線路が途切れた！' };
  }

  const nextTile = board.grid[nr][nc];
  const enterFrom = OPPOSITE_DIR[exitDir];
  const nextConns = getTileConnections(nextTile);
  if (!nextConns.includes(enterFrom)) {
    return { ok: false, reason: '線路が途切れた！' };
  }

  // Check directional one-way track
  if (nextTile.oneWayExit && enterFrom !== OPPOSITE_DIR[nextTile.oneWayExit]) {
    return { ok: false, reason: '一方通行レールに逆走してしまった！矢印の向きに入ろう！' };
  }

  // Check lava bridge / color signal / pressure gate / starlight bridge requirement
  if (nextTile.gateId && !activeSwitches.has(nextTile.gateId)) {
    const reason =
      nextTile.gateVisual === 'signal'
        ? '信号ゲートが閉じている！先に🔑を通ろう！'
        : nextTile.gateVisual === 'pressure'
          ? '水圧ゲートが閉じている！先に🫧真珠バルブを通ろう！'
          : nextTile.gateVisual === 'starbridge'
            ? 'スターブリッジが未展開！先に⭐星スイッチを通ろう！'
            : '溶岩ブリッジが閉じている！先に🔥スイッチを踏もう！';
    return { ok: false, reason };
  }

  if (nextTile.kind === 'goal') {
    return {
      ok: true,
      nextSteps: [
        {
          row: nr,
          col: nc,
          enterDir: enterFrom,
          exitDir: null,
          isStation: true,
          stationName: nextTile.stationName,
          isGoal: true,
        },
      ],
    };
  }

  if (nextTile.kind === 'warp') {
    return {
      ok: true,
      nextSteps: [
        {
          row: nr,
          col: nc,
          enterDir: enterFrom,
          exitDir: null,
          isStation: false,
          isWarpJump: true,
        },
      ],
    };
  }

  // Switchable Branch Junction: strictly follow the currently toggled branch!
  if (nextTile.branchJunction) {
    const bj = nextTile.branchJunction;
    let bjExit: Direction | null = null;
    if (enterFrom === bj.entry) {
      bjExit = bj.exits[bj.selected];
    } else if (enterFrom === bj.exits[bj.selected]) {
      bjExit = bj.entry;
    }
    if (!bjExit) {
      return { ok: false, reason: '分岐ポイントが別の向きに切り替わっているよ！' };
    }
    return {
      ok: true,
      nextSteps: [
        {
          row: nr,
          col: nc,
          enterDir: enterFrom,
          exitDir: bjExit,
          isStation: false,
          branchChoice: bj.selected,
        },
      ],
    };
  }

  const exitCandidates = nextConns.filter((d) => d !== enterFrom);
  if (exitCandidates.length === 0) {
    return { ok: false, reason: '線路が途切れた！' };
  }

  // Prefer an exit that is currently connected to a neighboring tile (and respects one-way tracks);
  // if straight-ahead is connected, prefer it
  let chosenExit = exitCandidates[0];
  if (exitCandidates.length > 1) {
    const straightDir = OPPOSITE_DIR[enterFrom];
    const connectedCandidates = exitCandidates.filter((d) => {
      const tr = nr + DIR_DELTA[d].dr;
      const tc = nc + DIR_DELTA[d].dc;
      if (tr < 0 || tr >= board.size || tc < 0 || tc >= board.size) return false;
      const nb = board.grid[tr][tc];
      if (!getTileConnections(nb).includes(OPPOSITE_DIR[d])) return false;
      if (nb.oneWayExit && nb.oneWayExit !== d) return false;
      return true;
    });
    if (connectedCandidates.length === 1) {
      chosenExit = connectedCandidates[0];
    } else if (connectedCandidates.includes(straightDir)) {
      chosenExit = straightDir;
    } else if (connectedCandidates.length > 0) {
      chosenExit = connectedCandidates[0];
    }
  }

  return {
    ok: true,
    nextSteps: [
      {
        row: nr,
        col: nc,
        enterDir: enterFrom,
        exitDir: chosenExit,
        isStation: nextTile.kind === 'waypoint',
        stationName: nextTile.stationName,
        waypointOrder: nextTile.waypointOrder,
        activatesSwitch: nextTile.switchId,
        gateId: nextTile.gateId,
        isRestStop: nextTile.isRestStop,
        isSpecialEvent: nextTile.isSpecialEvent,
      },
    ],
  };
}
