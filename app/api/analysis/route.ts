import { NextResponse } from "next/server";

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const address = searchParams.get("address") || "";
  const city = searchParams.get("city") || "";
  const state = searchParams.get("state") || "";
  const zip = searchParams.get("zip") || "";
  const lat = searchParams.get("lat") || "";
  const lng = searchParams.get("lng") || "";

  if (!OPENAI_API_KEY) {
    return NextResponse.json({ ok: false, error: "Missing OPENAI_API_KEY on server" }, { status: 500 });
  }

  const today = new Date().toISOString().slice(0,10);

  const system = `You are a cautious real-estate research assistant. 
- You DO NOT fabricate specific statistics. 
- If a concrete number isn't confidently known without browsing, return the string "unknown" for that field.
- Always tailor content to the given place (address/city/state/zip).
- Provide balanced, neutral, investor-focused language.
Return ONLY valid JSON following the required schema with no additional commentary.`;

  const user = {
    instruction: "Produce an investor-ready neighborhood brief for the property.",
    address, city, state, zip, lat, lng, date: today,
    schema: {
      neighborhood: { summary: "string", walkability: "string", transit: "string", income: "string" },
      crimeRate: { score: "string", notes: "string" },
      demographics: { population: "string", age: "string", households: "string", ownerVsRenter: "string", education: "string", diversityIndex: "string" },
      schools: [{ name: "string", rating: "string", distanceMi: "string", grades: "string" }],
      district: { name: "string", rating: "string" },
      recentCrimes: [{ date: "string", type: "string", distanceMi: "string" }],
      section8: { source: "string", bedroomRents: { "0": "string", "1": "string", "2": "string", "3": "string", "4": "string" } }
    },
    tone: "precise, cautious, investor-first",
    notes: "If unsure, use 'unknown'. Do not invent citations."
  };

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: JSON.stringify(user) }
        ],
        temperature: 0.2
      })
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json({ ok: false, error: `OpenAI error ${res.status}`, details: text }, { status: 500 });
    }
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content || "{}";
    const parsed = JSON.parse(content);

    return NextResponse.json({ ok: true, params: { address, city, state, zip, lat, lng }, data: parsed });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || "Unknown error" }, { status: 500 });
  }
}
