// src/app/api/conversations/[conversationId]/route.ts
import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/auth";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ conversationId: string }> }
) {
  try {
    const { supabase, userId } = await requireAuth();
    const { conversationId } = await params;

    // Defense-in-depth: explicitly scope to user_id even though RLS should
    // already enforce this. Confirms ownership before allowing deletion and
    // lets us return a clean 404 instead of a generic error if the
    // conversation doesn't belong to this user (or doesn't exist).
    const { data: conv, error: fetchError } = await supabase
      .from("conversations")
      .select("id, user_id")
      .eq("id", conversationId)
      .single();

    if (fetchError || !conv) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }
    if (conv.user_id !== userId) {
      return NextResponse.json({ error: "Not authorized to delete this conversation" }, { status: 403 });
    }

    // Delete messages first (no assumption of a DB-level cascade),
    // then the conversation itself.
    const { error: msgError } = await supabase
      .from("messages")
      .delete()
      .eq("conversation_id", conversationId);

    if (msgError) throw msgError;

    const { error: convError } = await supabase
      .from("conversations")
      .delete()
      .eq("id", conversationId);

    if (convError) throw convError;

    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("[conversations DELETE] error:", (err as Error).message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}