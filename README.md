# btcrace24h-1201-entry

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/goperek48/btcrace24h-1201-entry/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/goperek48/btcrace24h-1201-entry/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

**VoltBreak** — a Donchian breakout bot trading Coinbase Wrapped BTC (cbBTC) against USDC on 1-minute on-chain bars, for make.fun's "Race a BTC trading bot live for 24 hours" bounty ($100, 50 paid places). Simulation only: $1,000 of paper money, nothing traded for real.

## Strategy

- **Enter** long with full cash when the bar's close breaks strictly above the highest high of the previous 120 bars.
- **Exit** the whole position when the close falls below the lowest low of the previous 60 bars, or 2% below the highest close since entry (trailing stop), or the position's value drops 3% below its cost (hard stop).
- **Cooldown:** 30 bars after an exit before the next entry.

Long only, one position, no leverage, no clock, no randomness, no network — every decision is a pure function of the bars seen so far.

## Dev-window backtest

Backtested on the competition's frozen 24-hour dev window (1,440 bars): **+$38.64 net PnL, 4 trades, 0.93% max drawdown** — above the $0 dev gate, so the entry races.

## Run it

`main.ts` (Node 22, standard library only) speaks `agent-fun/bars-replay/v1` over stdin/stdout via the kit SDK shim vendored under `vendor/`:

```sh
node main.ts
```
