# near-staking-com

NEAR Protocol staking analytics — the source code behind [near-staking.com](https://near-staking.com).

A React + Meteor app that aggregates validator performance, account balances, and staking statistics on the NEAR mainnet into a public dashboard.

---

## What it does

- **Validator analytics** — staking pool performance, uptime, fee, delegator counts, epoch-level metrics for every NEAR validator.
- **Account balance lookups** — multi-token balances (NEAR + bridged stablecoins like USDt/USDC + FT tokens like SWEAT, USYC) for any NEAR account, with delegator history per pool.
- **Network statistics** — staking-weighted totals, hourly snapshots, historical NEAR price data.
- **Verified provider list** — curated trustworthy-validator data sourced from [StakingRewards.com](https://www.stakingrewards.com/).
- **REST API** — Basic-Auth-protected endpoints (`/api/balances/*`, `/api/stake/*`) for partner integrations.

Live at https://near-staking.com.

---

## Stack

| Layer | Tech |
|---|---|
| Server | Meteor 3.0-rc.4 (Node 20) |
| Client | React 17 + Material-UI v4 + `@mui/x-data-grid-pro` |
| App database | MongoDB (validator stats, derived rows, hourly snapshots) |
| Upstream chain data | NEAR Indexer for Explorer (PostgreSQL) |
| Chain RPC | NEAR mainnet RPC + [FastNEAR](https://fastnear.com/) archival RPC |
| External | [CoinGecko](https://www.coingecko.com/) (price), [StakingRewards.com](https://www.stakingrewards.com/) (verified providers), [NEARWeek widget](https://nearweek.com/) |
| Build/test | `meteor`, `meteortesting:mocha` |

---

## Architecture (data flow)

```
                       ┌─────────────────────┐
                       │  NEAR mainnet RPC   │
                       │  + FastNEAR         │
                       │  archival           │
                       └──────────┬──────────┘
                                  │ block / epoch / receipt data
                                  ▼
┌──────────────────┐   ┌──────────────────────┐   ┌────────────────────┐
│   CoinGecko      │   │   NEAR indexer       │   │  StakingRewards    │
│   (price)        │   │   (Postgres,         │   │  (verified         │
│                  │   │   chain → SQL)       │   │  providers)        │
└────────┬─────────┘   └──────────┬───────────┘   └─────────┬──────────┘
         │                        │                         │
         └────────────────────────┼─────────────────────────┘
                                  │ cron jobs (SyncedCron)
                                  ▼
                       ┌─────────────────────┐
                       │   Meteor server     │
                       │   (this repo)       │
                       │   + MongoDB         │
                       └──────────┬──────────┘
                                  │ pub/sub + REST
                                  ▼
                       ┌─────────────────────┐
                       │   React client      │
                       │   (this repo)       │
                       └─────────────────────┘
```

The Meteor server reads from PostgreSQL (the indexer DB is the canonical chain-derived source) on a regular cron schedule, transforms the data into UI-shaped documents, writes them to MongoDB, and publishes them via Meteor's pub/sub model. The REST endpoints expose the same data via Basic Auth for non-Meteor partners.

---

## Local development

### Prerequisites

- macOS / Linux
- [Meteor 3.x](https://docs.meteor.com/install.html) — install via `curl https://install.meteor.com/ | sh`
- Node 20 (Meteor bundles its own; the system Node only matters for tooling)
- A NEAR mainnet RPC endpoint (the default `https://rpc.mainnet.near.org` works, with rate limits)

### Clone + install

```bash
git clone git@github.com:DenysOf/near-staking-com.git
cd near-staking-com

# IMPORTANT: --legacy-peer-deps is required because @material-ui/pickers
# requires @material-ui/core ^5.0.0-alpha.5 in its peerDeps while the
# project pins @material-ui/core@4.x. Standard for legacy MUI v4 projects.
meteor npm install --legacy-peer-deps
```

### Run

```bash
# Development mode (auto-reload, MongoDB starts inside Meteor)
meteor run --settings development.json

# Production-style local run
NODE_ENV=production meteor run --settings deployment.json
```

The app starts on http://localhost:3000.

### Test

```bash
meteor test --once --driver-package meteortesting:mocha
# or watch mode:
TEST_WATCH=1 meteor test --full-app --driver-package meteortesting:mocha
```

---

## Environment variables

The server reads these from `process.env` at runtime. None are required for the app to *start* in dev mode, but most features need them in production.

| Variable | Purpose |
|---|---|
| `MONGO_URL` | MongoDB connection string. In dev, Meteor provides one automatically. |
| `ROOT_URL` | Base URL of the deployment (e.g. `https://near-staking.com`). |
| `NEAR_RPC_URL` | NEAR mainnet RPC endpoint. |
| `NEAR_ARCHIVAL_RPC_URL` | Archival NEAR RPC (for historical blocks); e.g. FastNEAR. |
| `ARCHIVAL_RPC_API_KEY` | API key for archival RPC (FastNEAR requires one). |
| `POSTGRESQL_CONNECTION_STRING` | Read-only connection to NEAR indexer's Postgres. |
| `STAKINGREWARDS_API_KEY` | StakingRewards.com API key for the verified-providers cron. |
| `COINGECKO_API_KEY` | Optional — increases CoinGecko rate limits. |
| `REST_API_USERNAME` / `REST_API_PASSWORD` | Basic-Auth credentials for the `/api/*` REST endpoints. |
| `MUI_X_LICENSE_KEY` | Optional — your MUI X Pro license key. Without it, `<DataGridPro>` components render with a "no license" watermark but remain functional. |
| `INITIAL_BLOCK` / `LAST_BLOCK` / `MAX_BLOCK_HEIGHT` | Optional — bound the block backfill range. |
| `BATCH_SIZE_FOR_RECEIVING` / `BATCH_SIZE_FOR_STORAGE_TO_DB` | Optional — tune cron throughput. |
| `CRON_EXPR_FOR_STAGE_1` / `CRON_EXPR_FOR_STAGE_2` | Optional — custom cron expressions for delegator backfill stages. |
| `AD_WALLET_ID` | Optional — wallet ID for the in-app banner widget. |

The expired MUI X Pro license that used to be embedded in `imports/App.jsx` was removed; the app now reads `MUI_X_LICENSE_KEY` at runtime. If you don't supply one, MUI X Pro components show a small "no license" footer but otherwise work — acceptable for self-hosted forks.

---

## Project structure

```
client/                      Meteor client entry, main HTML, body events
server/                      Meteor server entry
imports/
  App.jsx                    React app root + global state
  container.js               Global state container
  api/
    models.js                MongoDB collection schemas + cron-loaded reference data
    nearf.js                 Meteor pub/sub publications + RPC wrappers
    server/                  Server-only modules (cron, REST endpoints, RPC clients)
      near.js                Main cron orchestration (Fetch Block, Update Validators, etc.)
      rest-balances.js       /api/balances/* REST endpoints
      rest-stake.js          /api/stake/* REST endpoints
      stakingrewards-api.js  StakingRewards.com integration
      ...
  ui/
    components/              Reusable React components
    pages/                   Top-level route pages
  hooks/                     React hooks (useAdBanner, etc.)
  utils/                     Date/format/wallet helpers
public/                      Static assets (favicon, fonts, images)
doc/                         Project documentation
tests/                       Mocha test files
.meteor/                     Meteor project metadata (pinned versions)
deployment.json              Meteor public settings — production
development.json             Meteor public settings — development
```

---

## Contributing

This repo is a public mirror of the production codebase used to operate near-staking.com. The active development happens privately; community PRs are welcome but may be merged into the private repo first and then synced here.

For bug reports or feature requests, open an issue.

---

## License

MIT — see [LICENSE](./LICENSE).

---

## Acknowledgements

Built on the shoulders of:

- [NEAR Protocol](https://near.org/) — the blockchain we report on.
- [NEAR Indexer for Explorer](https://github.com/near/near-indexer-for-explorer) — chain → SQL pipeline upstream of this app.
- [Meteor](https://www.meteor.com/) — full-stack JavaScript platform.
- [Material-UI](https://mui.com/) (v4) and [MUI X](https://mui.com/x/) — UI components.
- [FastNEAR](https://fastnear.com/) — archival RPC.
- [StakingRewards.com](https://www.stakingrewards.com/) — verified-provider data.
- [CoinGecko](https://www.coingecko.com/) — price data.
- [NEARWeek](https://nearweek.com/) — news widget.
