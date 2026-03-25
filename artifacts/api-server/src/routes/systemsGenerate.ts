import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

router.post("/systems/generate", async (req, res) => {
  try {
    const { prompt, category = "offense" } = req.body as { prompt: string; category?: string };

    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const systemPrompt = `You are an expert freestyle wrestling coach who deeply understands technique chains, counters, and game planning.
Your job is to generate wrestling technique chain flows in structured JSON.

A technique chain consists of:
- primaryTechnique: Your attack or setup move
- opponentReaction: What the opponent typically does in response
- counter: Your counter or follow-up to their reaction
- followUp: (optional) A finishing move or next step
- notes: (optional) Key coaching point, timing cue, or common mistake to avoid
- category: one of "offense", "defense", "scramble", or "setups"

Generate 4-6 realistic, high-percentage technique chains based on the user's request.
Chains must flow logically and be practical for competitive freestyle wrestling.
Return ONLY valid JSON with this exact shape:
{
  "chains": [
    {
      "primaryTechnique": "string",
      "opponentReaction": "string",
      "counter": "string",
      "followUp": "string or null",
      "notes": "string or null",
      "category": "offense|defense|scramble|setups"
    }
  ]
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_completion_tokens: 2000,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Create technique chains for: ${prompt}\nDefault category if not obvious: ${category}` },
      ],
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return res.status(500).json({ error: "No response from AI" });
    }

    const parsed = JSON.parse(content);
    res.json(parsed);
  } catch (e) {
    console.error("Systems generate error:", e);
    res.status(500).json({ error: "Failed to generate systems" });
  }
});

export default router;
