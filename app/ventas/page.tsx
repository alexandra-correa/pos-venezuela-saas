'use client';
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import Link from 'next/link';

const DEFAULT_ORG = '11111111-1111-1111-1111-111111111111'; async function getOrgId(){ const {data}=await supabase.auth.getUser(); return data?.user?.user_metadata?.organization_id || DEFAULT_ORG; }

export default function VentasPage() {
  const [sales, setSales] = useState<any[]>([]);
  useEffect(() => { load(); }, []);

  async function load() {
    const { data } = await supabase.from('sales').select('*').eq('organization_id', (await getOrgId())).order('created_at', { ascending: false });
    if (data) setSales(data);
  }

  const totalCashUsd = sales.reduce((a, s) => a + Number(s.payment_details?.cash_usd || 0), 0);
  const totalZelle = sales.reduce((a, s) => a + Number(s.payment_details?.zelle_usd || 0), 0);
  const totalPagoMovil = sales.reduce((a, s) => a + Number(s.payment_details?.pago_movil_bs || 0), 0);
  const totalPunto = sales.reduce((a, s) => a + Number(s.payment_details?.punto_bs || 0), 0);
  const totalIgtf = sales.reduce((a, s) => a + Number(s.igtf_usd || 0), 0);
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-5-xl mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <h1 className="text-2xl font-bold text-emerald-400">Cierre de Caja y Facturas</h1>
          <div className="flex gap-2">
            <Link href="/" className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg text-sm font-bold">Caja POS</Link>
            <Link href="/inventario" className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg text-sm font-bold">Inventario</Link>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl"><div className="text-xs text-slate-400">Efectivo USD</div><div className="text-xl font-bold text-emerald-400">${totalCashUsd.toFixed(2)}</div></div>
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl"><div className="text-xs text-slate-400">Zelle USD</div><div className="text-xl font-bold text-emerald-400">${totalZelle.toFixed(2)}</div></div>
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl"><div className="text-xs text-slate-400">Pago Movil</div><div className="text-xl font-bold text-sky-400">Bs. {totalPagoMovil.toFixed(2)}</div></div>
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl"><div className="text-xs text-slate-400">Punto Venta</div><div className="text-xl font-bold text-sky-400">Bs. {totalPunto.toFixed(2)}</div></div>
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl"><div className="text-xs text-slate-400">IGTF Retenido</div><div className="text-xl font-bold text-amber-400">${totalIgtf.toFixed(2)}</div></div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <head className="bg-slate-800 text-slate-300 text-rs uppercase"><tr><th className="p-3">Factura</th><th className="p-3">Cliente</th><th className="p-3">Tasa BCV</th><th className="p-3">Total USD</th><th className="p-3">Total Bs</th></tr></head>
            <tbody className="divide-y divide-slate-800">
              {sales.map(s => (
                <tr key={s.id}><td className="p-3 font-mono text-emerald-400">{s.invoice_number}</td><td className="p-3">{s.customer_name} ({ s.customer_rif })</td><td className="p-3">Bs. {s.exchange_rate}</td><td className="p-3 font-bold">${Number(s.total_usd).toFixed(2)}</td><td className="p-3 text-slate-400">Bs. {Number(s.total_bs).toFixed(2)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-5-xl mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <h1 className="text-2xl font-bold text-emerald-400">Cierre de Caja y Facturas</h1>
          <div className="flex gap-2">
            <Link href="/" className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg text-sm font-bold">Caja POS</Link>
            <Link href="/inventario" className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg text-sm font-bold">Inventario</Link>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl"><div className="text-xs text-slate-400">Efectivo USD</div><div className="text-xl font-bold text-emerald-400">${totalCashUsd.toFixed(2)}</div></div>
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl"><div className="text-xs text-slate-400">Zelle USD</div><div className="text-xl font-bold text-emerald-400">${totalZelle.toFixed(2)}</div></div>
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl"><div className="text-xs text-slate-400">Pago Movil</div><div className="text-xl font-bold text-sky-400">Bs. {totalPagoMovil.toFixed(2)}</div></div>
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl"><div className="text-xs text-slate-400">Punto Venta</div><div className="text-xl font-bold text-sky-400">Bs. {totalPunto.toFixed(2)}</div></div>
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl"><div className="text-xs text-slate-400">IGTF Retenido</div><div className="text-xl font-bold text-amber-400">${totalIgtf.toFixed(2)}</div></div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <head className="bg-slate-800 text-slate-300 text-rs uppercase"><tr><th className="p-3">Factura</th><th className="p-3">Cliente</th><th className="p-3">Tasa BCV</th><th className="p-3">Total USD</th><th className="p-3">Total Bs</th></tr></head>
            <tbody className="divide-y divide-slate-800">
              {sales.map(s => (
                <tr key={s.id}><td className="p-3 font-mono text-emerald-400">{s.invoice_number}</td><td className="p-3">{s.customer_name} ({ s.customer_rif })</td><td className="p-3">Bs. {s.exchange_rate}</td><td className="p-3 font-bold">${Number(s.total_usd).toFixed(2)}</td><td className="p-3 text-slate-400">Bs. {Number(s.total_bs).toFixed(2)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
