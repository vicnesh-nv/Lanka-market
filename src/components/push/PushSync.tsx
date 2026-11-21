"use client";

import { useEffect } from "react";
import { syncPush } from "@/lib/push-client";

export default function PushSync({ userId }: { userId: string }) {
  useEffect(() => { void syncPush(userId); }, [userId]);
  return null;
}
