import { useEffect, useState, type FormEvent } from 'react';
import { createClient } from '@supabase/supabase-js';
import { LogOut, Moon, Sun } from 'lucide-react';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './connection';
import './components/portal.css';
import { Operations } from './components/Operations';

const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { storage: window.sessionStorage, storageKey: 'panah-owner', detectSessionInUrl: false }
});

export default function Owner() {
  const [light,setLight] = useState(localStorage.getItem('panah_theme') !== 'dark');
  const [granted,setGranted] = useState(false);
  const [busy,setBusy] = useState(true);
  const [error,setError] = useState('');
  useEffect(()=>{
    document.documentElement.classList.toggle('light-theme', light);
    localStorage.setItem('panah_theme',light?'light':'dark');
  },[light]);
  useEffect(()=>{
    let mounted=true;
    const {data:{subscription}}=client.auth.onAuthStateChange((_,session)=>{
      if(!mounted)return;
      if(!session){setGranted(false);setBusy(false);return}
      const current=session.user.id;
      setTimeout(async()=>{
        if(!mounted)return;
        const {data,error}=await client.rpc('panah_owner');
        const {data:now}=await client.auth.getSession();
        if(!mounted||now.session?.user.id!==current)return;
        if(error||data!==true){
          setGranted(false);
          setError('ورود انجام نشد. اطلاعات حساب و دسترسی را بررسی کنید.');
          await client.auth.signOut({scope:'local'});
        }else{
          setGranted(true);
          setError('');
        }
        setBusy(false);
      },0);
    });
    return ()=>{mounted=false;subscription.unsubscribe()};
  },[]);
  async function login(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const form=new FormData(e.currentTarget);
    setBusy(true);setError('');
    try{
      const {error}=await client.auth.signInWithPassword({
        email:String(form.get('email')).trim(),password:String(form.get('password'))
      });
      if(error)throw error;
    }catch{
      setError('ورود انجام نشد. اطلاعات حساب و اتصال را بررسی کنید.');
      setBusy(false);
    }
  }
  return <div dir="rtl" style={{background:'var(--bg-main)',minHeight:'100vh',paddingBottom:40}}>
    <div className="portal">
      <header className="bar">
        <div className="brand flex items-center"><img alt="پناه" src={'/assets/images/panah_logo_'+(light?'light':'dark')+'.webp'}/>{granted?'مدیریت پناه':'پناه'}</div>
        <button className="switch" aria-label="تغییر رنگ" onClick={()=>setLight(!light)}>{light?<Moon size={18}/>:<Sun size={18}/>}</button>
        {granted&&<button onClick={async()=>{setGranted(false);await client.auth.signOut({scope:'local'})}}><LogOut size={17}/>خروج</button>}
      </header>
      <main style={{marginTop:32}}>
        {granted?<Operations client={client}/>:<form onSubmit={login} className="sheet grid gap-5" style={{maxWidth:410,margin:'10vh auto'}}>
          <h1>ورود به پناه</h1>
          <label>ایمیل<input dir="ltr" autoComplete="username" name="email" type="email" required className="block w-full border rounded-xl mt-2 p-3"/></label>
          <label>رمز عبور<input dir="ltr" autoComplete="current-password" name="password" type="password" required className="block w-full border rounded-xl mt-2 p-3"/></label>
          {error&&<p role="alert">{error}</p>}
          <button disabled={busy} className="rounded-xl py-3 bg-[#365245] text-white">{busy?'در حال بررسی…':'ورود'}</button>
        </form>}
      </main>
    </div>
  </div>
}
