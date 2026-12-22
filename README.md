# Unleash MCP demo

Control feature flags by talking to Claude Code. `checkout.js` is a pretend checkout service with 1,000
made-up users. Ask Claude to change the flag `checkout-new-payment-flow`, and the script shows how
many users get the new payment flow, every 5 seconds.

The access tokens are deliberately not in this repo. **You need to create two tokens of your own**: one
for the script and one for Claude. The steps are below.

## How it fits together

```
 You (natural language)
        │
   Claude Code ── stdio ──► unleash-mcp ── Admin API + PAT ──► Unleash server ◄── Client API + token ── checkout.js (SDK)
        │                                                          │
        └── edits your code (wrap_change / cleanup_flag)           └── UI :3000
```

## Setup after cloning

You need Node.js 20.6 or later, Docker (or another way to run Unleash), and
[Claude Code](https://claude.com/claude-code).

**1. Start Unleash** on port 4242. Skip this if you already have it running.

```sh
git clone https://github.com/Unleash/unleash.git
cd unleash
docker compose up -d
```

Open http://localhost:4242 and log in. A new local Unleash uses `admin` / `unleash4all`.

**2. Create the flag.** In the `default` project, create a flag named exactly `checkout-new-payment-flow`.
In the **development** environment, add a gradual rollout strategy (for example 25%) and turn the flag on.
You can also skip this and ask Claude to do it after step 5.

**3. Create the script's token.** In the Unleash admin settings, under API access, create a **backend**
token (called a client token in some versions) for the **development** environment. From the root of this repo:

```sh
cp .env.example .env
```

Open `.env` and paste the token after `UNLEASH_CLIENT_TOKEN=`.

If you started Unleash with the Docker command above, you can use the local test token from Unleash's own
`docker-compose.yml` instead: `default:development.unleash-insecure-api-token`. It is for local use only.

**4. Install and run:**

```sh
npm ci
npm start
```

**5. Connect Claude Code.** In your Unleash profile, create a **personal access token**. Then, from the
root of this repo, run this with your own token:

```sh
claude mcp add unleash \
  --env UNLEASH_BASE_URL=http://localhost:4242 \
  --env UNLEASH_PAT=<your-personal-access-token> \
  --env UNLEASH_DEFAULT_PROJECT=default \
  -- npx -y @unleash/mcp@latest --log-level error
```

Check it with `claude mcp get unleash`, then start Claude Code in this folder. This token can do whatever your
Unleash user can, so keep it private.

## Files that are not in this repo

| Missing file | What it is | Needed to run? | How to get it |
|---|---|---|---|
| `.env` | Unleash address and the script's token | **Yes** | Copy `.env.example` and add your token (step 3) |
| Personal access token | Lets Claude change flags. Stored by Claude Code, not in this folder | **Yes, to use Claude** | Create your own (step 5) |
| `node_modules/` | Installed packages | **Yes** | `npm ci` |

Never commit `.env`. `.gitignore` already covers it.

## Troubleshooting

- **`node: .env: not found`**: do step 3.
- **401 or 403 errors from the script**: the token in `.env` is wrong, or it is a frontend token instead of a backend one.
- **Always `0/1000 users`**: the flag is missing, off in development, or has a different name.
- **Claude doesn't have the Unleash tools**: restart Claude Code in this folder and run `claude mcp get unleash`.

## Tools the MCP gives Claude

| Tool | What it does |
|---|---|
| `evaluate_change` | Scores the risk of a change and says whether it should be behind a flag |
| `detect_flag` | Looks for existing flags, so you reuse one instead of making a duplicate |
| `create_flag` | Creates a flag (release / experiment / operational / kill-switch / permission) |
| `wrap_change` | Gives language- and framework-specific code for wrapping the change in the flag |
| `set_flag_rollout` | Adds a gradual-rollout strategy (%, stickiness, variants) |
| `toggle_flag_environment` | Turns a flag on or off in an environment |
| `get_flag_state` / `list_flags` / `list_projects` | Read the current state |
| `remove_flag_strategy` | Deletes a strategy |
| `cleanup_flag` | Instructions for removing the flag and its dead code once it's fully rolled out |

## Things to try in Claude Code (just type these)

1. **Ship a risky change safely**
   > "I'm rewriting the payment call in src/checkout/payment.ts. Evaluate whether it needs a flag, and if it does, create one, wrap the code, and roll it out to 10% in development."

2. **Progressive rollout**
   > "Move checkout-new-payment-flow to 50% in development, then show me its state."
   Keep `npm start` running in `~/unleash-mcp-demo` and watch the percentage change live.

3. **Kill switch during an incident**
   > "Payments are failing. Disable checkout-new-payment-flow in development right now."

4. **Flag inventory**
   > "List all flags in the default project and tell me which release flags look stale or fully rolled out."

5. **Remove flag debt**
   > "checkout-new-payment-flow is at 100% everywhere. Clean it up: remove the flag checks and the legacy code path."

6. **A/B experiment**
   > "Create an experiment flag 'pricing-page-cta' with variants 'blue' and 'green' split 50/50 at 100% rollout in development, and wrap the CTA button in src/pricing.tsx."

## Gotchas found during setup

- **`set_flag_rollout` adds a strategy; it doesn't replace the existing one.** Strategies are OR'd together, so after changing 25% → 75% there were two strategies. Ask Claude to "remove the old strategy" (`remove_flag_strategy`), or tidy up in the UI.
- **SDKs see changes after a few seconds.** The server briefly caches the client-features response and the SDK polls on an interval (5 s in the demo), so changes aren't instant.
- Links the MCP prints have a double slash (`localhost:4242//projects/...`). This is cosmetic.
- If you build the MCP server from source, don't let it print anything extra to stdout. Always run `node dist/index.js` (not `npm run`), because extra output breaks the MCP handshake.
