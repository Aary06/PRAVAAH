import { handleGet, handlePost } from "@/lib/api-handlers";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;
type Context = { params: Promise<{ resource: string }> };
export async function GET(_request: Request, { params }: Context) { return handleGet([(await params).resource]); }
export async function POST(request: Request, { params }: Context) { return handlePost(request, [(await params).resource]); }
