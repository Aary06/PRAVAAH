import { handleGet, handlePost } from "@/lib/api-handlers";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;
type Context = { params: Promise<{ resource: string; id: string }> };
export async function GET(_request: Request, { params }: Context) { const p = await params; return handleGet([p.resource, p.id]); }
export async function POST(request: Request, { params }: Context) { const p = await params; return handlePost(request, [p.resource, p.id]); }
