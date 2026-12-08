'use client';
import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [rif, setRif] = useState('');
  const [msg, setMsg] = useState('');
  const router = useRouter();

  async function handleSubmit(e: any) {
    e.preventDefault();
    setMsg('Procesando...');
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg(error.message);
      else router.push('/');
    } else {
      const { data: org, error: orgErr } = await supabase.from('organizations').insert({ name: businessName, rif, bcv_rate: 52.45 }).select().single();
      if (orgErr) return setMsg(orgErr.message);
      const { error } = await supabase.auth.signUp({ email, password, options: { data: { organization_id: org.id } } });
      if (error) setMsg(error.message);
      else { setMsg('Cuenta creada! Iniciando sesion...'); router.push('/'); }
    }
  }
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4">
        <h1 className="text-2xl font-bold text-emerald-400">POS Venezuela SaaS</h1>
        <div className="flex gap-2">
          <button type="button" onClick={() => setMode('login')} className="{mode === 'login' ? 'bg-emerald-600' : 'bg-slate-800'} flex-1 py-2 rounded-lg text-sm font-bold">Iniciar Sesion</button>
          <button type="button" onClick={() => setMode('signup')} className="{mode === 'signup' ? 'bg-emerald-600' : 'bg-slate-800'} flex-1 py-2 rounded-lg text-sm font-bold">Registrar Negocio</button>
        </div>
        {mode === 'signup' && (
          <>
            <input type="text" placeholder="Nombre del Comercio" value={businessName} onChange={e => setBusinessName(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />
            <input type="text" placeholder="RIF (Ej: J-12345678-9)" value={rif} onChange={e => setRif(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />
          </>
        )}
        <input type="email" placeholder="Correo electronico" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />
        <input type="password" placeholder="Contrasena" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />
        {msg && <p className="text-xs text-amber-400">{msg}</p>}
        <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 py-2.5 rounded-lg font-bold text-sm">Entrar al Sistema</button>
      </form>
    </div>
  );
}
