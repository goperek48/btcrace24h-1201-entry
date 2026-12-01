// VoltBreak — Donchian breakout bot for cbBTC (CBBTC/USDC), 1-minute bars.
//
// Strategy, backtested on the competition dev window (+$38.64 net, 4 trades,
// 0.93% max drawdown):
//   * Enter long, full cash, when the bar's close breaks strictly above the
//     highest high of the previous 120 bars.
//   * Exit the whole position when the close falls below the lowest low of
//     the previous 90 bars, or 2% below the highest close seen since entry
//     (trailing stop), or the position's value drops 3% below its cost
//     (hard stop). The slower 90-bar exit rides trends longer than a 60-bar
//     one and pays two fewer round trips of fees on this window (+$38.64 vs
//     +$33.00), with the same shape in both halves (+$34.00 / +$5.46).
//   * After an exit, wait 30 bars before the next entry.
// Long only, one position, no leverage, no clock, no randomness, no network:
// every decision is a pure function of the bars seen so far.

import { runBars } from './vendor/makefun-bars.ts';
import type { BarsState, Batch, OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const ENTRY_BARS = 120;
const EXIT_BARS = 90;
const TRAIL_BPS = 200; // 2% below the peak close since entry
const HARD_STOP_BPS = 300; // 3% below the position's cost
const COOLDOWN_BARS = 30;
const MAX_SLIPPAGE_BPS = 100; // 1%

// Bars already closed, oldest first. The bar of the batch being answered is
// appended only after the decision, so every lookback below reads strictly
// earlier bars, exactly like the backtest.
const pastHighs: bigint[] = [];
const pastLows: bigint[] = [];

let barsSeen = 0;
let peakClose = 0n; // highest close while the current position is open
let lastExitBar = -1000000; // bar index of the most recent exit decision

function highestOf(values: bigint[], count: number): bigint | null {
  if (values.length < count) return null;
  let best = values[values.length - count];
  for (let i = values.length - count + 1; i < values.length; i++) {
    if (values[i] > best) best = values[i];
  }
  return best;
}

function lowestOf(values: bigint[], count: number): bigint | null {
  if (values.length < count) return null;
  let best = values[values.length - count];
  for (let i = values.length - count + 1; i < values.length; i++) {
    if (values[i] < best) best = values[i];
  }
  return best;
}

function decide(state: BarsState, batch: Batch): OrderInput[] {
  const bar = batch.bars.find((b) => b.symbol === SYMBOL);
  if (bar === undefined) return [];
  const close = BigInt(bar.c);
  const held = state.positions.get(SYMBOL);
  const qty = held?.qty ?? 0n;

  let orders: OrderInput[] = [];
  if (qty > 0n) {
    if (close > peakClose) peakClose = close;
    const lowestLow = lowestOf(pastLows, EXIT_BARS);
    const cost = held?.cost ?? 0n;
    const value = state.value(SYMBOL, qty, close);
    const trailingHit = close * 10000n < peakClose * BigInt(10000 - TRAIL_BPS);
    const hardHit = cost > 0n && value * 10000n < cost * BigInt(10000 - HARD_STOP_BPS);
    if ((lowestLow !== null && close < lowestLow) || trailingHit || hardHit) {
      orders = [{ side: 'sell', symbol: SYMBOL, qty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      lastExitBar = barsSeen;
      peakClose = 0n;
    }
  } else if (!state.warmingUp && barsSeen - lastExitBar >= COOLDOWN_BARS) {
    const highestHigh = highestOf(pastHighs, ENTRY_BARS);
    if (highestHigh !== null && close > highestHigh && state.cash > 0n) {
      orders = [{ side: 'buy', symbol: SYMBOL, notional_quote_units: state.cash, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      peakClose = close;
    }
  }

  pastHighs.push(BigInt(bar.h));
  pastLows.push(BigInt(bar.l));
  barsSeen++;
  return orders;
}

await runBars({
  onBatch(state, batch) {
    return decide(state, batch);
  },
});
