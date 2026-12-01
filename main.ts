// Entry: Steady Ladder — Tokenized Stock Race Bot
// Competition: stocks-race-24h-20261201-0400
// Strategy: laddered buy-and-hold on four tokenized stocks (NVDAX, QQQX, SPYX,
//   TSLAX). The bot buys equal-weight tranches on a fixed schedule early in the
//   window, holds them to the end, and only sells everything if equity falls
//   2.5% below its peak (a crash guard for the live race). One-minute trend
//   signals on these names are mostly noise, so the bot does not chase crosses:
//   it takes the market's drift and pays as little as possible for it.
// Revision: header reviewed in a separate revision pass; no strategy logic,
//   parameters, or trading behavior changed.

import { runBars } from './vendor/makefun-bars.ts';
import type { BarsState } from './vendor/makefun-bars.ts';

// How much of the $1,000 goes in per tranche, per symbol, in micro-USDC.
const TRANCHE_USDC = 31_000_000n; // $31
// Tranches are placed every 30 bars; 8 of them fill the $250-per-symbol target.
const TRANCHE_GAP_BARS = 30;
const TRANCHE_COUNT = 8;
// Keep this much cash back so the last tranche never runs dry on fees.
const CASH_RESERVE = 1_000_000n; // $1
// Do not place a buy smaller than this (the harness minimum is $1).
const MIN_BUY = 5_000_000n; // $5
// Crash guard: sell everything once equity drops this far below its peak.
const STOP_NUM = 975n; // 97.5%
const STOP_DEN = 1000n;
const MAX_SLIPPAGE_BPS = 100;

const SYMBOLS = ['NVDAX', 'QQQX', 'SPYX', 'TSLAX'] as const;

let peakEquity = 0n;
let stoppedOut = false;

await runBars({
  onBatch(state: BarsState) {
    if (state.warmingUp) return [];

    // Track the high-water mark of equity for the crash guard.
    if (state.equity > peakEquity) peakEquity = state.equity;

    // Crash guard: once equity is 2.5% under its peak, flatten everything and
    // stay out for the rest of the window.
    if (!stoppedOut && state.equity * STOP_DEN < peakEquity * STOP_NUM) {
      stoppedOut = true;
      const orders = [];
      for (const symbol of SYMBOLS) {
        const held = state.positions.get(symbol);
        if (held !== undefined && held.qty > 0n) {
          orders.push({
            side: 'sell' as const,
            symbol,
            qty: held.qty,
            max_slippage_bps: MAX_SLIPPAGE_BPS,
          });
        }
      }
      return orders;
    }
    if (stoppedOut) return [];

    // Ladder schedule, counted from the first scored bar.
    const t = state.seq - state.warmupBars;
    if (t < 0 || t % TRANCHE_GAP_BARS !== 0) return [];
    const trancheIndex = t / TRANCHE_GAP_BARS;
    if (trancheIndex >= TRANCHE_COUNT) return [];

    // One tranche per symbol, sized down only if cash is nearly gone.
    const orders = [];
    for (const symbol of SYMBOLS) {
      const room = state.cash - CASH_RESERVE;
      if (room < MIN_BUY) break;
      const amount = TRANCHE_USDC < room ? TRANCHE_USDC : room;
      if (amount < MIN_BUY) continue;
      orders.push({
        side: 'buy' as const,
        symbol,
        notional_quote_units: amount,
        max_slippage_bps: MAX_SLIPPAGE_BPS,
      });
    }
    return orders;
  },
});
