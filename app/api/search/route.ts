import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const location = searchParams.get("location") || "";
  const status = searchParams.get("status") || "for_sale";
  const host = process.env.VITE_RAPIDAPI_HOST || "real-time-zillow-data.p.rapidapi.com";
  const key = process.env.VITE_RAPIDAPI_KEY;

  if (!key) {
    return NextResponse.json({ error: "Missing RapidAPI key on server" }, { status: 500 });
  }

  const url = new URL(`https://${host}/search`);
  url.searchParams.set("location", location);
  url.searchParams.set("status", status);

  const res = await fetch(url.toString(), {
    headers: { "X-RapidAPI-Key": key, "X-RapidAPI-Host": host }
  });

  if (!res.ok) {
    const txt = await res.text();
    return NextResponse.json({ error: `Upstream error ${res.status}`, details: txt }, { status: 500 });
  }

  const data = await res.json();
  return NextResponse.json(data);
}
