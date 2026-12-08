import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const r = await fetch('https://ve.dolarapi.com/v1/dolares/oficial', { cache: 'no-store' });
    if (r.ok) {
      const d = await r.json();
      if (d?.promedio) return NextResponse.json({ rate: d.promedio });
    }
  } catch {}
  try {
    const r2 = await fetch('https://open.er-api.com/v6/latest/USD', { cache: 'no-store' });
    const d2 = await r2.json();
    if (d2?.rates?.VES) return NextResponse.json({ rate: d2.rates.VES });
  } catch {}
  return NextResponse.json({ rate: null });
}
