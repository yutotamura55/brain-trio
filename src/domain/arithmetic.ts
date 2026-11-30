import { Random, randomInt } from './random';

export type Operator = '+' | '-' | '×';

export type Problem = {
  left: number;
  operator: Operator;
  right: number;
  answer: number;
};

export const PROBLEM_COUNT = 20;
export const MAX_ARITHMETIC_LEVEL = 5;

type LevelRule = {
  operators: Operator[];
  /** 足し算・引き算の数の範囲。 */
  addMax: number;
  /** 掛け算の左と右の数の範囲。 */
  mulLeftMax: number;
  mulRightMax: number;
  /** 次の段階に上がる時間（秒）。全問正解が前提。 */
  promoteSeconds: number;
};

const LEVELS: Record<number, LevelRule> = {
  1: { operators: ['+', '-'], addMax: 9, mulLeftMax: 0, mulRightMax: 0, promoteSeconds: 40 },
  2: { operators: ['+', '-', '×'], addMax: 20, mulLeftMax: 9, mulRightMax: 9, promoteSeconds: 50 },
  3: { operators: ['+', '-', '×'], addMax: 50, mulLeftMax: 12, mulRightMax: 9, promoteSeconds: 60 },
  4: { operators: ['+', '-', '×'], addMax: 99, mulLeftMax: 19, mulRightMax: 9, promoteSeconds: 70 },
  5: { operators: ['+', '-', '×'], addMax: 999, mulLeftMax: 99, mulRightMax: 9, promoteSeconds: 90 },
};

function ruleFor(level: number): LevelRule {
  const clamped = Math.min(Math.max(Math.round(level), 1), MAX_ARITHMETIC_LEVEL);
  return LEVELS[clamped];
}

/** 段階に合った問題を作る。引き算の答えは 0 以上にする。 */
export function makeProblem(level: number, random: Random): Problem {
  const rule = ruleFor(level);
  const operator = rule.operators[randomInt(random, 0, rule.operators.length - 1)];
  if (operator === '×') {
    const left = randomInt(random, 2, rule.mulLeftMax);
    const right = randomInt(random, 2, rule.mulRightMax);
    return { left, operator, right, answer: left * right };
  }
  const a = randomInt(random, 1, rule.addMax);
  const b = randomInt(random, 1, rule.addMax);
  if (operator === '+') {
    return { left: a, operator, right: b, answer: a + b };
  }
  const left = Math.max(a, b);
  const right = Math.min(a, b);
  return { left, operator, right, answer: left - right };
}

export function makeProblems(level: number, random: Random): Problem[] {
  return Array.from({ length: PROBLEM_COUNT }, () => makeProblem(level, random));
}

export type ArithmeticResult = {
  level: number;
  correct: number;
  seconds: number;
};

/** 全問正解で、段階の時間より速ければ次の段階に上がる。 */
export function nextArithmeticLevel(result: ArithmeticResult): number {
  const rule = ruleFor(result.level);
  const promoted = result.correct === PROBLEM_COUNT && result.seconds <= rule.promoteSeconds;
  return promoted ? Math.min(result.level + 1, MAX_ARITHMETIC_LEVEL) : result.level;
}

export function promoteSecondsFor(level: number): number {
  return ruleFor(level).promoteSeconds;
}

/** 正答数が多いほど、同じなら時間が短いほどよい。 */
export function isBetterArithmetic(candidate: ArithmeticResult, best: ArithmeticResult | undefined): boolean {
  if (best === undefined) {
    return true;
  }
  if (candidate.correct !== best.correct) {
    return candidate.correct > best.correct;
  }
  return candidate.seconds < best.seconds;
}
