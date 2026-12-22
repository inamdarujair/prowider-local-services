"use client";

import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { SOCKET_EVENTS } from "@/shared/constants/services";

export function useSocket(onEvent?: (event: string, data: unknown) => void) {
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const callbackRef = useRef(onEvent);

  useEffect(() => {
    callbackRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    const socket = io({
      path: "/socket.io",
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
    });
    socketRef.current = socket;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    for (const ev of SOCKET_EVENTS) {
      socket.on(ev, (data: unknown) => {
        callbackRef.current?.(ev, data);
      });
    }

    return () => {
      socket.disconnect();
    };
  }, []);

  return { connected };
}
