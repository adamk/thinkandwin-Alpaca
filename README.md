# thinkandwin-Alpaca — Local Paper + native read-only market data

An independent, MIT-licensed SPXW 0DTE credit-spread workbench for **Alpaca-oriented market data**, developed by Foxchase Trading. The Schwab edition remains in its separate [thinkandwin repository](https://github.com/adamk/thinkandwin).

> **Local simulation only.** This repository contains **no brokerage order-submission endpoint**, no Alpaca-hosted Paper order integration, and no live trading. The Paper ledger is a hypothetical quote-level model and cannot establish that a complex SPXW order would fill at a displayed price. Stops are local simulated *limit* orders: a trigger is not a fill, and a stop may remain open. No automatic end-of-day settlement is performed. This experimental software is provided as-is, without warranties.

## Run the workbench now (no credentials required)

Requirements: Node.js 20+. There are no npm runtime dependencies.

```bash
npm test
npm run dev
```

Open the printed `http://127.0.0.1:<port>/` in a browser. The bundled example is prominently marked **SYNTHETIC**. Choose bull put/bear call, spread width, 5/10/15/20 short delta (or manual strike), quantity and a reference credit. The UI displays spread candidates, price/risk calculations and theoretical expiration P&L.

The **Local Paper** section lets you queue a simulated entry, then process **newer** snapshots to estimate fills at natural bid/ask quotes when both legs have adequate displayed size. You can cancel a working order, queue a manual exit, or enable a percentage-of-credit target and a credit-multiple stop. It retains a local journal, realized balance, marked equity, CSV export, and closed-equity history. After expiration day, an explicit **manual settlement estimate** can use a user-supplied official final SPX value (no broker confirmation). The reset control archives the previous local account summary and journal.

For offline practice, choose **Advance synthetic quotes +20s** and a demo scenario. This generates completely artificial changes; resulting Paper P&L is not representative of live trading. The browser and native Paper journals are separate, and the Schwab desktop uses a different app identifier and storage namespace.

## Native Tauri source (macOS and Windows)

Phase 3 introduced an offline Rust/Tauri v2 shell. Phase 4.1 adds only read-only Alpaca quote commands (no order or filesystem plugin). The static UI is bundled under `dist/` by a reproducible build script. The app name and identifier are exclusive to Alpaca.

Install Rust and Tauri's OS prerequisites (macOS Xcode Command Line Tools; Windows MSVC toolchain and WebView2), then:

```bash
npm run build:ui
npm run desktop:dev
# to package for this OS:
npm run desktop:build
```

The GitHub Actions workflow builds macOS `.app` and Windows NSIS test artifacts. **A source commit or CI artifact is not a signed public release.** Never assume native packaging works until the workflow passes; the package is deliberately unsigned and requires local testing.

## Phase 4.1: Native read-only quotes (developer preview)

The Tauri app now has **GET-only** Alpaca SPXW chain retrieval and 10-second
selected/open spread pair polling. No account/order writes or hosted Paper
orders are implemented. Pass paper API credentials to the native *process*
through `ALPACA_KEY_ID` and `ALPACA_SECRET_KEY`, then use **Fetch live SPXW
chain** in the Data Source card. The web browser preview remains offline.

Do not enter credentials in browser forms, commit them or treat quote-level
Paper fills as actual fills. OPRA must be explicitly requested and entitled;
indicative is reference-only. Alpaca SPX spot and 0DTE Greeks may be absent.
This development bootstrap is not secure, persistent credential onboarding.
See [Phase 4 native data scope and limitations](docs/PHASE4.md).

## Read-only Alpaca quotes (separate command)

For external/offline collection and import, the standalone Node GET-only collector remains available:

```bash
export ALPACA_KEY_ID='YOUR_PAPER_KEY'
export ALPACA_SECRET_KEY='YOUR_PAPER_SECRET'
node src/collect.mjs --date YYYY-MM-DD --feed opra
```

Select **Load read-only snapshot JSON** in the UI. Use correctly entitled OPRA feeds and ensure source timestamps are recent when comparing quotes. An OPRA request by itself doesn't prove entitlements or execution. An indicative-only feed is *not* eligible for Paper fills. Missing 0DTE Greeks disable delta auto-matching; no synthetic Greeks are produced for actual chains. The collector is not included in the native bundle and does not place brokerage orders.

**Paper fill limitations:** Only full-quantity simulated fills are modeled, after a later quote with sufficient *displayed* leg size. No queue-priority, complex-book execution, partial fills, routing, exchange rejection, assignment, or broker state is simulated. Journal persistence uses application-local web storage; don't store account credentials in it. Monitor data manually while the app is open; background activity, settlement, and broker connectivity are not provided.

## Layout

- `src/paper.mjs`: deterministic local Paper state machine; no I/O except injected storage.
- `src/market.mjs` / `src/workbench.mjs`: shared spread, delta and payoff calculations.
- `src/alpaca-readonly.mjs` / `src/collect.mjs`: external **GET-only** Alpaca collector; never bundled into Tauri.
- `ui/`: local workbench with Paper controls and journal.
- `scripts/build-ui.mjs`: static offline desktop packaging, no secret or broker modules.
- `src-tauri/`: separate native identifier and GET-only market adapter (no orders).
- `tests/`: model, read-only adapter, persistence, failure, and packaging checks.

See [Phase 3 test coverage](docs/PHASE3.md) and [adapter architecture](docs/ARCHITECTURE.md). The next work is optional automated read-only market data, more realistic lifecycle/partial-fill handling, and fully isolated Alpaca-hosted Paper integration **after** explicit sign/fee validation and failure tests. None of those order capabilities are part of Phase 3.

Foxchase Trading branding is separate from the MIT software license. Not affiliated with, sponsored by or endorsed by Alpaca Markets.
