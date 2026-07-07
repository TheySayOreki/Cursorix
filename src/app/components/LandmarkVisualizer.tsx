import { useEffect, useRef, useState } from "react";

interface Point {
  x: number;
  y: number;
  z: number;
}

interface HandData {
  label: string;
  points: Point[];
}

interface LandmarkVisualizerProps {
  isActive: boolean;
  onGestureDetected?: (gesture: string) => void;
}

const HAND_CONNECTIONS = [
  // Wrist to Knuckles
  [0, 1], [0, 5], [0, 17],
  [5, 9], [9, 13], [13, 17],
  // Thumb
  [1, 2], [2, 3], [3, 4],
  // Index
  [5, 6], [6, 7], [7, 8],
  // Middle
  [9, 10], [10, 11], [11, 12],
  // Ring
  [13, 14], [14, 15], [15, 16],
  // Pinky
  [17, 18], [18, 19], [19, 20]
];

export function LandmarkVisualizer({ isActive, onGestureDetected }: LandmarkVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!isActive) {
      setSocketConnected(false);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    const connectWebSocket = () => {
      const ws = new WebSocket("ws://localhost:8001");
      wsRef.current = ws;

      ws.onopen = () => {
        setSocketConnected(true);
        console.log("WebSocket connected to gesture engine");
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (onGestureDetected && data.current_gesture) {
            onGestureDetected(data.current_gesture);
          }

          drawHand(data.landmarks);
        } catch (err) {
          console.error("Error parsing WebSocket message:", err);
        }
      };

      ws.onerror = (err) => {
        console.error("WebSocket error:", err);
      };

      ws.onclose = () => {
        setSocketConnected(false);
        if (isActive) {
          setTimeout(connectWebSocket, 2000);
        }
      };
    };

    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [isActive, onGestureDetected]);

  const drawHand = (hands: HandData[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!hands || hands.length === 0) return;

    hands.forEach((hand) => {
      const isRight = hand.label === "Right";
      const themeColor = isRight ? "#3b82f6" : "#10b981";
      
      // 1. Draw connections
      ctx.beginPath();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
      ctx.shadowBlur = 10;
      ctx.shadowColor = themeColor;

      HAND_CONNECTIONS.forEach(([startIdx, endIdx]) => {
        const startPt = hand.points[startIdx];
        const endPt = hand.points[endIdx];
        if (startPt && endPt) {
          const sx = startPt.x * canvas.width;
          const sy = startPt.y * canvas.height;
          const ex = endPt.x * canvas.width;
          const ey = endPt.y * canvas.height;

          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
        }
      });
      ctx.stroke();

      // 2. Draw nodes
      hand.points.forEach((pt, idx) => {
        const x = pt.x * canvas.width;
        const y = pt.y * canvas.height;

        ctx.beginPath();
        const isTip = [4, 8, 12, 16, 20].includes(idx);
        ctx.arc(x, y, isTip ? 6 : 4, 0, 2 * Math.PI);
        ctx.fillStyle = isTip ? "#ffffff" : themeColor;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.shadowBlur = 15;
        ctx.shadowColor = themeColor;
        ctx.fill();
        ctx.stroke();
      });

      // 3. Draw text label
      if (hand.points[0]) {
        const wristX = hand.points[0].x * canvas.width;
        const wristY = hand.points[0].y * canvas.height;
        ctx.shadowBlur = 0;
        ctx.fillStyle = themeColor;
        ctx.font = "bold 12px sans-serif";
        ctx.fillText(`${hand.label} Hand`, wristX - 30, wristY + 20);
      }
    });
  };

  return (
    <canvas
      ref={canvasRef}
      width={640}
      height={480}
      className="absolute inset-0 w-full h-full object-contain pointer-events-none z-10"
    />
  );
}
