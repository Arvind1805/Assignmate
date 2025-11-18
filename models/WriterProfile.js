import mongoose from "mongoose";

const writerProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    subjects: [String],
    pricePerPage: { type: Number, required: true },
    bio: String,
    sampleWorks: [String], // URLs of uploaded samples
    totalWorks: { type: Number, default: 0 },
    rating: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("WriterProfile", writerProfileSchema);
