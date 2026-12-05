import { NextResponse } from "next/server";
import { runEvaluationSuite } from "@/lib/triage/evaluator";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const useFallbackOnly =
      typeof body.useFallbackOnly === "boolean" ? body.useFallbackOnly : true;

    const metrics = await runEvaluationSuite(useFallbackOnly);
    return NextResponse.json(metrics, { status: 200 });
  } catch (error) {
    console.error("[/api/evaluate] Error:", error);
    return NextResponse.json(
      { error: "Failed to run evaluation suite." },
      { status: 500 }
    );
  }
}
