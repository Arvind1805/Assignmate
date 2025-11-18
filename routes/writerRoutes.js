import express from "express";
import WriterProfile from "../models/WriterProfile.js";
import { protect, writerOnly } from "../middleware/authMiddleware.js";
import Request from "../models/Request.js"

const router = express.Router();

router.post("/profile", protect, writerOnly, async (req, res) => {
  try {
    const { subjects, pricePerPage, bio, sampleWorks } = req.body;

    // Check if profile already exists
    let profile = await WriterProfile.findOne({ user: req.user._id });

    if (profile) {
      // Update existing profile
      profile.subjects = subjects || profile.subjects;
      profile.pricePerPage = pricePerPage || profile.pricePerPage;
      profile.bio = bio || profile.bio;
      profile.sampleWorks = sampleWorks || profile.sampleWorks;

      await profile.save();
      return res.json({ message: "Profile updated successfully", profile });
    }

    // Create new profile
    const newProfile = await WriterProfile.create({
      user: req.user._id,
      subjects,
      pricePerPage,
      bio,
      sampleWorks,
    });

    res.status(201).json({ message: "Profile created successfully", profile: newProfile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const { institute, subject, minPrice, maxPrice } = req.query;

    // Build query dynamically
    let query = {};

    if (subject) query.subjects = { $regex: subject, $options: "i" };
    if (minPrice || maxPrice) query.pricePerPage = {};
    if (minPrice) query.pricePerPage.$gte = parseInt(minPrice);
    if (maxPrice) query.pricePerPage.$lte = parseInt(maxPrice);

    const profiles = await WriterProfile.find(query)
      .populate("user", "name email institute profilePic role")
      .lean();

    // If institute filter exists, filter manually (since it's in user)
    let result = profiles;
    if (institute) {
      result = profiles.filter(
        (p) =>
          p.user?.institute?.toLowerCase().includes(institute.toLowerCase())
      );
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const profile = await WriterProfile.findOne({ user: req.params.id }).populate(
      "user",
      "name email institute profilePic"
    );
    if (!profile) return res.status(404).json({ message: "Writer not found" });
    res.json(profile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/writers", async (req, res) => {
  try {
    const writers = await WriterProfile.find()
      .populate("user", "name email institute role")   // full user info
      .lean();

    res.json(writers);
  } catch (err) {
    console.error("Error fetching writers:", err);
    res.status(500).json({ message: "Failed to fetch writers" });
  }
});

router.get("/profile/me", protect, writerOnly, async (req, res) => {
  try {
    const profile = await WriterProfile.findOne({ user: req.user._id });

    if (!profile) {
      return res.status(404).json({ message: "Writer profile not found" });
    }

    res.json(profile);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
router.post("/update-total-works", async (req, res) => {
  try {
    const { requestId } = req.body;
    
    const request = await Request.findById(requestId);

    if (!request) return res.status(404).json({ message: "Request not found" });

    // Increase writer's completed work count
    const profile = await WriterProfile.findOneAndUpdate(
      { user: request.writer },      // <-- FIXED
      { $inc: { totalWorks: 1 } },
      { new: true }
    );

    if (!profile)
      return res.status(404).json({ message: "Writer profile not found" });

    // Update request status
    request.status = "Submitted";
    await request.save();

    res.json({
      message: "Total work incremented",
      totalWorks: profile.totalWorks,
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
