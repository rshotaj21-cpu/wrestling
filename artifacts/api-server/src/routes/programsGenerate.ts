import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

router.post("/programs/generate", async (req, res) => {
  try {
    const {
      name,
      durationWeeks,
      daysPerWeek,
      experienceLevel,
      primaryGoal,
      prs,
    } = req.body as {
      name: string;
      durationWeeks: number;
      daysPerWeek: number;
      experienceLevel: string;
      primaryGoal: string;
      prs: {
        squat?: number;
        deadlift?: number;
        bench?: number;
        powerClean?: number;
        rdl?: number;
        ohp?: number;
      };
    };

    const prLines = [
      prs.squat ? `- Back Squat 1RM: ${prs.squat}kg` : null,
      prs.deadlift ? `- Deadlift 1RM: ${prs.deadlift}kg` : null,
      prs.bench ? `- Bench Press 1RM: ${prs.bench}kg` : null,
      prs.powerClean ? `- Power Clean 1RM: ${prs.powerClean}kg` : null,
      prs.rdl ? `- Romanian Deadlift 1RM: ${prs.rdl}kg` : null,
      prs.ohp ? `- Overhead Press 1RM: ${prs.ohp}kg` : null,
    ].filter(Boolean).join("\n");

    const hasPrs = prLines.length > 0;

    const systemPrompt = `You are an elite strength and conditioning coach specialising in combat sports, specifically freestyle wrestling. You write complete, periodised S&C programs that directly support wrestling performance.

Your programs must:
- Use specific loads as PERCENTAGES of 1RM (e.g. "85% (119kg)") when PRs are provided, otherwise use RPE (e.g. "RPE 8")
- Include appropriate sets × reps (e.g. 4×3, 5×5, 3×8)
- Progress logically week by week (linear or undulating periodisation)
- Use wrestling-relevant exercises: squat, deadlift, power clean, RDL, single-leg work, push/pull balance, explosive movements, grip work
- Taper/deload in the final week if duration ≥ 4 weeks
- Format exercise lines EXACTLY as: "Exercise Name: sets×reps @load\n" (one per line, no bullet points)
- Keep each day's workout concise: 3-6 main exercises maximum

Return ONLY valid JSON in this exact structure (no markdown, no extra keys):
{
  "weeks": [
    {
      "week": 1,
      "days": {
        "Monday": { "active": true, "focus": "Session focus label", "workout": "Exercise 1: 4×5 @80% (112kg)\\nExercise 2: 3×8 @70% (84kg)\\nExercise 3: 3×10 RPE 7" },
        "Tuesday": { "active": false, "focus": "", "workout": "" },
        "Wednesday": { "active": true, "focus": "Session focus label", "workout": "..." },
        "Thursday": { "active": false, "focus": "", "workout": "" },
        "Friday": { "active": true, "focus": "Session focus label", "workout": "..." },
        "Saturday": { "active": false, "focus": "", "workout": "" },
        "Sunday": { "active": false, "focus": "", "workout": "" }
      }
    }
  ]
}

All 7 days must be present in every week's "days" object. Distribute training days evenly across the week (avoid back-to-back hard sessions). Use the exact day names: Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday.`;

    const GOAL_CONTEXT: Record<string, string> = {
      max_strength: "maximal strength development (heavy compound lifts, low reps, high intensity 80-95% 1RM, triples and doubles in peak weeks)",
      power: "explosive power for wrestling (power clean, jump squat, snatch-grip pulls, 60-80% loads for speed, cluster sets)",
      in_season: "in-season maintenance (moderate volume, 65-75% loads, preserve strength without accumulated fatigue, 2-3 days max)",
      peak: "pre-competition peaking (reduce volume by 40-50% final 2 weeks, maintain intensity, sharpen explosive power)",
      fitness: "general strength and fitness base-building (balanced volume, GPP, 70-80% loads, 3×10 patterns)",
    };

    const LEVEL_CONTEXT: Record<string, string> = {
      beginner: "beginner (0-2yrs lifting experience: simple linear progression, technique-first, 3×8-10 rep ranges, conservative loads)",
      intermediate: "intermediate (2-5yrs: moderate complexity, some periodisation, power movements acceptable)",
      advanced: "advanced (5+yrs: complex periodisation, high intensity work, full competition-style lifts)",
      elite: "elite/competitive: maximum sport-specificity, complex conjugate or block periodisation, high frequency acceptable",
    };

    const userMessage = `Create a ${durationWeeks}-week S&C program for a freestyle wrestler.

Program name: "${name}"
Experience level: ${LEVEL_CONTEXT[experienceLevel] || experienceLevel}
Primary goal: ${GOAL_CONTEXT[primaryGoal] || primaryGoal}
Training sessions per week: ${daysPerWeek}
${hasPrs ? `\nKnown 1RM Personal Records:\n${prLines}\n\nCalculate all working loads as percentages of these PRs. Show the weight in kg in brackets after the percentage.` : "\nNo 1RM data provided — use RPE ratings (RPE 7-9) for all load prescriptions."}

Choose the ${daysPerWeek} best training days spread through the week. Set all other days to inactive (active: false, focus: "", workout: ""). Ensure logical periodisation across all ${durationWeeks} weeks.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_completion_tokens: 4000,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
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
    console.error("Program generate error:", e);
    res.status(500).json({ error: "Failed to generate program" });
  }
});

export default router;
