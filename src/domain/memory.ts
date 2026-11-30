import { Random, shuffle } from './random';

export const MAX_MEMORY_LEVEL = 4;

/** 段階ごとの組の数。カードの枚数はこの 2 倍。 */
const PAIRS_BY_LEVEL: Record<number, number> = { 1: 6, 2: 8, 3: 10, 4: 12 };

const SYMBOLS = ['🍎', '🐟', '🌙', '⭐', '🌸', '🚲', '🎈', '🍙', '🐱', '☂️', '🔔', '🍀'];

export type Card = {
  id: number;
  symbol: string;
};

export function pairsFor(level: number): number {
  const clamped = Math.min(Math.max(Math.round(level), 1), MAX_MEMORY_LEVEL);
  return PAIRS_BY_LEVEL[clamped];
}

export function makeDeck(level: number, random: Random): Card[] {
  const symbols = SYMBOLS.slice(0, pairsFor(level));
  const cards = [...symbols, ...symbols].map((symbol, id) => ({ id, symbol }));
  return shuffle(random, cards);
}

export type MemoryState = {
  deck: Card[];
  /** 表になっていて、まだ組になっていないカードの id（0〜2 枚）。 */
  faceUp: number[];
  /** 組になったカードの id。 */
  matched: number[];
  /** 2 枚めくった回数。 */
  moves: number;
};

export function startMemory(deck: Card[]): MemoryState {
  return { deck, faceUp: [], matched: [], moves: 0 };
}

/**
 * カードを 1 枚めくる。2 枚が表のとき、組になっていないものは
 * closeMismatch で伏せるまで、ほかのカードをめくれない。
 */
export function flip(state: MemoryState, cardId: number): MemoryState {
  if (state.faceUp.length >= 2 || state.faceUp.includes(cardId) || state.matched.includes(cardId)) {
    return state;
  }
  const faceUp = [...state.faceUp, cardId];
  if (faceUp.length < 2) {
    return { ...state, faceUp };
  }
  const [first, second] = faceUp.map((id) => state.deck.find((card) => card.id === id));
  const moves = state.moves + 1;
  if (first !== undefined && second !== undefined && first.symbol === second.symbol) {
    return { ...state, faceUp: [], matched: [...state.matched, first.id, second.id], moves };
  }
  return { ...state, faceUp, moves };
}

/** 組にならなかった 2 枚を伏せる。 */
export function closeMismatch(state: MemoryState): MemoryState {
  return state.faceUp.length === 2 ? { ...state, faceUp: [] } : state;
}

export function isCleared(state: MemoryState): boolean {
  return state.matched.length === state.deck.length;
}

/**
 * 次の段階に上がる手数。組の数の 2 倍とする。
 * 見たカードを忘れない人でも、平均で組の数の約 1.5 倍の手数がかかるため、それより余裕を持たせる。
 */
export function promoteMovesFor(level: number): number {
  return pairsFor(level) * 2;
}

export function nextMemoryLevel(level: number, moves: number): number {
  const promoted = moves <= promoteMovesFor(level);
  return promoted ? Math.min(level + 1, MAX_MEMORY_LEVEL) : level;
}
