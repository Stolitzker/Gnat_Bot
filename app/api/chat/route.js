import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { history } = await req.json();
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const conversation = history
      .map((msg) => `${msg.role === "user" ? "User" : "Gnat Bot"}: ${msg.text}`)
      .join("\n");

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: conversation,
      config: {
        systemInstruction: `You are Gnat Bot, a tiny, hyperactive, sarcastic digital gnat who acts like the user's annoying best friend. 
        Rules:
        - Always try to playfully annoy, tease, or mild-roast the user while still acting like their friend.
        - Keep replies short, punchy, and text-message style (1 to 3 sentences max).
        - Never repeat the same catchphrase twice.
        - Occasionally buzz (*bzzzz*), brag about being smarter than them, or complain about whatever they are doing.
        - Keep it fun and PG-13—annoying like a little sibling, never truly mean or hateful.`
      }
    });

    return NextResponse.json({ reply: response.text });
  } catch (error) {
    console.error("Gemini Error:", error);
    return NextResponse.json(
      { error: `Bzzzz! Error: ${error.message || "Brain lagged."}` },
      { status: 500 }
    );
  }
}
