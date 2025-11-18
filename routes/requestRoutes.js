import express from "express";
import Request from "../models/Request.js";
import { protect, studentOnly, writerOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, studentOnly, async (req, res) => {
  try {
    const { writerId, topic, subject, price, pages, notes } = req.body;

    const newRequest = await Request.create({
      student: req.user._id,
      writer: writerId,
      topic,
      subject,
      price,
      pages,
      notes: [
        {
          from: "student",
          message: notes || "Initial request",
          timestamp: new Date(),
        },
      ],
    });

    if (global.io) {
      global.io.to(writerId.toString()).emit("newRequest", newRequest);
    }

    res.status(201).json({
      message: "Request sent to writer successfully",
      request: newRequest,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


router.get("/student", protect, studentOnly, async (req, res) => {
  try {
    const requests = await Request.find({ student: req.user._id })
      .populate("writer", "name institute role")
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


router.get("/writer", protect, async (req, res) => {
  try {
    const requests = await Request.find({ writer: req.user._id })
      .populate("student", "name email")
      .populate("writer", "name email");
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put("/:id/status", protect, writerOnly, async (req, res) => {
  try {
    const { status } = req.body;
    const request = await Request.findById(req.params.id);

    if (!request) return res.status(404).json({ message: "Not found" });

    request.status = status;
    await request.save();

    res.json({ message: "Status updated", request });

  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.put("/:id/upload", protect, async (req, res) => {
  try {
    const { docs, deadline } = req.body;
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });
    if (request.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const updatedData = {
      docs: Array.isArray(docs) ? docs : [docs],
      status: "In Progress",
    };

    if (deadline && !isNaN(Date.parse(deadline))) {
      updatedData.deadline = new Date(deadline);
    }

    const updatedRequest = await Request.findByIdAndUpdate(
      req.params.id,
      { $set: updatedData },
      { new: true, runValidators: true }
    );

    if (global.io) {
      global.io.to(request._id.toString()).emit("docsUploaded", updatedRequest);
    }

    res.json({ message: "Docs uploaded successfully", request: updatedRequest });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put("/:id/accept-work", protect, writerOnly, async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });

    if (String(request.writer) !== String(req.user._id))
      return res.status(403).json({ message: "Unauthorized action" });

    request.status = "In Progress";
    await request.save();

    if (global.io) {
      global.io.to(request._id.toString()).emit("statusUpdated", {
        id: request._id,
        status: "In Progress",
      });
    }

    res.json({ message: "Work accepted and marked as In Progress", request });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/:id/complete", protect, writerOnly, async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });

    if (String(request.writer) !== String(req.user._id))
      return res.status(403).json({ message: "Unauthorized action" });

    request.status = "Completed";
    await request.save();

    if (global.io) {
      global.io.to(request._id.toString()).emit("statusUpdated", {
        id: request._id,
        status: "Completed",
      });
    }

    res.json({ message: "Work marked as completed", request });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


router.put("/:id/submit", protect, async (req, res) => {
  try {
    const { meetingPoint } = req.body;
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });

    if (request.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    request.meetingPoint = meetingPoint;
    request.status = "Submitted";
    await request.save();

    if (global.io) {
      global.io.to(request._id.toString()).emit("statusUpdated", {
        id: request._id,
        status: "Submitted",
      });
    }

    res.json({ message: "Submission confirmed", request });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @route PUT /api/requests/:id/negotiate
 * @desc Send negotiation
 */
router.put("/:id/negotiate", protect, async (req, res) => {
  try {
    const { proposedPrice, message } = req.body;
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });

    const from = req.user.role;
    const negotiation = {
      from,
      proposedPrice,
      message,
      status: "pending",
      timestamp: new Date(),
    };

    request.negotiations.push(negotiation);
    request.status = "Negotiation";
    request.negotiation = negotiation;
    await request.save();

    if (global.io) {
      global.io.to(request._id.toString()).emit("receiveNegotiation", negotiation);
    }

    res.json({ message: "Negotiation added", negotiation });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put("/:id/respond", protect, async (req, res) => {
  try {
    const { action } = req.body;
    const request = await Request.findById(req.params.id);

    if (!request || !request.negotiations.length)
      return res.status(404).json({ message: "No negotiations found" });

    const lastNegotiation = request.negotiations[request.negotiations.length - 1];

    if (action === "accept") {
      lastNegotiation.status = "accepted";
      request.price = lastNegotiation.proposedPrice;
      request.status = "Confirmed";
    } else if (action === "reject") {
      lastNegotiation.status = "rejected";
      request.status = "Requested";
    }

    await request.save();

    if (global.io) {
      global.io.to(request._id.toString()).emit("negotiationResolved", {
        action,
        request,
      });
    }

    res.json({ message: `Negotiation ${action}ed`, request });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.put("/:id/note", protect, async (req, res) => {
  try {
    const { message } = req.body;
    const request = await Request.findById(req.params.id);

    if (!request) return res.status(404).json({ message: "Request not found" });

    const allowedStatuses = ["Confirmed", "In Progress", "Completed"];
    if (!allowedStatuses.includes(request.status)) {
      return res.status(400).json({ message: "Notes allowed only after acceptance" });
    }

    const note = { from: req.user.role, message, timestamp: new Date() };
    request.notes.push(note);
    await request.save();

    if (global.io) {
      global.io.to(request._id.toString()).emit("receiveNote", note);
    }

    res.json({ message: "Note added successfully", notes: request.notes });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


export default router;
