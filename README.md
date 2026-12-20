# thinkandwin-Alpaca — Phase 2 (read-only workbench)

Independent, **Alpaca-oriented companion** to the original Schwab-based [thinkandwin](https://github.com/adamk/thinkandwin). **This is not the live trading app and cannot submit any orders, including Alpaca Paper orders.** It contains a usable local spread preview and an optional read-only Alpaca snapshot collector.

## Use it now (Node 20+, no npm install needed)

```bash
npm test
npm run dev
```

Open the printed `http://127.0.0.1:<port>/` address in your browser. It starts with a prominently labeled **synthetic** SPXW example. Pick bull put/bear call, 5/10/20-point width, 5/10/15/20 short delta or manual strike, quantity and assumed entry pricing. Inspect available pairs, bid/ask natural credit, midpoint reference, estimated round-trip fee impact, theoretical max loss and expiration payoff chart. This workbench does **not** simulate broker executions, order fills, or historical strategy profits.

### Optional real Alpaca read-only snapshot

Requires your own Alpaca paper API key/secret (with market-data entitlements where applicable). Credentials stay in the shell environment and the Node collector; **never enter them into the browser or source files.**

```bash
export ALPACA_KEY_ID='YOUR_PAPER_KEY'
export ALPACA_SECRET_KEY='YOUR_PAPER_SECRET'
node src/collect.mjs --date 2026-12-21 --feed opra
```

On a trading day, substitute the relevant date. The command performs only GET requests and writes `local-data/SPXW-YYYY-MM-DD-opra.json`, which is ignored by git. Use the UI button **Load read-only snapshot JSON** to import it. The collector fetches the complete available SPX option chain with pagination and filters same-day PM-settled `SPXW` contracts; missing pages are rejected rather than silently truncated. It also requests `SPX` index spot from a separate subscription-gated endpoint; unavailable index value is clearly labeled rather than replaced with SPY. Use `--account` to *optionally* query a reduced set of paper account metrics. No order API calls exist.

Use `--feed indicative` only for non-executable reference quotes. An explicit OPRA query does not on its own establish that the account has correct OPRA entitlements or exchange-equivalent execution.

**December 20, 2026 is a Sunday; no live same-day SPXW market session is expected.** Run the bundled synthetic preview now; use authorized snapshots on a session day.

## Boundaries and next steps

- `src/market.mjs`: symbol/quote parsing, natural credit/debit and strict delta selector. Missing 0DTE Greeks => no automatic strike selection.
- `src/alpaca-readonly.mjs`: fixed-host GET-only Alpaca API adapter with bounded pagination and no response-body logging.
- `src/snapshot.mjs`, `src/collect.mjs`: minimized local snapshot export for the workbench.
- `src/workbench.mjs`: spread selection and **theoretical** risk/payoff, including cases where short leg expires ITM but spread P&L remains positive.
- `ui/`: local interactive quote board and payoff chart.
- `tests/`: offline mock tests and local server access checks.

Read [`docs/PHASE2.md`](docs/PHASE2.md) for actual scope and unresolved gaps, and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the eventual Tauri/broker-integrations split.

**No Tauri desktop bundle yet. No Alpaca-hosted Paper orders yet. No live brokerage access.** Keep the Schwab repo unchanged. Source repository: **`adamk/thinkandwin-Alpaca`**. This code is a read-only preview; no brokerage order functionality is implemented.

MIT licensed. Foxchase/thinkandwin branding remains subject to the original brand terms; this project is not affiliated with Alpaca Markets. The software is experimental, provided as-is, and does not guarantee financial outcomes or order fills.
