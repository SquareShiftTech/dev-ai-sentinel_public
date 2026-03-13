# Claude Code Demo Frontend

Combined demo app with **Trace Intelligence** (from claude-code-llm-observability) and **AI Monitoring** (from claude-code-chat-dashboard).

## Structure

- **Sidebar**: "Trace Intelligence" and "AI Monitoring"
- **Trace Intelligence**: Prompt Intelligence / traces page only (same UI as the full observability app).
- **AI Monitoring**: Full chat dashboard (role tabs, chat panel, widget grid). Uses the same code as `claude-code-chat-dashbaord` with the proxy server included here.

## Run

1. **Install dependencies**
   ```bash
   cd llm-observability/claude-code-demo-frontend
   npm install
   ```

2. **Start the frontend** (port 3006)
   ```bash
   npm run dev
   ```

3. **Start the proxy** (for AI Monitoring chat + ES; port 3001) in a second terminal
   ```bash
   npm run proxy
   ```
   - Optional: create a `.env` with `ANTHROPIC_API_KEY`, `ELASTIC_URL` / `ELASTIC_CLOUD_ID`, `ELASTIC_API_KEY` (or leave unset to use mock data when the proxy falls back).

4. **Trace Intelligence** needs the Claude Code Observability backend (e.g. `VITE_CLAUDE_CODE_OBSERVABILITY_API_URL=http://localhost:5002` in `.env` if different).

5. Open http://localhost:3006, sign in, then use:
   - **Trace Intelligence** for the traces/prompt intelligence page.
   - **AI Monitoring** for the chat dashboard (with proxy running, chat and widgets work; without proxy, widgets use mock data).

## Proxy

- The **server proxy** lives in `server/proxy.js`.
- It serves `/api/chat` (Anthropic) and `/api/es/*` (Elasticsearch). The Vite dev server proxies `/api` to `http://localhost:3001`, so the frontend calls `/api/...` and the proxy must be running on 3001 for live chat and ES.
