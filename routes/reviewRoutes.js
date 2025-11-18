import express from "express";
import Review from "../models/Review.js";
import Request from "../models/Request.js";
import WriterProfile from "../models/WriterProfile.js";
import { protect, studentOnly } from "../middleware/authMiddleware.js";

const router = express.Router();


router.post("/", protect, studentOnly, async (req, res) => {
  try {
    const { writerId, rating, requestId } = req.body;

    if (!rating) return res.status(400).json({ message: "Rating required" });

    // validate request
    const assignment = await Request.findById(requestId);
    if (!assignment) return res.status(404).json({ message: "Request not found" });

    if (String(assignment.student) !== String(req.user._id))
      return res.status(403).json({ message: "Not your assignment" });

    if (assignment.status !== "Submitted")
      return res.status(400).json({ message: "Rating allowed only after submission" });

    // check if review exists
    let review = await Review.findOne({ writer: writerId, student: req.user._id, request: requestId });

    if (review) {
      review.rating = rating;
      await review.save();
    } else {
      review = await Review.create({
        writer: writerId,
        student: req.user._id,
        rating,
      });
    }

    // update rating inside Request (for UI)
    assignment.rating = rating;
    await assignment.save();

    // recalc average rating from Review collection
    const all = await Review.find({ writer: writerId });
    const average = (all.reduce((s, r) => s + r.rating, 0) / all.length).toFixed(1);

    await WriterProfile.findOneAndUpdate(
      { user: writerId },
      { rating: average }
    );

    res.json({
      message: "Rating saved",
      rating: rating,
      averageRating: average
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/:writerId", async (req, res) => {
  try {
    const reviews = await Review.find({ writer: req.params.writerId })
      .populate("student", "name institute profilePic")
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
