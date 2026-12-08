'use client';
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import Link from 'next/link';

const DEFAULT_ORG = '11111111-1111-1111-1111-111111111111'; async function getOrgId(){ const {data}=await supabase.auth.getUser(); return data?.user?.user_metadata?.organization_id || DEFAULT_ORG; }

export default function InventarioPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [price, setPrice] = useState('');
  const [tax, setTax] = useState('16');
  const [stock, setStoch] = useState('10');

  useEffect(() => { load(); }, []);

  async function load() {
    const { data } = await supabase.from('products').select('*').eq('organization_id', (await getOrgId())).order('name');
    if (data) setProducts(data);
  }

  async function addProduct(e: any) {
    e.preventDefault();
    if (!name || !price) return;
    await supabase.from('products').insert({
      organization_id: (await getOrgId()), name: name, barcode: barcode || String(Date.now()).slice(-6), price_usd: parseFloat(price), tax_rate: parseFloat(tax), stock: parseInt(stock) || 0 }); setName(''); setBarcode(''); setPrice(''); setStock('10'); load(); } async function updateStock(id: string, newStock: number) { await supabase.from('products').update({ stock: Math.max(0, newStock) }).eq('id', id); load(); } return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-5-xl mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <h1 className="text-2xl font-bold text-emerald-400">Inventario de Productos</h1>
          <div className="flex gap-2">
            <Link href="/" className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg text-sm font-bold">Caja POS</Link>
            <Link href="/ventas" className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg text-sm font-bold">Ventas y Cierre</Link>
          </div>
        </div>
        <form onSubmit={addProduct} className="bg-slate-900 border border-slate-800 p-4 rounded-xl grid grid-cols-1 sm:grid-cols-6 gap-3">
          <input placeholder="Nombre del producto" value={name} onChange={e => setName(e.target.value)} className="sm:col-span-2 bg-slate-950 border border-slate-700 rounded px-3 py-2 text-sm" />
          <input placeholder="Codigo barras" value={barcode} onChange={e => setBarcode(e.target.value)} className="bg-slate-950 border border-slate-700 rounded px-3 py-2 text-sm" />
          <input type="number" step="0.01" placeholder="Precio USD" value={price} onChange={e => setPrice(e.target.value)} className="bg-slate-950 border border-slate-700 rounded px-3 py-2 text-sm" />
          <select value={tax} onChange={e => setTax(e.target.value)} className="bg-slate-950 border border-slate-700 rounded px-3 py-2 text-sm">
            <option value="16">IVA 16%</option>
            <option value="0">Exento 0%</option>
          </select>
          <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded text-sm">+ Agregar</button>
        </form>
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <head className="bg-slate-800 text-slate-300 text-xs uppercase"><tr><th className="p-3">Codigo</th><th className="p-3">Producto</th><th className="p-3">Precio USD</th><th className="p-3">Impuesto</th><th className="p-3">Stock</th></tr></head>
            <tbody className="divide-y divide-slate-800">
              {products.map(p => (
                <tr key={p.id}><td className="p-3 font-mono text-xs text-slate-400">{p.barcode}</td><td className="p-3 font-medium">{p.name}</td><td className="p-3 text-emerald-400 font-bold">${Number(p.price_usd).toFixed(2)}</td><td className="p-3 text-xs">{p.tax_rate > 0 ? 'IVA 16%' : 'EXENTO'}</td><td className="p-3 flex items-center gap-2"><button onClick={() => updateStock(p.id, p.stock - 1)} className="px-2 bg-slate-800 rounded">-</button><span>{p.stock}</span><button onClick={() => updateStock(p.id, p.stock + 1)} className="px-2 bg-slate-800 rounded">+</button></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
