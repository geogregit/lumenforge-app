"use client";

import { useEffect, useRef, useState } from "react";
import { mountAllayCore } from "./allayCoreHost";

export function AllayCore({ state }: { state: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hostRef = useRef<ReturnType<typeof mountAllayCore> | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      hostRef.current = mountAllayCore(canvas);
    } catch {
      queueMicrotask(() => setFailed(true));
    }
    return () => {
      hostRef.current?.dispose();
      hostRef.current = null;
    };
  }, []);

  useEffect(() => {
    hostRef.current?.api.setState(state);
  }, [state]);

  return (
    <div className="allay-core-stage" data-testid="allay-orb" data-core-state={failed ? "fallback" : state}>
      {failed ? <div className="allay-core-fallback" aria-hidden="true" /> : null}
      <canvas ref={canvasRef} className="allay-core-canvas allay-core" aria-hidden="true" hidden={failed} />
    </div>
  );
}
