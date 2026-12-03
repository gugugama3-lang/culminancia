<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Live data comes from NASA EONET; parsing/counting rules live in pure `src/lib/eonet.ts` (tests in `eonet.test.ts`); the globe (`src/components/Globe.tsx`, R3F) only draws events — keeps logic testable without WebGL.
- Root font-size scales with viewport (`min(1.25vw,1.923vh)`) and UI uses rem units — keeps the 16:9 TV layout sharp from 1280 to 4K.
- Centralize display-time formatting in `src/lib/time.ts` so clocks and event timestamps use the same timezone.
- Keep NASA fetching and refresh state in `src/hooks/use-eonet.ts` so manual and automatic refresh share duplicate-request protection and testable failure handling.
