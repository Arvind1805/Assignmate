import express from "express";
import http from "http";
import { Server } from "socket.io";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./config/db.js"; 

dotenv.config();
connectDB();

const app = express();
app.use(express.json());
app.use(
  cors({
    origin: [process.env.FRONTEND_URL], 
    credentials: true,
  })
  // cors()
);

// ---- Create HTTP + Socket Server ----
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    // origin: "*",
    origin: process.env.FRONTEND_URL,
    methods: ["GET", "POST"],
  },
});

// Make socket globally available BEFORE routes load
global.io = io;
console.log("✅ Socket.io initialized successfully");

// ---- SOCKET LOGIC ----
io.on("connection", (socket) => {
  console.log(`⚡ User connected: ${socket.id}`);

  socket.on("joinRoom", (requestId) => {
    socket.join(requestId);
    console.log(`🟢 User ${socket.id} joined room: ${requestId}`);
  });

  // Live chat notes
  socket.on("sendNote", (data) => {
    console.log(`💬 Note in ${data.roomId}: ${data.message}`);
    io.to(data.roomId).emit("receiveNote", data);
  });

  // Real-time negotiations
  socket.on("sendNegotiation", (data) => {
    console.log(`💰 Negotiation in ${data.roomId}`);
    io.to(data.roomId).emit("receiveNegotiation", data);
  });

  // Status updates
  // When a status changes, broadcast to both users
socket.on("updateStatus", (data) => {
  console.log(`🔄 Status update received for ${data.roomId}: ${data.status}`);
  io.to(data.roomId).emit("statusUpdated", data);

  // ✅ If status becomes active, let both users join room instantly
  if (["Confirmed", "In Progress", "Completed"].includes(data.status)) {
    console.log(`📢 Broadcasting room activation for: ${data.roomId}`);
    io.emit("activateRoom", { roomId: data.roomId });
  }
});


  socket.on("disconnect", () => {
    console.log(`❌ User disconnected: ${socket.id}`);
  });
});

// ---- Now load routes AFTER socket is ready ----
import authRoutes from "./routes/authRoutes.js";
import requestRoutes from "./routes/requestRoutes.js";
import writerRoutes from "./routes/writerRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js"

app.use("/api/auth", authRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/writers", writerRoutes);
app.use("/api/reviews", reviewRoutes)

// ---- Start Server ----
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
