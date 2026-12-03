import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import OfferHub from "@/models/OfferHub";

export async function GET() {
  try {
    await dbConnect();
    const offers = await OfferHub.find({})
      .sort({ order: 1, createdAt: -1 })
      .lean();

    return NextResponse.json(
      { success: true, data: offers },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching offer hub items:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to fetch offers" },
      { status: 500 }
    );
  }
}
