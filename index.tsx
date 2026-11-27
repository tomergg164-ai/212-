import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { getServerState } from "@/lib/tomer.functions";
import { marketCap, sharePrice, MILESTONES, fmtUSD, fmtWords, SHARES } from "@/lib/tomer";
import { CandleChart, Spark, buildCandles, rnd } from "@/components/Charts";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "תומר אליהו למעלה — TOMR Infinite Bull Market" },
      { name: "description", content: "מניית תומר אליהו (TOMR) עולה תמיד, 24/7. מסחר בדיוני בלבד." },
      { property: "og:title", content: "תומר אליהו למעלה — TOMR" },
      { property: "og:description", content: "מניית תומר אליהו — סימולטור בדיוני שהמניה בו עולה תמיד." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: () => getServerState(),
  component: Index,
});

const FRAMES = [
  { k: "1m", step: 1 }, { k: "5m", step: 5 }, { k: "1H", step: 60 },
  { k: "4H", step: 240 }, { k: "1D", step: 1440 },
] as const;

const WATCH = [
  { s: "TOMR", n: "תומר אליהו למעלה" }, { s: "AAPX", n: "Apex Fruit Co." }, { s: "NVDX", n: "Nova Vidia" },
  { s: "MSFX", n: "MicroSoft X" }, { s: "TSLX", n: "Teslux Motors" }, { s: "AMZX", n: "Amazonix" },
];

const pct = (a: number, b: number) => ((a - b) / b) * 100;

function Index() {
  const server = Route.useLoaderData();
  const offset = useRef(0);
  const [now, setNow] = useState(server.now);
  const [frame, setFrame] = useState<(typeof FRAMES)[number]>(FRAMES[0]);
  const [burst, setBurst] = useState<string | null>(null);
  const [opened] = useState(server.now);
  const lastMs = useRef(MILESTONES.filter((m) => server.cap >= m.v).length);

  useEffect(() => {
    offset.current = server.now - Date.now();
    const id = setInterval(() => {
      const t = Date.now() + offset.current;
      setNow(t);
      const reached = MILESTONES.filter((m) => marketCap(t) >= m.v).length;
      if (reached > lastMs.current) {
        lastMs.current = reached;
        setBurst(MILESTONES[reached - 1]!.label);
        setTimeout(() => setBurst(null), 3600);
      }
    }, 100);
    return () => clearInterval(id);
  }, [server.now]);

  const sec = Math.floor(now / 1000);
  const anchorSec = Math.floor(opened / 1000);
  const cap = marketCap(now);
  const price = sharePrice(now);
  // The window is anchored to the moment the page was opened, so nothing slides left.
  const candles = useMemo(() => buildCandles(opened, frame.step, 70, sec * 1000), [sec, frame, opened]);
  const dayAgo = sharePrice(now - 86400000);
  const hourAgo = sharePrice(now - 3600000);
  const chg = price - dayAgo;
  const next = MILESTONES.find((m) => m.v > cap);
  // Series are anchored to page-open time too: only the right edge moves.
  const series = (mult: number, n = 40) => Array.from({ length: n }, (_, i) => {
    const base = i === n - 1 ? sharePrice(now) : sharePrice(opened - (n - 1 - i) * mult * 1000);
    return base * (1 + (rnd(anchorSec - n + i) - 0.5) * 0.0004);
  });

  const book = Array.from({ length: 8 }, (_, i) => ({
    ask: price * (1 + (i + 1) * 0.00012), bid: price * (1 - (i + 1) * 0.00012),
    as: Math.round(500 + rnd(sec + i) * 9000), bs: Math.round(800 + rnd(sec + i + 50) * 12000),
  }));
  const trades = Array.from({ length: 10 }, (_, i) => {
    const s = sec - i;
    return { t: new Date(s * 1000).toLocaleTimeString("en-GB"), p: sharePrice(s * 1000), q: Math.round(10 + rnd(s + 7) * 4000), buy: rnd(s + 9) > 0.25 };
  });

  const news = [
    "TOMER STOCK JUST HIT A NEW ALL-TIME HIGH!",
    `TOMR MARKET CAP: ${fmtWords(cap)}`,
    "ANALYSTS UPGRADE TOMR TO \"STRONG BUY FOREVER\"",
    "SHORT SELLERS REPORT RECORD LOSSES",
    next ? `NEXT TARGET: ${fmtWords(next.v)} — ${next.label}` : "BEYOND INFINITY",
  ].join("   ★   ");

  return (
    <main dir="ltr" className="min-h-screen bg-background text-foreground text-sm">
      <div className="border-b border-border bg-card py-1.5 overflow-hidden whitespace-nowrap">
        <div className="inline-block animate-ticker font-bold text-primary">
          <span className="mx-4 rounded bg-destructive px-2 text-destructive-foreground">● LIVE</span>
          <span dir="rtl" lang="he" className="mx-4 font-hebrew font-black text-accent">תומר אליהו למעלה ▲</span>{news}   ★   {news}
        </div>
      </div>

      <header className="flex items-center justify-between border-b border-border px-4 py-2">
        <span className="flex items-baseline gap-3">
          <span className="font-display font-black text-primary">TOMR<span className="text-foreground">TERMINAL</span></span>
          <span dir="rtl" lang="he" className="font-hebrew font-bold text-primary">תומר אליהו למעלה</span>
        </span>
        <nav dir="rtl" lang="he" className="hidden md:flex gap-5 font-hebrew text-muted-foreground"><span className="text-foreground">שוק</span><span>תיק</span><span>חדשות</span><span>סורק</span></nav>
        <span className="text-xs text-muted-foreground">● Market open · {new Date(now).toLocaleTimeString("en-GB")}</span>
      </header>

      <div className="grid gap-3 p-3 lg:grid-cols-[220px_1fr_260px]">
        {/* Watchlist */}
        <aside className="rounded-lg border border-border bg-card">
          <p className="border-b border-border px-3 py-2 text-xs text-muted-foreground"><span dir="rtl" lang="he">רשימת מעקב</span> · WATCHLIST</p>
          {WATCH.map((w, idx) => {
            const v = idx === 0 ? series(30, 30) : Array.from({ length: 30 }, (_, i) => {
              const base = 100 + Math.sin((anchorSec / 4 + i) / (3 + idx)) * 4 + rnd(idx * 99 + i + Math.floor(anchorSec / 3)) * 3;
              return i === 29 ? base * (1 + (rnd(sec + idx) - 0.5) * 0.01) : base;
            });
            const c = pct(v.at(-1)!, v[0]!);
            return (
              <div key={w.s} className={`flex items-center gap-2 border-b border-border px-3 py-2 ${idx === 0 ? "bg-secondary" : ""}`}>
                <div className="w-16"><p className="font-bold">{w.s}</p><p className="truncate text-[10px] text-muted-foreground">{w.n}</p></div>
                <div className="flex-1"><Spark values={v} h={26} fill={false} /></div>
                <span className={`w-14 text-right text-xs ${c >= 0 ? "text-up" : "text-down"}`}>{c >= 0 ? "+" : ""}{c.toFixed(2)}%</span>
              </div>
            );
          })}
        </aside>

        {/* Main */}
        <section className="min-w-0 space-y-3">
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground">TOMR · NASDAQ-ISH · USD</p>
                <h1 dir="rtl" lang="he" className="font-hebrew-display text-3xl md:text-5xl font-black text-primary text-glow">תומר אליהו למעלה</h1>
                <p className="text-xs text-muted-foreground">Tomer Eliyahu Inc. · TOMR</p>
                <p className="mt-1 font-display text-3xl text-primary tabular-nums">{fmtUSD(price)}
                  <span className="ml-3 text-base text-up">▲ +{fmtUSD(chg)} (+{pct(price, dayAgo).toFixed(2)}%)</span></p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground"><span dir="rtl" lang="he">שווי כולל</span> · TOTAL MARKET CAP</p>
                <p className="font-display text-xl md:text-3xl font-black text-primary text-glow tabular-nums">{fmtUSD(cap)}</p>
                <p className="text-accent font-bold">{fmtWords(cap)}</p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-2">
            <div className="flex items-center gap-1 px-2 pb-2">
              {FRAMES.map((f) => (
                <button key={f.k} onClick={() => setFrame(f)}
                  className={`rounded px-2.5 py-1 text-xs ${frame.k === f.k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}`}>{f.k}</button>
              ))}
              <span dir="rtl" lang="he" className="ml-auto font-hebrew text-xs text-muted-foreground">נרות · <span className="text-accent">ממוצע נע</span> · מחזור</span>
            </div>
            <CandleChart candles={candles} />
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <MiniChart title="שווי שוק · 1H" values={series(90)} value={fmtWords(cap)} />
            <MiniChart title="לחץ קנייה" values={Array.from({ length: 40 }, (_, i) => (i === 39 ? 60 + rnd(sec) * 35 : 60 + rnd(anchorSec - 40 + i) * 35))} value={`${(70 + rnd(sec) * 25).toFixed(1)}%`} />
            <MiniChart title="מדד RSI (14)" values={Array.from({ length: 40 }, (_, i) => (i === 39 ? 78 + rnd(sec) * 10 : 72 + Math.sin((anchorSec - 40 + i) / 5) * 10 + rnd(anchorSec + i) * 6))} value={(78 + rnd(sec) * 10).toFixed(1)} />
          </div>

          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-4">
            {[
              ["Open", fmtUSD(dayAgo)], ["Prev close", fmtUSD(dayAgo * 0.99)], ["Day high", fmtUSD(price)], ["Day low", fmtUSD(dayAgo)],
              ["1H change", `+${pct(price, hourAgo).toFixed(2)}%`], ["Volume", `${(40 + rnd(Math.floor(sec / 60)) * 20).toFixed(1)}M`],
              ["Shares out.", `${SHARES / 1e6}M`], ["P/E", "∞"], ["Gained since you opened", `+${fmtWords(cap - marketCap(opened))}`],
              ["Next target", next ? fmtWords(next.v) : "∞"], ["Dividend", "Infinite"], ["Beta", "0.00"],
            ].map(([k, v]) => (
              <div key={k} className="bg-card p-3"><p className="text-[11px] text-muted-foreground">{k}</p><p className="font-bold tabular-nums">{v}</p></div>
            ))}
          </div>
        </section>

        {/* Order book + trades */}
        <aside className="space-y-3">
          <div className="rounded-lg border border-border bg-card text-xs tabular-nums">
            <p className="border-b border-border px-3 py-2 text-muted-foreground"><span dir="rtl" lang="he">ספר פקודות</span> · ORDER BOOK</p>
            {[...book].reverse().map((b, i) => (
              <Row key={"a" + i} l={fmtUSD(b.ask)} r={b.as.toLocaleString()} cls="text-down" w={b.as / 9500} />
            ))}
            <p className="border-y border-border px-3 py-1.5 text-center font-bold text-primary">{fmtUSD(price)} ▲</p>
            {book.map((b, i) => (
              <Row key={"b" + i} l={fmtUSD(b.bid)} r={b.bs.toLocaleString()} cls="text-up" w={b.bs / 12800} />
            ))}
          </div>
          <div className="rounded-lg border border-border bg-card text-xs tabular-nums">
            <p className="border-b border-border px-3 py-2 text-muted-foreground"><span dir="rtl" lang="he">עסקאות אחרונות</span> · RECENT TRADES</p>
            {trades.map((t) => (
              <div key={t.t} className="flex justify-between px-3 py-1">
                <span className="text-muted-foreground">{t.t}</span>
                <span className={t.buy ? "text-up" : "text-down"}>{fmtUSD(t.p)}</span>
                <span>{t.q}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>

      <section className="px-3 pb-6">
        <h2 className="font-display mb-2 text-base"><span dir="rtl" lang="he" className="font-hebrew">הישגים</span> · ACHIEVEMENTS</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {MILESTONES.slice(1).map((m) => {
            const ok = cap >= m.v;
            return (
              <div key={m.label} className={`rounded-lg border p-3 text-center ${ok ? "border-primary bg-secondary shadow-glow" : "border-border opacity-50"}`}>
                <p className="text-xl">{ok ? "🏆" : "🔒"}</p>
                <p className="font-display text-xs font-bold">{m.label}</p>
                <p className="text-xs text-muted-foreground">{fmtWords(m.v)}</p>
              </div>
            );
          })}
        </div>
        <p dir="rtl" lang="he" className="mt-6 font-hebrew text-center text-xs text-muted-foreground">⚠️ סימולטור בדיוני בלבד. אין מדובר במניה אמיתית או בייעוץ השקעות.</p>
      </section>

      {burst && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/70">
          <div className="animate-burst text-center">
            <p className="text-6xl">🚀💰🚀</p>
            <p className="font-display text-4xl md:text-7xl font-black text-primary text-glow">{burst}</p>
            <p dir="rtl" lang="he" className="font-hebrew-display mt-2 text-2xl font-bold text-accent">תומר אליהו למעלה! שיא חדש!</p>
            <p className="mt-1 font-bold text-accent">TOMER STOCK JUST HIT A NEW ALL-TIME HIGH!</p>
          </div>
        </div>
      )}
    </main>
  );
}

function Row({ l, r, cls, w }: { l: string; r: string; cls: string; w: number }) {
  return (
    <div className="relative flex justify-between px-3 py-0.5">
      <div className={`absolute inset-y-0 right-0 ${cls === "text-up" ? "bg-up" : "bg-down"} opacity-10`} style={{ width: `${Math.min(100, w * 100)}%` }} />
      <span className={cls}>{l}</span><span>{r}</span>
    </div>
  );
}

function MiniChart({ title, values, value }: { title: string; values: number[]; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="flex justify-between text-xs"><span className="text-muted-foreground">{title}</span><span className="font-bold text-primary">{value}</span></div>
      <Spark values={values} h={56} />
    </div>
  );
}
