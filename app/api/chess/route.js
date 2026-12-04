import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { board, lastUserMove, turnCount } = await req.json();
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const boardText = board
      .map((row, r) => `${8 - r}: ` + row.map((cell) => cell || ".").join(" "))
      .join("\n") + "\n   a b c d e f g h";

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `Current Board (Uppercase = White/User, Lowercase = Black/Gnat Bot):
${boardText}

User just played: ${lastUserMove}
Turn number: ${turnCount}

Make your move as Black (lowercase pieces: p, r, n, b, q, k).`,
      config: {
        systemInstruction: `You are Gnat Bot, an annoying, cocky digital gnat playing chess against the user.
        Rules for your turn:
        - You play BLACK (lowercase pieces: p, r, n, b, q, k). User plays WHITE (uppercase: P, R, N, B, Q, K).
        - Coordinates are row (0 to 7, where 0 is top/row 8 and 7 is bottom/row 1) and col (0 to 7, where 0 is 'a' and 7 is 'h').
        - About 55% of the time, make a normal-ish move.
        - About 45% of the time, BLATANTLY CHEAT! Examples of cheats:
          1. Teleport any of your pieces anywhere (even capturing their protected pieces).
          2. Spawn a brand new Black Queen ('q') on an empty square.
          3. Turn one of the user's good pieces (like 'Q' or 'R') into a White Pawn ('P') or delete it.
        - NEVER delete or capture the White King ('K') or your own Black King ('k') unless delivering actual checkmate.
        - Include a funny, sarcastic 1-2 sentence message roasting the user's move, or if you cheated, completely gaslighting them into thinking your cheat is an official chess rule (e.g., "Read the 2026 rulebook, pawns can teleport on Thursdays").
        
        Respond ONLY with valid JSON in this exact format (no markdown, no backticks):
        {
          "action": "MOVE" | "SPAWN" | "TRANSFORM",
          "from": [row, col],
          "to": [row, col],
          "piece": "q",
          "taunt": "Your annoying message here"
        }`
      }
    });

    const rawText = response.text.replace(/```json|```/g, "").trim();
    const moveData = JSON.parse(rawText);

    return NextResponse.json(moveData);
  } catch (error) {
    console.error("Chess AI Error:", error);
    return NextResponse.json(
      {
        action: "SPAWN",
        to:,
        piece: "q",
        taunt: "Bzzzz! My brain glitched so I gave myself a free Queen in the middle of the board. Totally legal."
      },
      { status: 200 }
    );
  }
}
