import { existsSync } from "fs";
import { createServer } from "http";
import { parse } from "url";
import next from "next";
import mongoose from "mongoose";
import { Server as SocketIOServer } from "socket.io";
import { setSocketServer } from "./src/backend/sockets/io";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
} else if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url || "/", true);
    handle(req, res, parsedUrl);
  });

  const allowedOrigin = process.env.NEXT_PUBLIC_APP_URL;
  const io = new SocketIOServer(httpServer, {
    path: "/socket.io",
    transports: ["websocket", "polling"],
    cors: {
      origin: dev || !allowedOrigin ? "*" : [allowedOrigin],
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  setSocketServer(io);

  io.on("connection", (socket) => {
    socket.on("disconnect", () => {
      // client disconnected
    });
  });

  httpServer.listen(port, () => {
    console.log(`> Prowider ready on http://${hostname}:${port}`);
  });

  let shuttingDown = false;
  async function shutdown(signal: string) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`> Received ${signal}, shutting down gracefully...`);

    const forceTimer = setTimeout(() => {
      console.error("> Forced shutdown after timeout.");
      process.exit(1);
    }, 10_000);
    forceTimer.unref();

    io.close();
    httpServer.close(async () => {
      try {
        if (mongoose.connection.readyState !== 0) {
          await mongoose.disconnect();
        }
      } catch (err) {
        console.error("Error disconnecting Mongoose:", err);
      }
      process.exit(0);
    });
  }

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
});
