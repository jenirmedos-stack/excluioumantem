import {createClient} from '@supabase/supabase-js'
const env=import.meta.env
export const db=env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY ? createClient(env.VITE_SUPABASE_URL,env.VITE_SUPABASE_PUBLISHABLE_KEY) : null
export const local=env.DEV && !db
export const captchaKey=env.VITE_TURNSTILE_SITE_KEY as string|undefined
export interface Msg {assistant?:boolean;id:number;body:string;nick:string;serial:number;stamp:string;mine:boolean}
export interface Room {question:string;revision:number;opened:boolean;chat:boolean;slow:number;notice:string;hasNickname:boolean;nick:string;serial:number;admin:boolean;exclui:number;deixa:number;choice:'exclui'|'deixa'|null;online:number;messages:Msg[];reports:(Msg&{reports:number})[];muted:{serial:number;nick:string}[]}
export async function identify(token?:string) {
 if(!db){if(!local)throw Error('Aguardando configuração do Supabase.');return}
 const {data,error}=await db.auth.getSession()
 if(error)throw error
 if(!data.session){if(captchaKey&&!token)throw Error('Confirme o desafio para entrar.')
 const res=await db.auth.signInAnonymously({options:{captchaToken:token}});if(res.error)throw res.error}
}
export async function call(action='read',payload:Record<string,unknown>={}):Promise<Room>{
 if(db){const {data,error}=await db.rpc('tribunal',{action,payload});if(error)throw Error(error.message);return data}
 if(!local)throw Error('Aguardando configuração do Supabase.')
 const res=await fetch(env.BASE_URL+'api/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,payload})})
 const data=await res.json();if(!res.ok)throw Error(data.error);return data
}
export function subscribe(read:()=>void){
 if(db){const ch=db.channel('tribunal').on('postgres_changes',{event:'UPDATE',schema:'public',table:'room_events'},read).subscribe(status=>{if(status==='SUBSCRIBED')read()});return ()=>{void db.removeChannel(ch)}}
 if(local){const events=new EventSource(env.BASE_URL+'api/events');events.onmessage=read;events.onopen=read;return ()=>events.close()}
 return ()=>{}
}

