'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Check, DollarSign, Home, MapPin, Search as SearchIcon, TrendingUp, X, Filter, Star, Download, Share2, Heart, Info } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import Link from 'next/link';

type Listing = {
  id: string; address: string; city: string; state: string; zip: string;
  price: number; beds: number; baths: number; sqft: number;
  lotSqft?: number; yearBuilt?: number; hoa?: number;
  propertyTaxAnnual?: number; insuranceAnnual?: number;
  description?: string; img?: string; images?: string[]; daysOnMarket?: number;
  rentEstimate?: number; neighborhood?: string; lat?: number; lng?: number;
  priceHistory?: { date: string; price: number }[]; comps?: Comp[];
};
type Comp = { id: string; address: string; beds: number; baths: number; sqft: number; soldPrice: number; soldDate: string; distanceMi: number; };

const MOCK_LISTINGS: Listing[] = [
  { id:'JCNJ-001', address:'123 Grove St', city:'Jersey City', state:'NJ', zip:'07302', price:849000, beds:3, baths:2, sqft:1450, lotSqft:900, yearBuilt:1990, hoa:0, propertyTaxAnnual:13200, insuranceAnnual:1800, description:'Bright 3BR near PATH.', img:'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=1200&auto=format&fit=crop', images:['https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1502673530728-f79b4cab31b1?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1505692794403-34d4982b7a3a?q=80&w=1200&auto=format&fit=crop'], daysOnMarket:14, rentEstimate:4700, neighborhood:'Downtown', lat:40.719, lng:-74.042, priceHistory:[{date:'2024-08-01', price:820000},{date:'2025-02-01', price:830000},{date:'2025-06-01', price:849000}], comps:[{id:'c1',address:'145 Bay St',beds:3,baths:2,sqft:1500,soldPrice:875000,soldDate:'2025-06-15',distanceMi:0.4}] },
  { id:'DAL-002', address:'4321 Henderson Ave', city:'Dallas', state:'TX', zip:'75206', price:515000, beds:4, baths:3, sqft:1850, lotSqft:4800, yearBuilt:1985, hoa:300, propertyTaxAnnual:9800, insuranceAnnual:1600, description:'Solid 4/3 with ADU potential.', img:'https://images.unsplash.com/photo-1523217582562-09d0def993a6?q=80&w=1200&auto=format&fit=crop', images:['https://images.unsplash.com/photo-1523217582562-09d0def993a6?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1560185127-6ed189bf02f4?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200&auto=format&fit=crop'], daysOnMarket:7, rentEstimate:3200, neighborhood:'Lower Greenville', lat:32.815, lng:-96.779, priceHistory:[{date:'2024-08-01', price:489000},{date:'2025-01-01', price:505000},{date:'2025-07-01', price:515000}], comps:[{id:'c2',address:'77 Belmont Ave',beds:4,baths:3,sqft:1950,soldPrice:540000,soldDate:'2025-05-12',distanceMi:0.9}] }
];

function currency(n?: number) { if (n === undefined || Number.isNaN(n)) return '-'; return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n); }
function monthlyPI(principal: number, annualRatePct: number, termYears: number) { const r=annualRatePct/100/12; const n=termYears*12; if(r===0) return principal/n; return (principal*r*Math.pow(1+r,n))/(Math.pow(1+r,n)-1); }
function pct(n?: number) { if (n === undefined || Number.isNaN(n)) return '-'; return `${(n*100).toFixed(1)}%`; }

const DATA_MODE = (globalThis as any).NEXT_PUBLIC_VITE_DATA_MODE ?? (typeof process!=='undefined' ? (process as any).env?.NEXT_PUBLIC_VITE_DATA_MODE : 'mock') ?? 'mock';
const memCache = new Map<string, Listing[]>();

async function fetchRapidApiListings(query: string): Promise<Listing[]> {
  const res = await fetch(`/api/search?location=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error(`Search failed (${res.status})`);
  const data = await res.json();
  const items = (data?.results ?? data?.data ?? []).slice(0, 60);
  return items.map((it: any, i: number) => ({
    id: it.zpid?.toString?.() ?? it.id ?? `rapid-${i}`,
    address: it.address?.streetAddress ?? it.address ?? '',
    city: it.address?.city ?? it.city ?? '',
    state: it.address?.state ?? it.state ?? '',
    zip: it.address?.zipcode ?? it.zipcode ?? it.zip ?? '',
    price: it.price ?? it.unformattedPrice ?? 0,
    beds: it.bedrooms ?? it.beds ?? 0,
    baths: it.bathrooms ?? it.baths ?? 0,
    sqft: it.livingArea ?? it.area ?? it.sqft ?? 0,
    lotSqft: it.lotArea ?? it.lotAreaValue ?? undefined,
    yearBuilt: it.yearBuilt ?? undefined,
    hoa: it.hoaFee ?? it.hoa ?? undefined,
    propertyTaxAnnual: it.taxAnnualAmount ?? undefined,
    insuranceAnnual: undefined,
    description: it.hdpData?.homeInfo?.description ?? it.description ?? '',
    img: it.imgSrc ?? it.photos?.[0]?.url ?? undefined,
    images: (it.photos?.map((p:any)=>p.url).filter(Boolean) ?? (it.imgSrc ? [it.imgSrc] : [])).slice(0,6),
    daysOnMarket: it.daysOnZillow ?? it.dom ?? undefined,
    rentEstimate: it.rentZestimate ?? undefined,
    neighborhood: it.neighborhood?.name ?? undefined,
    lat: it.latitude ?? undefined,
    lng: it.longitude ?? undefined,
    priceHistory: [],
    comps: [],
  }));
}

const DataProvider = {
  async search(query: string): Promise<Listing[]> {
    if (!query?.trim()) return MOCK_LISTINGS;
    const key = `q:${query.toLowerCase()}`;
    if (memCache.has(key)) return memCache.get(key)!;
    let data: Listing[];
    if (DATA_MODE === 'rapidapi') data = await fetchRapidApiListings(query);
    else {
      const q = query.toLowerCase();
      data = MOCK_LISTINGS.filter(l => l.address.toLowerCase().includes(q)||l.city.toLowerCase().includes(q)||l.state.toLowerCase().includes(q)||l.zip.includes(q));
    }
    memCache.set(key, data);
    return data;
  }
};

function Metric({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (<div className="flex flex-col p-3 rounded-2xl bg-muted/40 border border-border min-w-[140px]">
    <span className="text-xs text-muted-foreground">{label}</span>
    <span className="text-lg font-semibold">{value}</span>
    {hint && <span className="text-[11px] text-muted-foreground mt-1">{hint}</span>}
  </div>);
}
function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 4000); return () => clearTimeout(t); }, [onClose]);
  return (<div className="fixed bottom-4 right-4 bg-black text-white text-sm px-4 py-2 rounded-xl shadow-lg">{message}</div>);
}

function ImageRow({ images, alt }: { images?: string[]; alt: string }) {
  const list = images && images.length ? images : [];
  if (!list.length) return <div className="h-36 w-full bg-gray-100 grid place-items-center text-muted-foreground"><Home className="h-6 w-6"/></div>;
  return (
    <div className="scroll-row rounded-2xl overflow-hidden">
      {list.map((src, idx) => (<img key={idx} src={src} alt={alt} className="h-36 w-full object-cover rounded-xl" />))}
    </div>
  );
}

function ListingCard({ l, onOpen, onFav, isFav }: { l: Listing; onOpen: (id: string) => void; onFav: (l: Listing) => void; isFav: boolean }) {
  const pricePerSqft = l.sqft ? l.price / l.sqft : undefined;
  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      <div className="w-full cursor-pointer" onClick={() => onOpen(l.id)}>
        <ImageRow images={l.images?.length ? l.images : (l.img ? [l.img] : [])} alt={l.address} />
      </div>
      <CardContent className="p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div className="font-semibold text-lg">{currency(l.price)}</div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{l.daysOnMarket ?? '-'} DOM</Badge>
            <button aria-label="favorite" onClick={() => onFav(l)} className={`p-1 rounded-full ${isFav ? "text-red-500" : "text-gray-500"}`}><Heart className="h-4 w-4"/></button>
          </div>
        </div>
        <div className="text-sm text-muted-foreground flex items-center gap-1"><MapPin className="h-4 w-4" /> {l.address}, {l.city}, {l.state} {l.zip}</div>
        <div className="text-sm text-muted-foreground">
          {l.beds} bd • {l.baths} ba • {l.sqft?.toLocaleString?.() ?? '-'} sqft {pricePerSqft ? <span className="ml-2">• {currency(pricePerSqft)}/sqft</span> : null}
        </div>
        <Link href={`/analysis/${encodeURIComponent(l.id)}?address=${encodeURIComponent(l.address)}&city=${encodeURIComponent(l.city)}&state=${encodeURIComponent(l.state)}&zip=${encodeURIComponent(l.zip)}&lat=${l.lat ?? ''}&lng=${l.lng ?? ''}`}>
          <Button variant="outline" size="sm" className="mt-1"><Info className="h-4 w-4 mr-1"/> Detailed analysis</Button>
        </Link>
      </CardContent>
    </Card>
  );
}

function Details({ listing, open, onClose, onShare, onExportCsv, onFavToggle, isFav }: { listing?: Listing; open: boolean; onClose: () => void; onShare: (l: Listing) => void; onExportCsv: (l: Listing) => void; onFavToggle: (l: Listing) => void; isFav: boolean }) {
  const [dpPct, setDpPct] = useState(20);
  const [rate, setRate] = useState(6.5);
  const [term, setTerm] = useState(30);
  const [vacancyPct, setVacancyPct] = useState(5);
  const [maintPct, setMaintPct] = useState(8);
  const [pmPct, setPmPct] = useState(8);
  const [rehab, setRehab] = useState(0);
  const [taxPct, setTaxPct] = useState(1.5);
  const [insPct, setInsPct] = useState(0.35);

  const fin = React.useMemo(() => {
    if (!listing) return null;
    const price = listing.price;
    const down = (dpPct / 100) * price;
    const loanAmount = Math.max(price - down, 0);
    const pi = monthlyPI(loanAmount, rate, term);

    const hoa = listing.hoa ?? 0;
    const tax = (listing.propertyTaxAnnual ?? (price * (taxPct / 100)));
    const ins = (listing.insuranceAnnual ?? (price * (insPct / 100)));

    const rent = listing.rentEstimate ?? 0;
    const vacancy = (vacancyPct / 100) * (rent * 12);
    const maintenance = (maintPct / 100) * (rent * 12);
    const pm = (pmPct / 100) * (rent * 12);

    const operating = hoa + tax + ins + vacancy + maintenance + pm;
    const noi = rent * 12 - operating;
    const annualPI = pi * 12;
    const capRate = noi / price;
    const dscr = annualPI > 0 ? noi / annualPI : undefined;
    const cashFlowMonthly = (noi - annualPI) / 12;

    const pricePerSqft = listing.sqft ? listing.price / listing.sqft : undefined;
    const compsAvgPsf = listing.comps && listing.comps.length ? listing.comps.reduce((sum, c) => sum + c.soldPrice / c.sqft, 0) / listing.comps.length : undefined;
    const arv = compsAvgPsf && listing.sqft ? compsAvgPsf * listing.sqft : undefined;
    const equityUpside = (arv ?? price) - price;

    const initialCash = down + rehab;
    const coc = initialCash > 0 ? (cashFlowMonthly * 12) / initialCash : undefined;

    let remaining = loanAmount, interestY = 0, principalY = 0;
    const r = rate / 100 / 12;
    for (let m = 0; m < 12; m++) { const interest = remaining * r; const principal = pi - interest; interestY += interest; principalY += principal; remaining -= principal; }

    const flipProfit = (arv ?? price) - price - rehab - (0.08 * price);
    const brrrrCashOut = Math.max(((arv ?? price) * 0.75) - loanAmount, 0);

    return { price, down, loanAmount, pi, hoa, tax, ins, rent, vacancy, maintenance, pm, operating, noi, annualPI, capRate, dscr, cashFlowMonthly, coc, pricePerSqft, arv, equityUpside, rehab, taxPct, insPct, interestY, principalY, flipProfit, brrrrCashOut, initialCash };
  }, [listing, dpPct, rate, term, vacancyPct, maintPct, pmPct, rehab, taxPct, insPct]);

  if (!listing) return null;

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-4xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-start justify-between w-full">
            <span>{listing.address}, {listing.city}, {listing.state} {listing.zip}</span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => onFavToggle(listing)}><Star className="h-4 w-4 mr-1" />{isFav ? "Unfavorite" : "Favorite"}</Button>
              <Button variant="outline" size="sm" onClick={() => onExportCsv(listing)}><Download className="h-4 w-4 mr-1"/>CSV</Button>
              <Button variant="outline" size="sm" onClick={() => onShare(listing)}><Share2 className="h-4 w-4 mr-1"/>Share</Button>
              <Button variant="ghost" size="icon" onClick={onClose}><X className="h-5 w-5" /></Button>
            </div>
          </SheetTitle>
        </SheetHeader>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl overflow-hidden">
            <div className="scroll-row">
              {(listing.images?.length ? listing.images : (listing.img ? [listing.img] : [])).map((src, i) => (
                <img key={i} src={src!} alt={listing.address} className="h-64 w-full object-cover rounded-xl" />
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2 items-center">
              <Badge><Home className="h-3.5 w-3.5 mr-1" />{listing.beds} bd</Badge>
              <Badge variant="secondary">{listing.baths} ba</Badge>
              <Badge variant="outline">{listing.sqft?.toLocaleString?.() ?? '-'} sqft</Badge>
              {listing.yearBuilt && <Badge variant="secondary">Built {listing.yearBuilt}</Badge>}
              {listing.daysOnMarket !== undefined && (<Badge variant="outline">{listing.daysOnMarket} days on market</Badge>)}
            </div>
            <div className="text-3xl font-bold">{currency(listing.price)}</div>
            <p className="text-sm text-muted-foreground leading-relaxed">{listing.description}</p>
            <div className="grid grid-cols-2 gap-2">
              <Metric label="Rent Est." value={currency(listing.rentEstimate)} />
              <Metric label="$ / sqft" value={currency(fin?.pricePerSqft)} />
              <Metric label="Property Tax (yr)" value={currency(fin?.tax)} />
              <Metric label="Insurance (yr)" value={currency(fin?.ins)} />
            </div>
            <Link href={`/analysis/${encodeURIComponent(listing.id)}?address=${encodeURIComponent(listing.address)}&city=${encodeURIComponent(listing.city)}&state=${encodeURIComponent(listing.state)}&zip=${encodeURIComponent(listing.zip)}&lat=${listing.lat ?? ''}&lng=${listing.lng ?? ''}`}>
              <Button variant="outline" size="sm"><Info className="h-4 w-4 mr-1"/> Detailed analysis</Button>
            </Link>
          </div>
        </div>

        <div className="mt-6 p-4 rounded-2xl border">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><DollarSign className="h-4 w-4"/> Financing & Ops Assumptions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <Control label={`Down Payment ${dpPct}%`} value={`${dpPct}%`}><Slider value={[dpPct]} onValueChange={(v) => setDpPct(v[0])} min={0} max={50} step={1} /></Control>
            <Control label={`Interest Rate ${rate}%`} value={`${rate}%`}><Slider value={[rate]} onValueChange={(v) => setRate(v[0])} min={0} max={12} step={0.125} /></Control>
            <Control label={`Term ${term} yrs`} value={`${term} yrs`}><Slider value={[term]} onValueChange={(v) => setTerm(v[0])} min={10} max={40} step={1} /></Control>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 mt-6">
            <Control label={`Vacancy ${vacancyPct}%`} value={`${vacancyPct}%`}><Slider value={[vacancyPct]} onValueChange={(v) => setVacancyPct(v[0])} min={0} max={15} step={1} /></Control>
            <Control label={`Maintenance ${maintPct}%`} value={`${maintPct}%`}><Slider value={[maintPct]} onValueChange={(v) => setMaintPct(v[0])} min={0} max={20} step={1} /></Control>
            <Control label={`Mgmt ${pmPct}%`} value={`${pmPct}%`}><Slider value={[pmPct]} onValueChange={(v) => setPmPct(v[0])} min={0} max={15} step={1} /></Control>
            <Control label={`Rehab $${rehab.toLocaleString()}`} value={currency(rehab)}><Slider value={[rehab]} onValueChange={(v) => setRehab(v[0])} min={0} max={200000} step={1000} /></Control>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6">
            <Control label={`Tax Estimator ${taxPct}%`} value={`${taxPct}%`}><Slider value={[taxPct]} onValueChange={(v) => setTaxPct(Number(v[0].toFixed(2)))} min={0.5} max={3} step={0.05} /></Control>
            <Control label={`Insurance Estimator ${insPct}%`} value={`${insPct}%`}><Slider value={[insPct]} onValueChange={(v) => setInsPct(Number(v[0].toFixed(2)))} min={0.1} max={1} step={0.05} /></Control>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
            <Metric label="Monthly P&I" value={currency(fin?.pi)} />
            <Metric label="NOI (yr)" value={currency(fin?.noi)} />
            <Metric label="Cap Rate" value={pct(fin?.capRate)} />
            <Metric label="DSCR" value={fin?.dscr?.toFixed(2) ?? '-'} />
            <Metric label="Cash Flow / mo" value={currency(fin?.cashFlowMonthly)} />
            <Metric label="CoC Return" value={pct(fin?.coc)} />
            <Metric label="ARV (est)" value={currency(fin?.arv)} />
            <Metric label="Upside vs Price" value={currency(fin?.equityUpside)} />
          </div>
        </div>

        <Tabs defaultValue="overview" className="mt-6">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="financials">Financials</TabsTrigger>
            <TabsTrigger value="comps">Comps</TabsTrigger>
            <TabsTrigger value="trend">Trends</TabsTrigger>
            <TabsTrigger value="exits">Exit Strategies</TabsTrigger>
            <TabsTrigger value="map">Map</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <Card><CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
              <Metric label="Beds" value={listing.beds} />
              <Metric label="Baths" value={listing.baths} />
              <Metric label="Sqft" value={listing.sqft?.toLocaleString?.() ?? '-'} />
              <Metric label="Lot Sqft" value={listing.lotSqft?.toLocaleString() ?? '-'} />
              <Metric label="Year Built" value={listing.yearBuilt ?? '-'} />
              <Metric label="HOA (yr)" value={listing.hoa ? `$${listing.hoa}` : '-'} />
              <Metric label="Neighborhood" value={listing.neighborhood ?? '-'} />
              <Metric label="Days on Market" value={listing.daysOnMarket ?? '-' } />
            </CardContent></Card>
          </TabsContent>

          <TabsContent value="financials" className="space-y-4">
            <Card><CardContent className="p-4 space-y-3">
              <h4 className="font-semibold">Annual Operating Breakdown</h4>
              <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                <Metric label="Rent (yr)" value={currency((listing.rentEstimate ?? 0) * 12)} />
                <Metric label="Vacancy" value={currency((vacancyPct / 100) * (listing.rentEstimate ?? 0) * 12)} />
                <Metric label="Maintenance" value={currency((maintPct / 100) * (listing.rentEstimate ?? 0) * 12)} />
                <Metric label="Mgmt" value={currency((pmPct / 100) * (listing.rentEstimate ?? 0) * 12)} />
                <Metric label="Taxes" value={currency(fin?.tax)} />
                <Metric label="Insurance" value={currency(fin?.ins)} />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Metric label="Operating (yr)" value={currency(fin?.operating)} />
                <Metric label="NOI (yr)" value={currency(fin?.noi)} />
                <Metric label="Debt Service (yr)" value={currency(fin?.annualPI)} />
                <Metric label="Cash Flow (yr)" value={currency((fin?.cashFlowMonthly ?? 0) * 12)} />
              </div>
            </CardContent></Card>
          </TabsContent>

          <TabsContent value="comps" className="space-y-3">
            {listing.comps && listing.comps.length ? (
              <div className="grid gap-2">
                {listing.comps.map((c) => (
                  <div key={c.id} className="p-3 rounded-xl border flex items-center justify-between">
                    <div>
                      <div className="font-medium">{c.address}</div>
                      <div className="text-sm text-muted-foreground">{c.beds} bd • {c.baths} ba • {c.sqft.toLocaleString()} sqft • {c.distanceMi.toFixed(1)} mi</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">{currency(c.soldPrice)}</div>
                      <div className="text-xs text-muted-foreground">Sold {new Date(c.soldDate).toLocaleDateString()}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (<div className="text-sm text-muted-foreground">No comps available (provider-dependent).</div>)}
          </TabsContent>

          <TabsContent value="trend" className="space-y-3">
            <Card><CardContent className="p-4">
              <h4 className="font-semibold mb-2 flex items-center gap-2"><TrendingUp className="h-4 w-4"/> Price History</h4>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={listing.priceHistory ?? []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tickFormatter={(d) => new Date(d).toLocaleDateString()} />
                    <YAxis tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v: number) => currency(v)} labelFormatter={(l) => new Date(l).toLocaleDateString()} />
                    <Line type="monotone" dataKey="price" strokeWidth={2} dot />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent></Card>
          </TabsContent>

          <TabsContent value="exits" className="space-y-3">
            <Card><CardContent className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border p-3"><div className="font-semibold mb-1">Flip</div><Metric label="Est. Profit" value={currency(fin?.flipProfit)} /><div className="text-xs text-muted-foreground">Assumes ~8% round-trip costs</div></div>
              <div className="rounded-xl border p-3"><div className="font-semibold mb-1">BRRR (75% LTV Refi)</div><Metric label="Cash-Out at Refi" value={currency(fin?.brrrrCashOut)} /><div className="text-xs text-muted-foreground">Refi against ARV at 75% LTV</div></div>
              <div className="rounded-xl border p-3"><div className="font-semibold mb-1">Long-Term Hold</div><Metric label="Cash Flow / mo" value={currency(fin?.cashFlowMonthly)} /><Metric label="CoC Return" value={pct(fin?.coc)} /></div>
            </CardContent></Card>
          </TabsContent>

          <TabsContent value="map" className="space-y-3">
            <Card><CardContent className="p-4 space-y-2 text-sm text-muted-foreground">
              {!listing.lat || !listing.lng ? (
                <div>Map preview unavailable (no coordinates). <a className="underline" target="_blank" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${listing.address}, ${listing.city}, ${listing.state} ${listing.zip}`)}`}>Open in Google Maps</a></div>
              ) : (
                <iframe title="map" className="w-full h-72 rounded-xl" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://www.google.com/maps?q=${listing.lat},${listing.lng}&z=15&output=embed`}></iframe>
              )}
              <div className="text-xs">(Full map with markers available if your provider includes coordinates.)</div>
            </CardContent></Card>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}

function Control({ label, value, children }: { label: string; value?: string; children: React.ReactNode }) {
  return (<div><div className="flex items-center justify-between mb-2"><span className="text-sm font-medium">{label}</span>{value && <span className="text-xs text-muted-foreground">{value}</span>}</div>{children}</div>);
}

export default function App() {
  const [q, setQ] = useState('');
  const [rawResults, setRawResults] = useState<Listing[]>(MOCK_LISTINGS);
  const [openId, setOpenId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<string[]>([]);

  const [fPriceMin, setFPriceMin] = useState<number | undefined>();
  const [fPriceMax, setFPriceMax] = useState<number | undefined>();
  const [fBeds, setFBeds] = useState<number | undefined>();
  const [fBaths, setFBaths] = useState<number | undefined>();
  const [fSqftMin, setFSqftMin] = useState<number | undefined>();
  const [fDomMax, setFDomMax] = useState<number | undefined>();
  const [fHoa, setFHoa] = useState<'any'|'yes'|'no'>('any');
  const [fYearMin, setFYearMin] = useState<number | undefined>();

  const [sortKey, setSortKey] = useState<'price'|'psf'|'dom'|'cap'|'cash'>('price');
  const [sortDir, setSortDir] = useState<'asc'|'desc'>('asc');

  const [page, setPage] = useState(1);
  const pageSize = 12;

  const [favs, setFavs] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('reifavs') || '[]'); } catch { return []; } });
  useEffect(() => { localStorage.setItem('reifavs', JSON.stringify(favs)); }, [favs]);
  const isFav = (id?: string | null) => (!!id && favs.includes(id!));

  const openListing = rawResults.find((r) => r.id === openId);

  const debTimer = useRef<number | null>(null);
  function queueSearch(val: string) {
    setQ(val);
    if (debTimer.current) window.clearTimeout(debTimer.current);
    debTimer.current = window.setTimeout(handleSearch, 450);
  }

  useEffect(() => {
    const url = new URL(window.location.href);
    const qp = url.searchParams;
    const qParam = qp.get('q');
    if (qParam) { setQ(qParam); handleSearch(qParam); }
    const pmin = qp.get('pmin'), pmax = qp.get('pmax'), beds = qp.get('beds'), baths = qp.get('baths');
    setFPriceMin(pmin ? Number(pmin) : undefined);
    setFPriceMax(pmax ? Number(pmax) : undefined);
    setFBeds(beds ? Number(beds) : undefined);
    setFBaths(baths ? Number(baths) : undefined);
  }, []);

  function writeSearchToUrl() {
    const url = new URL(window.location.href);
    const qp = url.searchParams;
    if (q) qp.set('q', q); else qp.delete('q');
    if (fPriceMin) qp.set('pmin', String(fPriceMin)); else qp.delete('pmin');
    if (fPriceMax) qp.set('pmax', String(fPriceMax)); else qp.delete('pmax');
    if (fBeds) qp.set('beds', String(fBeds)); else qp.delete('beds');
    if (fBaths) qp.set('baths', String(fBaths)); else qp.delete('baths');
    window.history.replaceState({}, '', `${url.pathname}?${qp.toString()}`);
  }
  useEffect(() => { writeSearchToUrl(); }, [q, fPriceMin, fPriceMax, fBeds, fBaths]);

  async function handleSearch(forced?: string) {
    try {
      const term = (forced ?? q).trim();
      const data = await DataProvider.search(term);
      setRawResults(data);
      setPage(1);
    } catch (e: any) {
      setToasts((t) => [...t, e?.message || 'Search failed']);
    }
  }

  const filtered = useMemo(() => {
    let arr = [...rawResults];
    arr = arr.filter((l) => (fPriceMin ? l.price >= fPriceMin : true) && (fPriceMax ? l.price <= fPriceMax : true));
    arr = arr.filter((l) => (fBeds ? (l.beds ?? 0) >= fBeds : true) && (fBaths ? (l.baths ?? 0) >= fBaths : true));
    arr = arr.filter((l) => (fSqftMin ? (l.sqft ?? 0) >= fSqftMin : true));
    arr = arr.filter((l) => (fDomMax ? (l.daysOnMarket ?? 0) <= fDomMax : true));
    arr = arr.filter((l) => (fHoa === 'any' ? true : fHoa === 'yes' ? (l.hoa ?? 0) > 0 : (l.hoa ?? 0) === 0));
    arr = arr.filter((l) => (fYearMin ? (l.yearBuilt ?? 0) >= fYearMin : true));

    const cap = (l: Listing) => {
      const rent = l.rentEstimate ?? 0;
      const taxes = l.propertyTaxAnnual ?? l.price * 0.015;
      const ins = l.insuranceAnnual ?? l.price * 0.0035;
      const noi = rent * 12 - (taxes + ins + rent * 12 * (0.05 + 0.08 + 0.08));
      return l.price ? noi / l.price : 0;
    };
    const cash = (l: Listing) => {
      const down = 0.2 * l.price;
      const pi = monthlyPI(l.price - down, 6.5, 30) * 12;
      const rent = l.rentEstimate ?? 0;
      const taxes = l.propertyTaxAnnual ?? l.price * 0.015;
      const ins = l.insuranceAnnual ?? l.price * 0.0035;
      const noi = rent * 12 - (taxes + ins + rent * 12 * (0.05 + 0.08 + 0.08));
      return (noi - pi) / 12;
    };

    arr.sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      const aPsf = a.sqft ? a.price / a.sqft : Infinity;
      const bPsf = b.sqft ? b.price / b.sqft : Infinity;
      const keyer: any = {
        price: () => (a.price - b.price) * dir,
        psf: () => ((aPsf - bPsf) * dir),
        dom: () => (((a.daysOnMarket ?? 0) - (b.daysOnMarket ?? 0)) * dir),
        cap: () => ((cap(a) - cap(b)) * dir),
        cash: () => ((cash(a) - cash(b)) * dir),
      };
      return keyer[sortKey]();
    });
    return arr;
  }, [rawResults, fPriceMin, fPriceMax, fBeds, fBaths, fSqftMin, fDomMax, fHoa, fYearMin, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  function toggleFav(l: Listing) { setFavs((prev) => (prev.includes(l.id) ? prev.filter((i) => i !== l.id) : [...prev, l.id])); }
  function shareListing(l: Listing) {
    const subject = encodeURIComponent(`Deal: ${l.address}, ${l.city}`);
    const body = encodeURIComponent([`${l.address}, ${l.city}, ${l.state} ${l.zip}`, `Price: ${currency(l.price)} | Beds/Baths: ${l.beds}/${l.baths} | Sqft: ${l.sqft}`, `Est. Rent: ${currency(l.rentEstimate)} | DOM: ${l.daysOnMarket ?? '-'}`, window.location.href].join('\n'));
    window.open(`mailto:?subject=${subject}&body=${body}`);
  }
  function exportCsv(l: Listing) {
    const rows = [["Address", `${l.address}, ${l.city}, ${l.state} ${l.zip}`], ["Price", l.price], ["Beds", l.beds], ["Baths", l.baths], ["Sqft", l.sqft], ["RentEstimate", l.rentEstimate ?? ""], ["DOM", l.daysOnMarket ?? ""]];
    const csv = rows.map((r) => r.map((x) => `"${String(x).replaceAll('"','""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = `deal-${l.id}.csv`; a.click(); URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 backdrop-blur bg-background/80 border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="h-9 w-9 rounded-2xl grid place-items-center bg-primary/10"><Home className="h-5 w-5" /></div>
          <div className="font-semibold">Investor Finder</div>
          <Badge variant="secondary" className="ml-2">AI Analysis</Badge>

          <form onSubmit={(e)=>{e.preventDefault(); handleSearch();}} className="ml-auto flex items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-[420px]">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search city, state, ZIP, or address (e.g., Jersey City)" value={q} onChange={(e) => { setQ(e.target.value); if(e.target.value.length>=2) { if ((window as any).__s) clearTimeout((window as any).__s); (window as any).__s = window.setTimeout(()=>handleSearch(e.target.value), 400); } }} />
            </div>
            <Button type="submit">Search</Button>
            <Button type="button" variant="outline" onClick={()=>{setQ(''); setRawResults(MOCK_LISTINGS);}}>Clear</Button>
          </form>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-end gap-3">
        <div className="flex items-center gap-2 text-sm font-medium"><Filter className="h-4 w-4"/> Filters</div>
        <Input placeholder="Min $" onChange={(e)=>setFPriceMin(e.target.value? Number(e.target.value): undefined)} className="w-28"/>
        <Input placeholder="Max $" onChange={(e)=>setFPriceMax(e.target.value? Number(e.target.value): undefined)} className="w-28"/>
        <Input placeholder="Beds ≥" onChange={(e)=>setFBeds(e.target.value? Number(e.target.value): undefined)} className="w-24"/>
        <Input placeholder="Baths ≥" onChange={(e)=>setFBaths(e.target.value? Number(e.target.value): undefined)} className="w-24"/>
        <Input placeholder="Sqft ≥" onChange={(e)=>setFSqftMin(e.target.value? Number(e.target.value): undefined)} className="w-28"/>
        <Input placeholder="DOM ≤" onChange={(e)=>setFDomMax(e.target.value? Number(e.target.value): undefined)} className="w-24"/>
        <select onChange={(e)=>setFHoa(e.target.value as any)} className="h-10 px-3 rounded-2xl border border-border bg-white text-sm">
          <option value="any">HOA: Any</option><option value="yes">HOA: Yes</option><option value="no">HOA: No</option>
        </select>
        <Input placeholder="Year ≥" onChange={(e)=>setFYearMin(e.target.value? Number(e.target.value): undefined)} className="w-24"/>

        <div className="ml-auto flex items-center gap-2">
          <select onChange={(e)=>setSortKey(e.target.value as any)} className="h-10 px-3 rounded-2xl border border-border bg-white text-sm">
            <option value="price">Sort: Price</option><option value="psf">Sort: $/sqft</option><option value="dom">Sort: DOM</option><option value="cap">Sort: Cap rate</option><option value="cash">Sort: Cash flow</option>
          </select>
          <select onChange={(e)=>setSortDir(e.target.value as any)} className="h-10 px-3 rounded-2xl border border-border bg-white text-sm">
            <option value="asc">Asc</option><option value="desc">Desc</option>
          </select>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-4">
        {pageItems.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pageItems.map((l) => (<ListingCard key={l.id} l={l} onOpen={(id)=>setOpenId(id)} onFav={(x)=>setFavs((prev)=>prev.includes(x.id)?prev.filter(i=>i!==x.id):[...prev,x.id])} isFav={isFav(l.id)} />))}
          </div>
        ) : (<EmptyState onSample={()=>setRawResults(MOCK_LISTINGS)} />)}

        <div className="flex items-center justify-center gap-2 mt-6">
          <Button variant="outline" disabled={page<=1} onClick={()=>setPage((p)=>Math.max(1,p-1))}>Prev</Button>
          <div className="text-sm">Page {page} / {totalPages}</div>
          <Button variant="outline" disabled={page>=totalPages} onClick={()=>setPage((p)=>Math.min(totalPages,p+1))}>Next</Button>
        </div>
      </main>

      <Details listing={openListing} open={!!openId} onClose={()=>setOpenId(null)} onShare={shareListing} onExportCsv={exportCsv} onFavToggle={(x)=>setFavs((prev)=>prev.includes(x.id)?prev.filter(i=>i!==x.id):[...prev,x.id])} isFav={isFav(openId)} />

      <footer className="max-w-7xl mx-auto px-4 py-10 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2"><Check className="h-3.5 w-3.5" /> AI analysis uses your OpenAI key and may return "unknown" where exact stats are not available. Zillow search runs via RapidAPI proxy. Favorites are saved locally.</div>
      </footer>
    </div>
  );
}

function EmptyState({ onSample }: { onSample: () => void }) {
  return (
    <div className="border rounded-2xl p-8 grid place-items-center text-center">
      <div className="max-w-md space-y-3">
        <div className="h-12 w-12 mx-auto rounded-2xl grid place-items-center bg-muted"><MapPin className="h-6 w-6" /></div>
        <h3 className="text-lg font-semibold">Search for a U.S. city, ZIP, or address</h3>
        <p className="text-sm text-muted-foreground">Open any listing to see investor metrics and click “Detailed analysis” for an AI-generated neighborhood brief.</p>
        <div className="flex items-center justify-center gap-2"><Button onClick={onSample} variant="secondary">Load Sample Listings</Button></div>
      </div>
    </div>
  );
}
