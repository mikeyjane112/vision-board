"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Editor } from "@/components/Editor";
function BoardInner() { const id = useSearchParams().get("id") ?? ""; return <Editor boardId={id} />; }
export default function BoardPage() {
  return <Suspense fallback={<main className="mx-auto max-w-xl p-4"><div className="aspect-[9/16] animate-pulse rounded-[28px] bg-[var(--surface)]" /></main>}><BoardInner /></Suspense>;
}
