import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// NOTE: if you use Next.js 16 and see a "middleware is deprecated" warning,
// rename this file to src/proxy.ts and rename the function to `proxy`.
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.webmanifest|api/push/send|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
