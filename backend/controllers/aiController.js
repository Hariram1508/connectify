export async function chatWithAI(req, res) {
  try {
    const { message, history = [] } = req.body || {};
    const cleanMessage = (message || "").trim();

    if (!cleanMessage) {
      return res.status(400).json({ message: "Message is required" });
    }
    if (cleanMessage.length > 2000) {
      return res.status(400).json({ message: "Message must be under 2000 characters" });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "your-gemini-api-key") {
      return res.json({
        reply:
          "Connectify AI is ready! Add your free `GEMINI_API_KEY` from Google AI Studio (https://aistudio.google.com/apikey) to `backend/.env` and restart the server to unlock full Gemini responses.",
        configured: false
      });
    }

    const contents = [
      ...history.slice(-10).map((item) => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: String(item.text || "").slice(0, 2000) }]
      })),
      { role: "user", parts: [{ text: cleanMessage }] }
    ];

    const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: "You are Connectify AI, a friendly, concise assistant built into the Connectify chat app. Help users write messages, answer questions, brainstorm ideas, or translate text cleanly."
              }
            ]
          },
          contents
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      const errMsg = data?.error?.message || "Gemini API request failed";
      return res.status(502).json({ message: errMsg });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text)
        .filter(Boolean)
        .join("\n") || "I couldn't generate a response right now. Please try again.";

    res.json({ reply, configured: true });
  } catch (error) {
    res.status(500).json({ message: "AI assistant error", error: error.message });
  }
}
