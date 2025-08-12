# Investor Finder — LLM Analysis (Next.js)

This version powers the **Detailed Analysis** page via the OpenAI Chat Completions API.
It asks the model for a structured JSON brief about the area (neighborhood, crime, demographics,
schools & district, recent crimes, Section 8 FMR). The model is instructed to return **"unknown"** instead of fabricating stats.

## Deploy on Vercel
1. Push the unzipped folder to GitHub and import into Vercel.
2. Add Environment Variables before first deploy:
   - `NEXT_PUBLIC_VITE_DATA_MODE=rapidapi`
   - `VITE_RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY` (Zillow Real-Time Data via RapidAPI)
   - `OPENAI_API_KEY=YOUR_OPENAI_KEY`
   - (optional) `OPENAI_MODEL=gpt-4o-mini`
3. Deploy.

## How it works
- `/api/analysis` calls OpenAI with a strict JSON schema and low temperature.
- The UI renders the JSON as separate sections on `/analysis/[id]`.
- If the model is unsure, fields may show **unknown**.

## Notes & Limits
- LLM answers are not authoritative; for verified numbers, wire direct data APIs.
- You can change the model via `OPENAI_MODEL`. Lower-cost models will be faster/cheaper.
