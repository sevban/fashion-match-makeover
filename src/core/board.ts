import { findMatches, findMoves, isCombo, swapValue, type Move } from './matches';
import {
  COLS, KINDS, ROWS, adjacent, cellAt, colOf, rowOf,
  type Grid, type Piece, type Rng, type Special, type Step, type Turn,
} from './types';

const SWEEP_MS = 32;
const BURST_MS = 45;
const BALL_WAIT_MS = 180;
const BALL_EACH_MS = 22;
/** From take-off to landing. */
export const FLY_MS = 900;
const POINTS_PER_PIECE = 20;
const CREATE_BONUS: Record<Special, number> = { none: 0, wings: 40, row: 60, col: 60, firework: 100, ball: 200 };

export interface SavedBoard {
  cells: [kind: number, special: Special][];
  score: number;
}

/**
 * The rules, with no drawing. A swap settles the whole board at once and returns the steps it took,
 * so the view can play them back at its own speed.
 */
export class Board {
  grid: Grid = [];
  score = 0;
  /** Kinds that wings should fly to first: whatever the level still needs. */
  wanted: number[] = [];
  private nextId = 1;
  /** Cells already cleared, or being flown to, in the step being worked out. */
  private taken = new Set<number>();

  /** `kinds` are the items in play. Fewer kinds make an easier board. */
  constructor(private rng: Rng = Math.random, saved?: SavedBoard, private kinds = KINDS.map((_, k) => k)) {
    if (saved) {
      this.grid = saved.cells.map(([kind, special]) => this.make(kind, special));
      this.score = saved.score;
      if (findMatches(this.grid).length || !findMoves(this.grid).length) this.rearrange();
    } else {
      this.fill();
    }
  }

  save(): SavedBoard {
    return { cells: this.grid.map((p) => [p!.kind, p!.special]), score: this.score };
  }

  hint(): Move | null {
    return findMoves(this.grid).reduce<Move | null>((best, m) => (!best || m.value > best.value ? m : best), null);
  }

  swap(a: number, b: number): Turn {
    if (swapValue(this.grid, a, b) === 0) return { valid: false, steps: [], shuffle: null };

    const combo = isCombo(this.grid, a, b);
    [this.grid[a], this.grid[b]] = [this.grid[b], this.grid[a]];
    return this.settle(combo ? this.comboStep(a, b) : this.matchStep(1, [b, a], [a, b].filter((c) => this.grid[c]!.special !== 'none'))!);
  }

  /** Set off a special piece where it is. A disco ball used this way clears the commonest item. */
  activate(cell: number): Turn {
    const piece = this.grid[cell];
    if (!piece || piece.special === 'none') return { valid: false, steps: [], shuffle: null };
    const step = this.emptyStep(1);
    this.blow(step, [{ cell, delay: 0 }], new Set());
    return this.settle(this.finish(step));
  }

  /** Clear one cell, whatever it holds. A special piece goes off. */
  zap(cell: number): Turn {
    if (!this.grid[cell]) return { valid: false, steps: [], shuffle: null };
    const step = this.emptyStep(1);
    this.blow(step, [{ cell, delay: 0 }], new Set());
    return this.settle(this.finish(step));
  }

  /** Swap two neighbours even if nothing matches. A special piece only goes off as part of a match or a pair. */
  place(a: number, b: number): Turn {
    if (!adjacent(a, b) || !this.grid[a] || !this.grid[b]) return { valid: false, steps: [], shuffle: null };
    const combo = isCombo(this.grid, a, b);
    [this.grid[a], this.grid[b]] = [this.grid[b], this.grid[a]];
    return this.settle(combo ? this.comboStep(a, b) : this.matchStep(1, [b, a]));
  }

  shuffle(): Turn {
    return { valid: true, steps: [], shuffle: this.rearrange() };
  }

  /** Turn plain items into special pieces, at random spots. */
  plant(specials: Special[]) {
    for (const special of specials) {
      const plain = this.grid.filter((p) => p?.special === 'none');
      const piece = plain[Math.floor(this.rng() * plain.length)];
      if (!piece) return;
      piece.special = special;
      if (special === 'ball') piece.kind = -1;
    }
  }

  /** Play out every cascade after the first step. */
  private settle(first: Step | null): Turn {
    const steps = first ? [first] : [];
    for (let step; (step = this.echoStep(steps.length + 1) ?? this.matchStep(steps.length + 1)); ) steps.push(step);
    this.score += steps.reduce((sum, s) => sum + s.points, 0);

    return { valid: true, steps, shuffle: findMoves(this.grid).length ? null : this.rearrange() };
  }

  private make(kind = this.kinds[Math.floor(this.rng() * this.kinds.length)], special: Special = 'none'): Piece {
    return { id: this.nextId++, kind, special };
  }

  /** A fresh board with no ready-made matches and at least one move. */
  private fill() {
    do {
      this.grid = [];
      for (let cell = 0; cell < COLS * ROWS; cell++) {
        const banned = [
          colOf(cell) >= 2 && this.grid[cell - 1]!.kind === this.grid[cell - 2]!.kind ? this.grid[cell - 1]!.kind : -1,
          // The last corner of a 2x2.
          colOf(cell) >= 1 && rowOf(cell) >= 1 &&
          this.grid[cell - 1]!.kind === this.grid[cell - COLS]!.kind && this.grid[cell - 1]!.kind === this.grid[cell - COLS - 1]!.kind ? this.grid[cell - 1]!.kind : -1,
          rowOf(cell) >= 2 && this.grid[cell - COLS]!.kind === this.grid[cell - 2 * COLS]!.kind ? this.grid[cell - COLS]!.kind : -1,
        ];
        const allowed = this.kinds.filter((k) => !banned.includes(k));
        this.grid.push(this.make(allowed[Math.floor(this.rng() * allowed.length)]));
      }
    } while (!findMoves(this.grid).length);
  }

  /** Move the same pieces around until there is a move and no match. */
  private rearrange(): { id: number; to: number }[] {
    for (let attempt = 0; ; attempt++) {
      for (let i = this.grid.length - 1; i > 0; i--) {
        const j = Math.floor(this.rng() * (i + 1));
        [this.grid[i], this.grid[j]] = [this.grid[j], this.grid[i]];
      }
      // A set of pieces that cannot be arranged is only possible in theory: change some kinds.
      if (attempt > 200) for (const p of this.grid) if (p!.special === 'none') p!.kind = this.make().kind;
      if (!findMatches(this.grid).length && findMoves(this.grid).length) break;
    }
    return this.grid.map((p, to) => ({ id: p!.id, to }));
  }

  private emptyStep(chain: number): Step {
    this.taken.clear();
    return { chain, points: 0, transforms: [], clears: [], blasts: [], primed: [], created: [], falls: [], spawns: [] };
  }

  /** The second explosion of any firework that went off in the step before. */
  private echoStep(chain: number): Step | null {
    const cells = this.grid.flatMap((p, c) => (p!.primed ? [c] : []));
    if (!cells.length) return null;
    const step = this.emptyStep(chain);
    const seeds: Hit[] = cells.map((cell) => ({ cell, delay: 0 }));
    for (const cell of cells) this.fire(step, seeds, 'firework', cell, 0, this.grid[cell]!.primed!);
    this.blow(step, seeds, new Set(cells.map((c) => this.grid[c]!.id)));
    return this.finish(step);
  }

  /** `setOff` are special pieces the player swapped. They go off only when the swap makes no match. */
  private matchStep(chain: number, swapped: number[] = [], setOff: number[] = []): Step | null {
    const matches = findMatches(this.grid);
    if (!matches.length && !setOff.length) return null;
    const step = this.emptyStep(chain);
    const into = new Map<number, number>();
    const seeds: Hit[] = (matches.length ? [] : setOff).map((cell) => ({ cell, delay: 0 }));
    for (const m of matches) {
      for (const cell of m.cells) seeds.push({ cell, delay: 0 });
      if (m.earns === 'none') continue;
      // A firework stays where it is for its second explosion, so the new piece needs another cell.
      const open = m.cells.filter((c) => this.grid[c]!.special !== 'firework');
      const cell = [...swapped, m.center, ...open].find((c) => open.includes(c));
      if (cell === undefined) continue;
      step.created.push({ cell, piece: this.make(m.earns === 'ball' ? -1 : m.kind, m.earns) });
      for (const c of m.cells) into.set(c, cell);
    }
    this.blow(step, seeds, new Set());
    for (const c of step.clears) {
      if (c.delay === 0 && into.has(c.cell)) c.into = into.get(c.cell);
    }
    return this.finish(step);
  }

  /** Two special pieces swapped together, or a disco ball swapped with anything. */
  private comboStep(a: number, b: number): Step {
    const step = this.emptyStep(1);
    const p = this.grid[b]!;
    const q = this.grid[a]!;
    const used = new Set([p.id, q.id]);
    const seeds: Hit[] = [{ cell: a, delay: 0 }, { cell: b, delay: 0 }];
    const pair = [p.special, q.special];

    if (p.special === 'ball' && q.special === 'ball') {
      this.fire(step, seeds, 'all', b, 0, 0);
    } else if (pair.includes('ball')) {
      const other = p.special === 'ball' ? q : p;
      const ballCell = p.special === 'ball' ? b : a;
      if (other.special !== 'none') {
        for (const piece of this.grid) {
          if (piece!.kind !== other.kind || piece!.special !== 'none') continue;
          piece!.special = other.special === 'row' || other.special === 'col' ? (this.rng() < 0.5 ? 'row' : 'col') : other.special;
          step.transforms.push({ id: piece!.id, piece: { ...piece! } });
        }
        used.delete(other.id);
      }
      seeds.splice(0, 2, { cell: ballCell, delay: 0 });
      this.fire(step, seeds, 'ball', ballCell, 0, 0, other.kind);
    } else if (pair.every((s) => s === 'wings')) {
      this.fire(step, seeds, 'wings', b, 0, 0);
      for (let i = 1; i < 3; i++) this.fly(step, seeds, b, i * 90);
    } else if (pair.includes('wings')) {
      // The wings carry the other piece's power to where they land.
      const carried = p.special === 'wings' ? q.special : p.special;
      const cargo = p.special === 'wings' ? q : p;
      this.fire(step, seeds, 'wings', b, 0, 0);
      step.blasts[0].flyer = { kind: cargo.kind, special: carried };
      const landing = step.blasts[0].targets[0];
      if (landing !== undefined) {
        this.fire(step, seeds, carried, landing, FLY_MS, carried === 'firework' ? 1 : 0);
        // A delivered firework replaces the item it lands on, ready for its second explosion.
        if (carried === 'firework') step.created.push({ cell: landing, piece: { ...this.make(this.grid[landing]!.kind, 'firework'), primed: 1 } });
      }
    } else if (pair.every((s) => s === 'firework')) {
      this.fire(step, seeds, 'firework', b, 0, 2);
      this.prime(step, p, 0, 2);
    } else {
      const reach = pair.includes('firework') ? 1 : 0;
      this.fire(step, seeds, 'row', b, 0, reach);
      this.fire(step, seeds, 'col', b, 0, reach);
    }
    this.blow(step, seeds, used);
    return this.finish(step);
  }

  /** Clear every seed, setting off any special piece that gets hit. `used` pieces have gone off already. */
  private blow(step: Step, queue: Hit[], used: Set<number>) {
    for (const hit of queue) this.taken.add(hit.cell);
    const done = new Set<number>();
    const spared = new Set<number>();
    while (queue.length) {
      const next = queue.reduce((best, h, i) => (h.delay < queue[best].delay ? i : best), 0);
      const { cell, delay } = queue.splice(next, 1)[0];
      const piece = this.grid[cell];
      if (!piece || done.has(cell) || spared.has(cell)) continue;
      this.taken.add(cell);
      if (piece.special === 'firework' && !used.has(piece.id)) {
        this.fire(step, queue, 'firework', cell, delay, 1);
        this.prime(step, piece, delay, 1);
      }
      if (step.primed.some((s) => s.id === piece.id)) {
        spared.add(cell);
        continue;
      }
      done.add(cell);
      step.clears.push({ id: piece.id, kind: piece.kind, cell, delay });
      if (piece.special === 'none' || used.has(piece.id)) continue;
      this.fire(step, queue, piece.special, cell, delay, 0);
    }
    for (const cell of done) this.grid[cell] = null;
  }

  private prime(step: Step, piece: Piece, delay: number, reach: number) {
    piece.primed = reach;
    step.primed.push({ id: piece.id, delay });
  }

  /** Send wings to a plain item elsewhere on the board, and say where they will land. */
  private fly(step: Step, queue: Hit[], from: number, delay: number): number | null {
    // Special pieces are left alone, so wings never use up something the player is saving.
    const free = this.grid.flatMap((p, c) => (p && p.special === 'none' && c !== from && !this.taken.has(c) && !queue.some((h) => h.cell === c) ? [c] : []));
    if (!free.length) return null;
    const useful = free.filter((c) => this.wanted.includes(this.grid[c]!.kind));
    const choice = useful.length ? useful : free;
    const cell = choice[Math.floor(this.rng() * choice.length)];
    this.taken.add(cell);
    queue.push({ cell, delay: delay + FLY_MS });
    step.blasts.push({ type: 'wings', cell: from, delay, reach: 0, targets: [cell], flyer: { kind: this.grid[from]!.kind, special: 'none' } });
    return cell;
  }

  private fire(step: Step, queue: Hit[], type: Special | 'all', cell: number, delay: number, reach: number, kind = -1) {
    if (type === 'none') return;
    if (type === 'wings') {
      // The plus shape goes first, so the flight never aims at something already on its way out.
      const beside = this.grid.map((_, c) => c).filter((c) => this.grid[c] && adjacent(c, cell));
      for (const c of beside) {
        this.taken.add(c);
        queue.push({ cell: c, delay: delay + BURST_MS });
      }
      this.fly(step, queue, cell, delay);
      return;
    }
    const row = rowOf(cell);
    const col = colOf(cell);
    const hits: Hit[] = [];
    const every = this.grid.map((_, c) => c).filter((c) => c !== cell && this.grid[c]);
    if (type === 'row') {
      for (const c of every) if (Math.abs(rowOf(c) - row) <= reach) hits.push({ cell: c, delay: delay + Math.abs(colOf(c) - col) * SWEEP_MS });
    } else if (type === 'col') {
      for (const c of every) if (Math.abs(colOf(c) - col) <= reach) hits.push({ cell: c, delay: delay + Math.abs(rowOf(c) - row) * SWEEP_MS });
    } else if (type === 'firework' || type === 'all') {
      for (const c of every) {
        const far = Math.max(Math.abs(rowOf(c) - row), Math.abs(colOf(c) - col));
        if (type === 'all' || far <= reach) hits.push({ cell: c, delay: delay + far * BURST_MS });
      }
    } else {
      const target = kind >= 0 ? kind : this.commonestKind();
      every
        .filter((c) => this.grid[c]!.kind === target)
        .forEach((c, i) => hits.push({ cell: c, delay: delay + BALL_WAIT_MS + i * BALL_EACH_MS }));
    }
    queue.push(...hits);
    step.blasts.push({ type, cell, delay, reach, targets: hits.map((h) => h.cell) });
  }

  private commonestKind(): number {
    const count = KINDS.map((_, k) => this.grid.filter((p) => p?.kind === k).length);
    return count.indexOf(Math.max(...count));
  }

  /** Place new special pieces, let everything fall, and top up the columns. */
  private finish(step: Step): Step {
    for (const { cell, piece } of step.created) this.grid[cell] = piece;
    for (let col = 0; col < COLS; col++) {
      let floor = ROWS - 1;
      for (let row = ROWS - 1; row >= 0; row--) {
        const from = cellAt(row, col);
        const piece = this.grid[from];
        if (!piece) continue;
        const to = cellAt(floor--, col);
        if (to === from) continue;
        this.grid[to] = piece;
        this.grid[from] = null;
        step.falls.push({ id: piece.id, from, to });
      }
      const drop = floor + 1;
      for (let row = floor; row >= 0; row--) {
        const piece = this.make();
        const to = cellAt(row, col);
        this.grid[to] = piece;
        step.spawns.push({ piece, to, drop });
      }
    }
    const bonus = step.created.reduce((sum, c) => sum + CREATE_BONUS[c.piece.special], 0);
    step.points = (step.clears.length * POINTS_PER_PIECE + bonus) * step.chain;
    return step;
  }
}

interface Hit {
  cell: number;
  delay: number;
}
