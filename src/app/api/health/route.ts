export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json({ ok: true, application: "PRAVAAH", version: "2.0.0", storage: "browser-local", databaseRequired: false, model: "heuristic-v2" }, { headers: { "Cache-Control": "no-store" } });
}
