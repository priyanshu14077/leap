import { auth } from "@/lib/auth/server";

type Ctx = { params: Promise<{ path: string[] }> };

export const GET = (req: Request, ctx: Ctx) => auth().handler().GET(req, ctx);
export const POST = (req: Request, ctx: Ctx) => auth().handler().POST(req, ctx);
export const PUT = (req: Request, ctx: Ctx) => auth().handler().PUT(req, ctx);
export const PATCH = (req: Request, ctx: Ctx) => auth().handler().PATCH(req, ctx);
export const DELETE = (req: Request, ctx: Ctx) => auth().handler().DELETE(req, ctx);
