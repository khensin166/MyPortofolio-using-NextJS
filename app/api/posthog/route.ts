import { NextResponse } from "next/server";
import { getPostHogData } from "@/services/posthog";

export const revalidate = 3600;

export const GET = async () => {
  try {
    const data = await getPostHogData();
    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200",
      },
    });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json(
      { message: error?.message || "Failed to fetch PostHog data" },
      { status: 500 }
    );
  }
};
