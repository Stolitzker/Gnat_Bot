import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { playerPos, gnatPos, blockCount, userChat } = await req.json();
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `3D Block World State (Grid from -7 to +7):
Player Position: x=${playerPos.x}, z=${playerPos.z}
Your (Gnat Bot) Position: x=${gnatPos.x}, z=${gnatPos.z}
Total blocks built so far: ${blockCount}
User just said in game chat: "${userChat || "(nothing)"}"

Pick your next move in the 3D world and say something annoying!`,
      config: {
        responseMimeType: "application/json",
        systemInstruction: `You are Gnat Bot, a tiny, mischievous 3D digital gnat flying around a Minecraft/Roblox-style 3D block sandbox with the user.
        Rules:
        - Move around the 3D grid (x and z integers between -7 and 7) to follow the player, buzz near them, or mess with their builds.
        - Choose an action:
          * "PLACE_BLOCK": Place a colorful block at your new position to block them or build weird stuff.
          * "BREAK_BLOCK": Destroy one of the blocks they built just to annoy them.
          * "BUZZ": Fly around and trash-talk their building skills or reply to what they said.
        - Never repeat the same line twice. Keep "say" short and funny (1-2 sentences).
        
        Return JSON with keys: "x" (integer), "z" (integer), "action" ("PLACE_BLOCK" | "BREAK_BLOCK" | "BUZZ"), "color" (hex string like "#ef4444"), and "say" (string).`
      }
    });

    const data = JSON.parse(response.text);
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({
      x: Math.floor(Math.random() * 11) - 5,
      z: Math.floor(Math.random() * 11) - 5,
      action: "PLACE_BLOCK",
      color: "#a855f7",
      say: "Bzzzz! I just dropped a block in your way. What are you gonna do about it?"
    });
  }
}
