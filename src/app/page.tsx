"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDesk } from "@/lib/session";

/** There is no separate office overview: "/" opens the signed-in desk's dashboard (the shell shows the desk picker if none is chosen). */
export default function Home() {
  const desk = useDesk();
  const router = useRouter();
  useEffect(() => {
    if (desk) router.replace("/" + desk.role);
  }, [desk, router]);
  return null;
}
