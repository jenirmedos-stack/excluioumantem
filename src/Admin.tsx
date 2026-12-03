import {useState} from 'react'
import {db,captchaKey,type Room} from './api'
import {Captcha} from './Captcha'
export type Act=(action:string,payload?:Record<string,unknown>)=>Promise<boolean>
export function Admin({room,act,refresh}:{room:Room|null;act:Act;refresh:()=>void}){
 const [email,E]=useState(''),[password,P]=useState(''),[token,T]=useState(''),[attempt,A]=useState(0),[error,err]=useState(''),[question,Q]=useState(''),[notice,N]=useState('')
 if(!room?.admin)return <section className="panel admin"><h1>Moderação</h1><form onSubmit={async e=>{e.preventDefault();if(!db){err('Configure o Supabase para acessar a moderação.');return}
 const r=await db.auth.signInWithPassword({email,password,options:{captchaToken:token}});T('');A(v=>v+1);if(r.error){err('Falha no login. Confira suas credenciais e o desafio.');return}P('');err('Login realizado. Acesso sujeito à permissão de moderação.');refresh()}}>
 <label>E-mail da moderação<input type="email" autoComplete="username" required value={email} onChange={e=>E(e.target.value)}/></label><label>Senha<input type="password" autoComplete="current-password" required value={password} onChange={e=>P(e.target.value)}/></label>{captchaKey&&<Captcha key={attempt} done={T}/>}<button disabled={!!captchaKey&&!token}>Entrar</button><p role="status">{error}</p></form></section>
 return <section className="panel admin"><h1>Moderação</h1><p>{room.exclui+room.deixa} votos · {room.online} online · {room.reports.length} mensagens denunciadas</p>
 <h2>Votação</h2><form onSubmit={e=>{e.preventDefault();if(confirm('Abrir uma nova pergunta e zerar os votos?'))void act('question',{text:question})}}><label>Nova pergunta<input required minLength={3} maxLength={140} value={question} onChange={e=>Q(e.target.value)}/></label><button>Salvar pergunta e zerar votos</button></form>
 <button onClick={()=>act('open',{enabled:!room.opened})}>{room.opened?'Encerrar':'Reabrir'} votação</button> <button onClick={()=>confirm('Zerar todos os votos desta rodada?')&&act('reset')}>Zerar votos</button>
 <h2>Chat ao vivo</h2><button onClick={()=>act('chat',{enabled:!room.chat})}>{room.chat?'Pausar':'Reabrir'} chat</button><label>Modo lento<select value={room.slow} onChange={e=>act('slow',{seconds:Number(e.target.value)})}>{[0,10,30,60].map(n=><option key={n} value={n}>{n?n+' segundos':'Desativado'}</option>)}</select></label>
 <form onSubmit={e=>{e.preventDefault();void act('notice',{text:notice})}}><label>Comunicado fixado<input maxLength={240} placeholder={room.notice||'Escreva o comunicado'} value={notice} onChange={e=>N(e.target.value)}/></label><button>Salvar comunicado</button> <button type="button" onClick={()=>act('notice',{text:''})}>Remover comunicado</button></form>
 <h2>Denúncias</h2>{!room.reports.length&&<p>Nenhuma denúncia pendente.</p>}{room.reports.map(m=><p key={m.id}>{m.nick} · {m.body} ({m.reports}) <button onClick={()=>act('delete',{id:m.id})}>Excluir</button> <button onClick={()=>act('mute',{serial:m.serial,enabled:true})}>Silenciar</button></p>)}
 <h2>Silenciados</h2>{!room.muted.length&&<p>Nenhum participante silenciado.</p>}{room.muted.map(p=><p key={p.serial}>{p.nick} <button onClick={()=>act('mute',{serial:p.serial,enabled:false})}>Permitir envio</button></p>)}
 <button onClick={async()=>{await db?.auth.signOut();location.reload()}}>Sair da moderação</button></section>
}

