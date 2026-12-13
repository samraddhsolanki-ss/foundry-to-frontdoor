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

- Data access goes through `getSupabase()` in src/lib/supabase.ts, which wraps the Lovable Cloud client; why: one place for the client used by auth, hydration store and profile.
- AuthGate in __root.tsx decides public vs protected from the matched route, not location; why: location changes before matches and rendered protected pages without HydrationProvider.
- Avatars bucket is private; profile stores a long-lived signed URL; why: workspace blocks public buckets.
- Rhythm coach calculations live in src/lib/rhythm.ts and derive from existing drink logs in local time; why: keep pattern rules testable without duplicating persisted data.
- Friend leaderboard reads go through security-definer RPCs exposing only weekly aggregates; why: friends must never read each other's raw drink logs.
- Chatbot languages and matching speech voices live in assistant-languages.ts; browser speech lifecycle lives in use-assistant-voice.ts, with microphone and playback only on user actions; why: keep language validation shared and release media when leaving chat.
- Assistant model calls use the Gateway SDK inside the authenticated server handler and consume streams to completion; why: keep credentials server-only and language instructions consistent with the caller's private hydration context.
