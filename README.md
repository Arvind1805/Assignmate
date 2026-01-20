# Assignmate

Assignmate is a simple marketplace backend that connects students and academic writers. It provides user authentication, writer profiles, request creation and negotiation, file uploads, reviews, and realtime notifications using Socket.io.

This repository is implemented in JavaScript (Node.js + Express) and uses MongoDB for persistence.

---

## Table of contents

- Project overview
- Features
- Tech stack
- Repository layout
- Getting started
  - Prerequisites
  - Environment variables
  - Install & run
- API reference
  - Authentication
  - Requests
  - Writers
  - Reviews
- Models
- Realtime (Socket.io)
- Middleware & security
- Development notes
- Contributing
- License

---

## Project overview

Assignmate allows:
- Students to register, create requests for work (topic, subject, price, pages, notes), upload supporting docs and track status.
- Writers to create/edit profiles with subjects, price per page, sample works, and accept/handle requests.
- Negotiation between student and writer via embedded negotiation structure on requests.
- Realtime notifications delivered via Socket.io (e.g., new request, docs uploaded).
- Reviews and ratings for writers/requests.

---

## Features

- JWT-based authentication (30d expiry)
- Role-based access: `student` and `writer`
- Writer profiles with subjects / price per page / samples
- Request lifecycle & negotiation tracking
- File upload metadata handling (docs stored as array of URLs/paths)
- Socket.io events for realtime updates
- MongoDB + Mongoose models
- CORS configuration to restrict frontend origin

---

## Tech stack

- Node.js + Express
- MongoDB (Mongoose)
- Socket.io
- JSON Web Tokens (JWT)
- bcryptjs for password hashing
- dotenv for configuration

---

## Repository layout (important files)

- `app.js` - main server + socket initialization, route mounting
- `config/db.js` - MongoDB connection helper
- `routes/`
  - `authRoutes.js` - registration & login endpoints
  - `requestRoutes.js` - create requests, list student/writer requests, upload docs, status updates
  - `writerRoutes.js` - writer profile CRUD and writer listings
  - `reviewRoutes.js` - review endpoints
- `models/`
  - `User.js` - user model
  - `WriterProfile.js` - writer profile model
  - `Request.js` - request + negotiation schema
  - `Review.js` - review schema
- `middleware/authMiddleware.js` - protect, writerOnly, studentOnly
- `utils/generateToken.js` - JWT generation

---

## Getting started

### Prerequisites

- Node.js (16+ recommended)
- npm or yarn
- MongoDB (Atlas or local)

### Environment variables

Create a `.env` file at project root with these variables:

````env
MONGO_URI=mongodb+srv://<user>:<pass>@cluster0.mongodb.net/assignmate?retryWrites=true&w=majority
JWT_SECRET=your_jwt_secret_here
FRONTEND_URL=http://localhost:3000
PORT=5000
