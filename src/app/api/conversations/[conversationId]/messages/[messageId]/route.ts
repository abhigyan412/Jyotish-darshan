// src/app/api/conversations/[conversationId]/messages/[messageId]/route.ts
import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/auth";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ conversationId: string; messageId: string }> }
) {
  try {
    const { supabase, userId } = await requireAuth();
    const { conversationId, messageId } = await params;

    const { data: msg, error: fetchError } = await supabase
      .from("messages")
      .select("id, user_id, conversation_id")
      .eq("id", messageId)
      .single();

    if (fetchError || !msg) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }
    if (msg.user_id !== userId || msg.conversation_id !== conversationId) {
      return NextResponse.json({ error: "Not authorized to delete this message" }, { status: 403 });
    }

    const { error: deleteError } = await supabase
      .from("messages")
      .delete()
      .eq("id", messageId);

    if (deleteError) throw deleteError;

    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("[message DELETE] error:", (err as Error).message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}