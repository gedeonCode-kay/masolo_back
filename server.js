// server.js
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const path = require("path");
const http = require("http");
const { Server } = require("socket.io");

const userRoutes = require("./routes/users");
const messageRoutes = require("./routes/messages");
const uploadRoutes = require("./routes/uploads");

const app = express();
app.use(cors());
app.use(bodyParser.json());

// statique pour servir les fichiers uploadés
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.use("/users", userRoutes);
app.use("/messages", messageRoutes);
app.use("/upload", uploadRoutes);

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*"} // à restreindre en prod
});

// Map userId -> socketId(s)
const userSockets = new Map(); // userId -> Set(socketId)

function addUserSocket(userId, socketId) {
  if (!userSockets.has(userId)) userSockets.set(userId, new Set());
  userSockets.get(userId).add(socketId);
}
function removeUserSocket(userId, socketId) {
  const set = userSockets.get(userId);
  if (!set) return;
  set.delete(socketId);
  if (set.size === 0) userSockets.delete(userId);
}
function emitToUser(userId, event, payload) {
  const set = userSockets.get(String(userId));
  if (!set) return;
  set.forEach(sid => io.to(sid).emit(event, payload));
}

io.on("connection", (socket) => {
  // le client appelle: socket.emit('register', { userId })
  socket.on("register", ({ userId }) => {
    if (!userId) return;
    addUserSocket(String(userId), socket.id);
    socket.data.userId = String(userId);
    socket.emit("registered", { ok: true });
  });

  // Appel sortant: offer
  // payload: { from, to, sdp }
  socket.on("webrtc-offer", ({ from, to, sdp }) => {
    emitToUser(to, "webrtc-offer", { from, sdp });
  });

  // Réponse: answer
  socket.on("webrtc-answer", ({ from, to, sdp }) => {
    emitToUser(to, "webrtc-answer", { from, sdp });
  });

  // ICE candidates
  socket.on("webrtc-ice", ({ from, to, candidate }) => {
    emitToUser(to, "webrtc-ice", { from, candidate });
  });

  // Raccrocher
  socket.on("call-end", ({ from, to, reason }) => {
    emitToUser(to, "call-end", { from, reason: reason || 'hangup' });
  });

  socket.on("disconnect", () => {
    const uid = socket.data.userId;
    if (uid) removeUserSocket(uid, socket.id);
  });
});

const PORT = 3000;
server.listen(PORT, () => console.log(`HTTP+WS sur http://localhost:${PORT}`));
