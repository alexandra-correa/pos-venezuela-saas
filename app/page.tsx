'use client';
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Search, RefreshCw } from 'lucide-react';
const DEF_ORG = '11111111-1111-1111-1111-111111111111';
async function getOrgId() {
  const { data } = await supabase.auth.getUser();
  return data?.user?.user_metadata?.organization_id || DEF_ORG;
}

export default function POSPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [cart, setCart] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [bcvRate, setBcvRate] = useState(52.45);
  const [orgName, setOrgName] = useState('Cargando...');
  const [processing, setProcessing] = useState(false);
  const [customerRif, setCustomerRif] = useState('V-00000000');
  const [customerName, setCustomerName] = useState('Contado');
  const [payCashUsd, setPayCashUsd] = useState('');
  const [payZelleUsd, setPayZelleUsd] = useState('');
  const [payPagoMovilBs, setPayPagoMovilBs] = useState('');
  const [payPuntoBs, setPayPuntoBs] = useState('');
  const [lastInvoice, setLastInvoice] = useState<any>(null);
  async function loadInitialData() {
    const orgId = await getOrgId();
    const { data: org } = await supabase.from('organizations').select('*').eq('id', orgId).single();
    if (org) { setOrgName(org.name); setBcvRate(Number(org.bcv_rate)); }
    const { data: prods } = await supabase.from('products').select('*').eq('organization_id', orgId).order('name');
    if (prods) setProducts(prods);
  }

  async function updateBcvRate(newRate: number) {
    setBcvRate(newRate);
    const orgId = await getOrgId();
    await supabase.from('organizations').update({ bcv_rate: newRate }).eq('id', orgId);
  }

  async function syncBcv() {
    await loadInitialData();
    try {
      const r = await fetch('/api/bcv');
      const d = await r.json();
      if (d?.rate) await updateBcvRate(Number(Number(d.rate).toFixed(2)));
    } catch (e){}
  }

  useEffect(() => { syncBcv(); }, []);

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
  const igtfUSd = Number((Math.min(cashUsdNum + zelleUsdNum, baseTotalUsd) * 0.03).toFixed(2));
  const grandTotalUsd = Number((baseTotalUsd + igtfUSd).toFixed(2));
  const grandTotalBs = Number((grandTotalUsd * bcvRate).toFixed(2));
  const totalPaidUsd = Number((cashUsdNum + zelleUsdNum + (pmBsNum + puntoBsNum) / bcvRate).toFixed(2));
  const balanceUsd = Number((grandTotalUsd - totalPaidUsd).toFixed(2));
