import mongoose from "mongoose";

const negotiationSchema = new mongoose.Schema({
  from: { type: String, enum: ["student", "writer"], required: true },
  proposedPrice: { type: Number, required: true },
  message: { type: String },
  status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
  timestamp: { type: Date, default: Date.now },
});

const requestSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  writer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  topic: String,
  subject: String,
  price: Number,
  pages: Number,
  status: {
    type: String,
    enum: ["Requested", "Negotiation", "Confirmed", "In Progress", "Completed", "Submitted", "Rejected"],
    default: "Requested",
  },
  negotiations: [negotiationSchema], 
  docs: [String],
  deadline: Date,
  meetingPoint: { type: String, default: "" },
  notes: {
  type: [
    {
      from: { type: String, enum: ["student", "writer"], required: true },
      message: { type: String, required: true },
      timestamp: { type: Date, default: Date.now },
    },
  ],
  default: [],
},
rating: { type: Number, min: 1, max: 5, default: null },



}, { timestamps: true });

export default mongoose.model("Request", requestSchema);
