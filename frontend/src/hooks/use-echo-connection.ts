"use client";

import { useEffect, useState } from "react";
import {
  subscribeEchoConnection,
  type EchoConnectionState,
} from "@/lib/echo";

export function useEchoConnection(): EchoConnectionState {
  const [state, setState] = useState<EchoConnectionState>("unavailable");

  useEffect(() => subscribeEchoConnection(setState), []);

  return state;
}
