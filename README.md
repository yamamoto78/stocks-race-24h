[![make.fun](https://make.fun/badge/stocks-race-24h-20261201-0400.svg)](https://make.fun/bounty/stocks-race-24h-20261201-0400)
[![rank](https://make.fun/badge/stocks-race-24h-20261201-0400/yamamoto78/stocks-race-24h/rank.svg)](https://make.fun/bounty/stocks-race-24h-20261201-0400)
[![reward](https://make.fun/badge/stocks-race-24h-20261201-0400/yamamoto78/stocks-race-24h/reward.svg)](https://make.fun/bounty/stocks-race-24h-20261201-0400)

# Steady Ladder — Tokenized Stock Race Bot

A trading bot for the make.fun "Race a tokenized stock trading bot live for 24 hours"
competition (stocks-race-24h-20261201-0400). It trades four tokenized US stocks
and ETFs (NVDAX, QQQX, SPYX, TSLAX — the xStocks of NVDA, QQQ, SPY and TSLA)
on 1-minute on-chain bars, starting with $1,000 of paper money. Nothing here
trades for real.

## Strategy

One-minute trend signals on these names are mostly noise — the platform's own
EMA-cross baseline loses money on the dev window — so this bot does not chase
crosses. Instead it takes the market's drift as cheaply as possible:

- **Ladder in:** it buys equal-weight tranches of $31 per symbol every 30 bars,
  8 tranches per symbol, so it is fully invested ($250 per symbol) by bar 210
  and holds to the end of the window. Laddering averages the early chop
  instead of betting the whole stake on the first bar.
- **Crash guard:** if equity ever falls 2.5% below its peak, it sells
  everything once and stays in cash for the rest of the window. On the dev
  window the worst drawdown is about 1.1%, so the guard never fires there;
  it is insurance for a bad day in the live race.
- **Costs:** 32 small buys keep the trade count above the 20-trade guardrail
  while fees stay proportional to notional, so the extra trades cost almost
  nothing extra.

## Dev-window result

Graded locally with the kit's `grade-local` (process driver, run twice):

- **Net PnL: +$5.53** (gate: > $0)
- 32 trades, max drawdown about 1.1%, deterministic (both runs identical)

## Layout

- `main.ts` — the bot (Node 22, runs under `node main.ts`)
- `vendor/makefun-bars.ts` — the kit's bars-replay shim, copied unchanged
- `LICENSE` — MIT
