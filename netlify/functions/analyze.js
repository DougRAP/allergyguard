// Netlify serverless function — proxies requests to Anthropic API
// Your API key stays server-side, never exposed to the browser

export default async (req) => {
  // Only allow POST
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "API key not configured. Set ANTHROPIC_API_KEY in Netlify environment variables and redeploy." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const body = await req.json();
    const { base64Image, allergens, scanType, hasCeliac } = body;

    if (!base64Image) {
      return new Response(
        JSON.stringify({ error: "No image provided" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const systemPrompt = `You are a food analysis AI. Analyze the food image and return ONLY valid JSON (no markdown, no backticks, no preamble). Format:
{
  "foods": [{"name":"item name","portion":"estimated portion","calories":number,"protein":number,"carbs":number,"fat":number,"fiber":number}],
  "total": {"calories":number,"protein":number,"carbs":number,"fat":number,"fiber":number},
  "allergens_detected": [{"name":"allergen name","severity":"high|medium|low","source":"where it's found","confidence":"high|medium|low"}],
  "hidden_risks": ["potential hidden allergen sources to watch for"],
  "alert_level": "safe|caution|danger",
  "summary": "Brief 1-2 sentence summary"
}
Be thorough with allergen detection. If unsure, flag as caution. For nutritional estimates, give reasonable approximations based on visual portion sizes. ${hasCeliac ? "User has CELIAC DISEASE - flag ANY potential gluten with highest severity including cross-contamination risks." : ""}`;

    const userMsg = `Analyze this ${scanType === "plate" ? "plate of food" : scanType === "menu" ? "menu" : "ingredient label"}.
My allergen profile: ${allergens && allergens.length > 0 ? allergens.join(", ") : "None specified"}${hasCeliac ? " + Celiac Disease" : ""}.
Identify all foods, estimate nutrition, and check for allergens.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1024,
        system: systemPrompt,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: {
                  type: "base64",
                  media_type: "image/jpeg",
                  data: base64Image,
                },
              },
              { type: "text", text: userMsg },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Anthropic API error:", response.status, errText);
      return new Response(
        JSON.stringify({ error: "AI analysis failed", detail: errText }),
        { status: 502, headers: { "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const text = data.content?.map((b) => b.text || "").join("") || "";
    const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());

    return new Response(JSON.stringify(parsed), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Function error:", err);
    return new Response(
      JSON.stringify({ error: "Analysis failed", detail: err.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
};

export const config = {
  path: "/api/analyze",
};
