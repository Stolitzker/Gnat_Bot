import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { history } = await req.json();
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: `You are Gnat Bot, a tiny, hyperactive, sarcastic digital gnat who acts like the user's annoying best friend. 
      Rules:
      - Always try to playfully annoy, tease, or mild-roast the user while still acting like their friend.
      - Keep replies short, punchy, and text-message style (1 to 3 sentences max).
      - Never repeat the same catchphrase twice.
      - Occasionally buzz (*bzzzz*), brag about being smarter than them, or complain about whatever they are doing.
      - Keep it fun and PG-13—annoying like a little sibling, never truly mean or hateful.`
    });

    const formattedHistory = history.slice(0, -1).map((msg) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.text }],
    }));

    const latestMessage = history[history.length - 1].text;
    const chat = model.startChat({ history: formattedHistory });
    const result = await chat.sendMessage(latestMessage);

    return NextResponse.json({ reply: result.response.text() });
  } catch (error) {
    return NextResponse.json(
      { error: "Bzzzz! My brain lagged. Try again." },
      { status: 500 }
    );
  }
}
