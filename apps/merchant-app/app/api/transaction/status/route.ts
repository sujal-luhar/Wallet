// apps/merchant-app/app/api/transaction/status/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@wallet/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@wallet/auth";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const txId = req.nextUrl.searchParams.get("txId");

  if (!txId) {
    return NextResponse.json({ error: "Missing txId" }, { status: 400 });
  }

  // Querying with `session.user.*` to solve
  // IDOR (Insecure Direct Object Reference)
  const tx = await db.transaction.findUnique({
    where: {
      id: txId,
      OR: [
        // The OR covers every transaction type: Deposit, Withdrawal, P2P
        { sourceWallet: { merchantProfile: { userId: session.user.id } } }, // Could be useful for refund probably
        { destinationWallet: { merchantProfile: { userId: session.user.id } } },
      ],
    },
    select: {
      status: true,
      amount: true,
      type: true,
    },
  });

  if (!tx) {
    return NextResponse.json(
      { error: "Transaction not found" },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: tx.status, // "PROCESSING" | "SUCCESS" | "FAILED"
    type: tx.type,
    amount: Number(tx.amount) / 100,
  });
}
