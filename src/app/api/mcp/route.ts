import { atenderMcp } from "@/lib/mcp";

export const dynamic = "force-dynamic";
export const POST = (req: Request) => atenderMcp(req);
