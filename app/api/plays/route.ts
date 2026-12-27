import { listPlays, readQuery } from "@/lib/db";
export async function GET(req: Request) {
  return Response.json(await listPlays(readQuery(new URL(req.url).searchParams)));
}
