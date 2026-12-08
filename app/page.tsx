'use client';
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Search, ShoppingCart, Trash2, Plus, Minus, CheckCircle2, RefreshCw, Receipt } from 'lucide-react';

const DEFAULT_ORG = '11111111-1111-1111-1111-111111111111'; async function getOrgId(){ const {data}=await supabase.auth.getUser(); return data?.user?.user_metadata?.organization_id || DEFAULT_ORG; }

export default function POSPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [cart, setCart] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [bcvRate, setBcvRate] = useState(52.45);
  const [orgName, setOrgName] = useState('Cargando...');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [customerRif, setCustomerRif] = useState('V-00000000');
  const [customerName, setCustomerName] = useState('Contado');
  const [payCashUsd, setPayCashUsd] = useState('');
  const [payZelleUsd, setPayZelleUsd] = useState('');
  const [payPagoMovilBs, setPayPagoMovilBs] = useState('');
  const [payPuntoBs, setPayPuntoBs] = useState('');
  const [lastInvoice, setLastInvoice] = useState<any>(null);
  async function syncBcv() { await loadInitialData(); try { const r = await fetch("/api/bcv"); const d = await r.json(); if (d?.rate) { const v = Number(Number(d.rate).toFixed(2)); setBcvRate(v); await supabase.from("organizations").update({ bcv_rate: v }).eq("id", (await getOrgId())); } } catch (e) {} } useEffect(() => { syncBcv(); }, []);

  async function loadInitialData() {
    setLoading(true);
    const { data: org } = await supabase.from('organizations').select('*').eq('id', (await getOrgId())).single();
    if (org) {
      setOrgName(org.name);
      setBcvRate(Number(org.bcv_rate));
    }
    const { data: prods } = await supabase.from('products').select('*').eq('organization_id', (await getOrgId())).order('name');
    if (prods) setProducts(prods);
    setLoading(false);
  }

  async function updateBcvRate(newRate: number) {
    setBcvRate(newRate);
    await supabase.from('organizations').update({ bcv_rate: newRate }).eq('id', (await getOrgId()));
  }

  const addToCart = (product: any) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) return prev.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) => prev.map((item) => item.id === id ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item).filter((item) => item.quantity > 0));
  };

  const subtotalUsd = cart.reduce((acc, item) => acc + item.price_usd * item.quantity, 0);
  const ivaUsd = cart.reduce((acc, item) => acc + item.price_usd * item.quantity * (item.tax_rate / 100), 0);
  const baseTotalUsd = subtotalUsd + ivaUsd;
  const cashUsdNum = parseFloat(payCashUsd) || 0;
  const zelleUsdNum = parseFloat(payZelleUsd) || 0;
  const pmBsNum = parseFloat(payPagoMovilBs) || 0;
  const puntoBsNum = parseFloat(payPuntoBs) || 0;
  const foreignPaidUsd = cashUsdNum + zelleUsdNum;
  const taxableIgtfBase = Math.min(foreignPaidUsd, baseTotalUsd);
  const igtfUsd = Number((taxableIgtfBase * 0.03).toFixed(2));
  const grandTotalUsd = Number((baseTotalUsd + igtfUsd).toFixed(2));
  const grandTotalBs = Number((grandTotalUsd * bcvRate).toFixed(2));
  const totalPaidUsd = Number((cashUsdNum + zelleUsdNum + (pmBsNum + puntoBsNum) / bcvRate).toFixed(2));
  const balanceUsd = Number((grandTotalUsd - totalPaidUsd).toFixed(2));

  const handleCheckout = async () => {
    if (cart.length === 0 || balanceUsd > 0.01) return;
    setProcessing(true);
    const invoiceNum = `FAC-${Date.now().toString().slice(-6)}`;
    const paymentDetails = { cash_usd: cashUsdNum, zelle_usd: zelleUsdNum, pago_movil_bs: pmBsNum, punto_bs: puntoBsNum, change_usd: balanceUsd < 0 ? Math.abs(balanceUsd) : 0 };
    const { data: sale, error } = await supabase.from('sales').insert({
      organization_id: (await getOrgId()), invoice_number: invoiceNum, customer_rif: customerRif, customer_name: customerName,
      exchange_rate: bcvRate, subtotal_usd: subtotalUsd, iva_usd: ivaUsd, igtf_usd: igtfUsd,
      total_usd: grandTotalUsd, total_bs: grandTotalBs, payment_details: paymentDetails, fiscal_status: 'pending_seniat'
    }).select().single();
    if (sale && !error) {
      await supabase.from('sale_items').insert(cart.map((item) => ({ sale_id: sale.id, product_id: item.id, product_name: item.name, quantity: item.quantity, unit_price_usd: item.price_usd, tax_rate: item.tax_rate })));
      for (const item of cart) await supabase.from('products').update({ stock: Math.max(0, item.stock - item.quantity) }).eq('id', item.id);
      setLastInvoice({ ...sale, items: cart });
      setCart([]); setPayCashUsd(''); setPayZelleUsd(''); setPayPagoMovilBs(''); setPayPuntoBs('');
      loadInitialData();
    } else {
      alert('Error: ' + error?.message);
    }
    setProcessing(false);
  };

  const filtered = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()) || (p.barcode && p.barcode.includes(search)));
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-500/20 text-emerald-400 p-2 rounded-lg font-bold">POS VZLA</div>
          <div><h1 className="font-bold text-lg">{orgName}</h1><p className="text-xs text-slate-400">Facturacion Digital SENIAT</p></div>
          {lastInvoice && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="text-emerald-400 font-bold text-lg">Venta Registrada!</h3>
            <div className="text-xs text-slate-300 bg-slate-950 p-3 rounded-lg font-mono space-y-1">
              <div>Factura: {lastInvoice.invoice_number}</div>
              <div>Cliente: {lastInvoice.customer_name} ({lastInvoice.customer_rif})</div>
              <div>Tasa BCV: Bs. {lastInvoice.exchange_rate}</div>
              <div>Total: ${Number(lastInvoice.total_usd).toFixed(2)} (Bs. {Number(lastInvoice.total_bs).toFixed(2)})</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => window.print()} className="bg-slate-800 hover:bg-slate-700 py-2 rounded-lg font-bold text-xs">Imprimir Ticket</button>
              <a href={`whhttps://wa.me/?text=${encodeURIComponent(`*FACTURA ${lastInvoice.invoice_number}*\nCliente: ${lastInvoice.customer_name}\nTasa BCV: Bs. ${lastInvoice.exchange_rate}\nTotal: ${Number(lastInvoice.total_usd).toFixed(2)} (Bs. ${Number(lastInvoice.total_bs).toFixed(2)})`)}`.replace('whhttps','https')} target="_blank" className="bg-emerald-600 text-center py-2 rounded-lg font-bold text-xs">Enviar WhatsApp</a>
            </div>
            <button onClick={() => setLastInvoice(null)} className="w-full bg-slate-800 py-2 rounded-lg font-bold text-xs">Nueva Venta</button>
          </div>
        </div>
      )|
    </div>
        <div className="flex items-center gap-3 bg-slate-800 px-4 py-2 rounded-xl border border-slate-700">
          <span className="text-xs font-semibold text-slate-400">Tasa BCV: Bs.</span>
          <input type="number" step="0.01" value={bcvRate} onChange={(e) => updateBcvRate(parseFloat(e.target.value) || 1)} className="w-24 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-right font-mono font-bold text-emerald-400" />
          <button onClick={syncBcv}><RefreshCw className="w-4 h-4" /></button>
        </div>
      <div className="flex gap-2"><a href="/inventario" className="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-xs font-bold">Inventario</a><a href="/ventas" className="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-xs font-bold">Cierre Caja</a><a href="/login" className="bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 px-3 py-1.5 rounded-lg text-xs font-bold">Acceso SaaS</a></div></header>
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4">
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3 top-3 text-slate-400" />
            <input type="text" placeholder="Buscar producto o codigo..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filtered.map(prod => (
              <button key={prod.id} onClick={() => addToCart(prod)} className="bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl p-4 text-left flex flex-col justify-between">
                <div><span className="text-xs font-mono text-slate-500">{prod.barcode}</span><h3 className="font-semibold text-sm mt-1">{prod.name}</h3></div>
                <div className="mt-4 pt-2 border-t border-slate-800 flex justify-between items-end">
                  <div><div className="text-lg font-bold text-emerald-400">${Number(prod.price_usd).toFixed(2)}</div><div className="text-xs text-slate-400">Bs. {(Number(prod.price_usd) * bcvRate).toFixed(2)}</div></div>
                  <span className="text-xs text-slate-500">Stock: {prod.stock}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 font-bold"><span>Factura Actual</span><span className="text-xs text-slate-400">{cart.length} items</span></div>
            <div className="grid grid-cols-3 gap-2 my-3">
              <input type="text" value={customerRif} onChange={e => setCustomerRif(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-xs" />
              <input type="text" value={customerName} onChange={e => setCustomerName(e.target.value)} className="col-span-2 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-xs" />
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto my-2">
              {cart.map(item => (
                <div key={item.id} className="flex items-center justify-between bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                  <div><div className="text-sm font-medium">{item.name}</div><div className="text-xs text-slate-400">${Number(item.price_usd).toFixed(2)}</div></div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQty(item.id, -1)} className="px-2 bg-slate-800 rounded">-</button>
                    <span className="text-sm font-bold">{item.quantity}</span>
                    <button onClick={() => updateQty(item.id, 1)} className="px-2 bg-slate-800 rounded">+</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="border-t border-slate-800 pt-3 space-y-3">
            <div className="text-xs space-y-1">
              <div className="flex justify-between"><span>Subtotal:</span><span>${subtotalUsd.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>IVA (16%):</span><span>${ivaUsd.toFixed(2)}</span></div>
              <div className="flex justify-between text-amber-400"><span>IGTF (3%):</span><span>${igtfUsd.toFixed(2)}</span></div>
              <div className="flex justify-between text-base font-bold text-emerald-400 pt-1 border-t border-slate-800"><span>TOTAL:</span><span>${grandTotalUsd.toFixed(2)} / Bs. {grandTotalBs.toFixed(2)}</span></div>
            </div>
            <div className="grid grid-cols-2 gap-2 bg-slate-950 p-3 rounded-xl">
              <input type="number" placeholder="Efectivo USD" value={payCashUsd} onChange={e => setPayCashUsd(e.target.value)} className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm text-emerald-400" />
              <input type="number" placeholder="Zelle USD" value={payZelleUsd} onChange={e => setPayZelleUsd(e.target.value)} className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm text-emerald-400" />
              <input type="number" placeholder="Pago Movil Bs" value={payPagoMovilBs} onChange={e => setPayPagoMovilBs(e.target.value)} className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm text-sky-400" />
              <input type="number" placeholder="Punto Bs" value={payPuntoBs} onChange={e => setPayPuntoBs(e.target.value)} className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm text-sky-400" />
            </div>
            {cart.length > 0 && <div className="text-xs font-bold text-center">{balanceUsd > 0.01 ? "RESTA: $" + balanceUsd.toFixed(2) : "VUELTO: $" + Math.abs(balanceUsd).toFixed(2)}</div>}
            <button onClick={handleCheckout} disabled={!cart.length || balanceUsd > 0.01 || processing} className="w-full bg-emerald-600 disabled:bg-slate-800 text-white font-bold py-3 rounded-xl">{processing ? "Procesando..." : "Facturar y Registrar Venta"}</button>
          </div>
        </div>
      </main>
    </div>
  );
}
