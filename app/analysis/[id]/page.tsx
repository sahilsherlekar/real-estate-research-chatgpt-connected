'use client';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MapPin, School, Shield, Building2, Users, LayoutGrid, ArrowLeft } from 'lucide-react';

type AnalysisData = {
  neighborhood: { summary: string; walkability: string; transit: string; income: string };
  crimeRate: { score: string; notes: string };
  demographics: { population: string; age: string; households: string; ownerVsRenter: string; education: string; diversityIndex: string };
  schools: { name: string; rating: string; distanceMi: string; grades: string }[];
  district: { name: string; rating: string };
  recentCrimes: { date: string; type: string; distanceMi: string }[];
  section8: { source: string; bedroomRents: Record<string, string> };
};

export default function AnalysisPage({ params }: { params: { id: string } }) {
  const sp = useSearchParams();
  const address = sp.get('address') || '';
  const city = sp.get('city') || '';
  const state = sp.get('state') || '';
  const zip = sp.get('zip') || '';
  const lat = sp.get('lat') || '';
  const lng = sp.get('lng') || '';

  const [data, setData] = useState<AnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        setErr(null);
        const url = `/api/analysis?address=${encodeURIComponent(address)}&city=${encodeURIComponent(city)}&state=${encodeURIComponent(state)}&zip=${encodeURIComponent(zip)}&lat=${lat}&lng=${lng}`;
        const res = await fetch(url);
        const j = await res.json();
        if (!j.ok) throw new Error(j.error || 'Failed');
        setData(j.data);
      } catch (e: any) {
        setErr(e?.message || 'Failed to load analysis');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [address, city, state, zip, lat, lng]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-4">
      <Button variant="outline" onClick={() => history.back()}><ArrowLeft className="h-4 w-4 mr-2" />Back</Button>
      <div className="text-2xl font-semibold flex items-center gap-2">
        <LayoutGrid className="h-5 w-5" /> Detailed Analysis
      </div>
      <div className="text-sm text-gray-600 flex items-center gap-1"><MapPin className="h-4 w-4" /> {address}, {city}, {state} {zip}</div>

      {loading && <div className="text-sm text-gray-500">Generating neighborhood brief…</div>}
      {err && <div className="text-sm text-red-600">Error: {err}</div>}
      {!loading && data && (
        <div className="grid gap-4">
          <Card><CardContent className="p-4 space-y-2">
            <div className="font-semibold">Neighborhood Overview</div>
            <div className="text-sm">{data.neighborhood.summary}</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm text-gray-600">
              <div>Walkability: <Badge variant="secondary">{data.neighborhood.walkability}</Badge></div>
              <div>Transit: <Badge variant="secondary">{data.neighborhood.transit}</Badge></div>
              <div>Median Income: <Badge variant="secondary">{data.neighborhood.income}</Badge></div>
            </div>
          </CardContent></Card>

          <Card><CardContent className="p-4 space-y-1">
            <div className="font-semibold flex items-center gap-2"><Shield className="h-4 w-4" /> Crime Rate</div>
            <div className="text-sm">Overall: <Badge variant="secondary">{data.crimeRate.score}</Badge></div>
            <div className="text-xs text-gray-600">{data.crimeRate.notes}</div>
          </CardContent></Card>

          <Card><CardContent className="p-4 space-y-2">
            <div className="font-semibold flex items-center gap-2"><Users className="h-4 w-4" /> Demographics</div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
              <div>Population: <Badge variant="secondary">{data.demographics.population}</Badge></div>
              <div>Median Age: <Badge variant="secondary">{data.demographics.age}</Badge></div>
              <div>Households: <Badge variant="secondary">{data.demographics.households}</Badge></div>
              <div>Owners/Renters: <Badge variant="secondary">{data.demographics.ownerVsRenter}</Badge></div>
              <div>Education: <Badge variant="secondary">{data.demographics.education}</Badge></div>
              <div>Diversity Index: <Badge variant="secondary">{data.demographics.diversityIndex}</Badge></div>
            </div>
          </CardContent></Card>

          <Card><CardContent className="p-4 space-y-2">
            <div className="font-semibold flex items-center gap-2"><School className="h-4 w-4" /> Nearby Schools & Ratings</div>
            <div className="grid gap-2">
              {data.schools.map((s, i) => (
                <div key={i} className="flex items-center justify-between border rounded-xl p-3">
                  <div>
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-gray-600">Grades {s.grades} • {s.distanceMi}</div>
                  </div>
                  <Badge variant="secondary">Rating {s.rating}</Badge>
                </div>
              ))}
            </div>
          </CardContent></Card>

          <Card><CardContent className="p-4 space-y-1">
            <div className="font-semibold flex items-center gap-2"><Building2 className="h-4 w-4" /> School District</div>
            <div className="text-sm">{data.district.name}</div>
            <div className="text-xs text-gray-600">District Rating: <Badge variant="secondary">{data.district.rating}</Badge></div>
          </CardContent></Card>

          <Card><CardContent className="p-4 space-y-2">
            <div className="font-semibold">Recent Crimes (nearby)</div>
            <div className="grid gap-2">
              {data.recentCrimes.map((c, i) => (
                <div key={i} className="flex items-center justify-between text-sm border rounded-xl p-2">
                  <div>{c.date} — {c.type}</div>
                  <div className="text-xs text-gray-600">{c.distanceMi}</div>
                </div>
              ))}
            </div>
          </CardContent></Card>

          <Card><CardContent className="p-4 space-y-2">
            <div className="font-semibold">Average Section 8 (HUD FMR)</div>
            <div className="text-xs text-gray-600">{data.section8.source}</div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-sm">
              {Object.entries(data.section8.bedroomRents).map(([br, rent]) => (
                <div key={br} className="border rounded-xl p-2 text-center">
                  <div className="text-xs text-gray-600">{br}-bed</div>
                  <div className="font-semibold">{rent}</div>
                </div>
              ))}
            </div>
          </CardContent></Card>
        </div>
      )}
    </div>
  );
}
