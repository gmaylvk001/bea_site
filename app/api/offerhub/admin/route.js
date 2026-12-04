import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import OfferHub from "@/models/OfferHub";
import { saveHomeSettingImage } from "@/lib/saveHomeSettingImage";

export async function GET(req) {
  try {
    await dbConnect();
    const url = new URL(req.url);
    const status = url.searchParams.get("status") || "All";
    const search = url.searchParams.get("search") || "";

    const query = {};
    if (status && status !== "All") {
      query.status = status;
    }
    if (search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [
        { title: regex },
        { description: regex },
        { redirectUrl: regex },
      ];
    }

    const offers = await OfferHub.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    const total = await OfferHub.countDocuments({});
    const active = await OfferHub.countDocuments({ status: "active" });
    const inactive = await OfferHub.countDocuments({ status: "inactive" });
    const festival = await OfferHub.countDocuments({ category: "festival" });

    return NextResponse.json(
      {
        success: true,
        data: offers,
        counts: { total, active, inactive, festival },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching admin offer hub items:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Server error" },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    await dbConnect();
    const formData = await req.formData();

    const title = String(formData.get("title") || "").trim();
    const description = String(formData.get("description") || "").trim();
    const redirectUrl = String(formData.get("redirectUrl") || "").trim();
    const expiredDate = String(formData.get("expiredDate") || "").trim();
    const category =
      String(formData.get("category") || "general").toLowerCase() === "festival"
        ? "festival"
        : "general";
    const status =
      String(formData.get("status") || "active").toLowerCase() === "inactive"
        ? "inactive"
        : "active";
    const imageFile = formData.get("image");

    if (!title || !description) {
      return NextResponse.json(
        { success: false, message: "Title and description are required" },
        { status: 400 }
      );
    }

    let imagePath = "";
    if (imageFile && typeof imageFile !== "string" && imageFile.size > 0) {
      imagePath = await saveHomeSettingImage(imageFile, { folder: "offerhub" });
    } else if (typeof imageFile === "string" && imageFile.trim()) {
      imagePath = imageFile.trim();
    }

    if (!imagePath) {
      return NextResponse.json(
        { success: false, message: "Offer card image is required" },
        { status: 400 }
      );
    }

    const created = await OfferHub.create({
      title,
      description,
      image: imagePath,
      redirectUrl,
      expiredDate,
      category,
      status,
    });

    return NextResponse.json(
      { success: true, message: "Offer added successfully", data: created },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating offer hub item:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to create offer" },
      { status: 500 }
    );
  }
}

export async function PUT(req) {
  try {
    await dbConnect();
    const contentType = req.headers.get("content-type") || "";

    let id = "";
    const updateFields = {};

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      id = String(formData.get("id") || "").trim();
      const title = formData.get("title");
      const description = formData.get("description");
      const redirectUrl = formData.get("redirectUrl");
      const expiredDate = formData.get("expiredDate");
      const category = formData.get("category");
      const status = formData.get("status");
      const imageFile = formData.get("image");

      if (title !== null) updateFields.title = String(title).trim();
      if (description !== null) updateFields.description = String(description).trim();
      if (redirectUrl !== null) updateFields.redirectUrl = String(redirectUrl).trim();
      if (expiredDate !== null) updateFields.expiredDate = String(expiredDate).trim();
      if (category !== null) {
        updateFields.category =
          String(category).toLowerCase() === "festival" ? "festival" : "general";
      }
      if (status !== null) {
        updateFields.status =
          String(status).toLowerCase() === "inactive" ? "inactive" : "active";
      }

      if (imageFile && typeof imageFile !== "string" && imageFile.size > 0) {
        updateFields.image = await saveHomeSettingImage(imageFile, {
          folder: "offerhub",
        });
      }
    } else {
      const body = await req.json();
      id = String(body.id || "").trim();
      if (body.title !== undefined) updateFields.title = String(body.title).trim();
      if (body.description !== undefined)
        updateFields.description = String(body.description).trim();
      if (body.redirectUrl !== undefined)
        updateFields.redirectUrl = String(body.redirectUrl).trim();
      if (body.expiredDate !== undefined)
        updateFields.expiredDate = String(body.expiredDate).trim();
      if (body.category !== undefined) {
        updateFields.category =
          String(body.category).toLowerCase() === "festival" ? "festival" : "general";
      }
      if (body.status !== undefined) {
        updateFields.status =
          String(body.status).toLowerCase() === "inactive" ? "inactive" : "active";
      }
      if (body.order !== undefined) updateFields.order = Number(body.order) || 0;
    }

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Offer ID is required" },
        { status: 400 }
      );
    }

    const updated = await OfferHub.findByIdAndUpdate(id, updateFields, {
      new: true,
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Offer not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, message: "Offer updated successfully", data: updated },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating offer hub item:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to update offer" },
      { status: 500 }
    );
  }
}

export async function DELETE(req) {
  try {
    await dbConnect();
    const body = await req.json();
    const { id } = body || {};

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Offer ID is required" },
        { status: 400 }
      );
    }

    const deleted = await OfferHub.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Offer not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, message: "Offer deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error deleting offer hub item:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to delete offer" },
      { status: 500 }
    );
  }
}
