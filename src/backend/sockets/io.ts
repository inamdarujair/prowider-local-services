import type { Server as SocketIOServer } from "socket.io";
import type { SocketEventName } from "@/shared/constants/services";

declare global {
  var io: SocketIOServer | undefined;
}

export function setSocketServer(io: SocketIOServer): void {
  global.io = io;
}

export function emitSocketEvent(
  event: SocketEventName | string,
  payload: unknown
): void {
  if (global.io) {
    global.io.emit(event, payload);
  }
}
