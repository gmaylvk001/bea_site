import mongoose from "mongoose";

const OfferHubSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Offer title is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Offer description is required"],
      trim: true,
    },
    image: {
      type: String,
      required: [true, "Offer image is required"],
      trim: true,
    },
    redirectUrl: {
      type: String,
      default: "",
      trim: true,
    },
    expiredDate: {
      type: String,
      default: "",
      trim: true,
    },
    category: {
      type: String,
      enum: ["general", "festival"],
      default: "general",
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

if (mongoose.models && mongoose.models.ecom_offer_hubs) {
  delete mongoose.models.ecom_offer_hubs;
}

const OfferHub =
  mongoose.models.ecom_offer_hubs ||
  mongoose.model("ecom_offer_hubs", OfferHubSchema);

export default OfferHub;
