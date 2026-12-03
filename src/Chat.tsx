import {useEffect,useRef,useState} from 'react'
import {Send,Smile,MessageSquare,MoreHorizontal,Pin} from 'lucide-react'
import type {Room} from './api'
import type {Act} from './Admin'
function Avatar({n}:{n:number}){
 const coats=['#eaba51','#e18678','#c3cca5','#a6bfd7','#d6b4cd']
 return <svg className="avatar" viewBox="0 0 42 42" aria-hidden="true"><rect width="42" height="42" rx="6" fill={coats[n%5]}/><path d="m5 24 3-19 12 8 13-8 4 21q-1 13-16 13T5 24" fill="#f1dfbd" stroke="#232222" strokeWidth="2.4"/><path d={n%2?'m8 18 10 4-10 2m16-2 10-4-1 6':'m9 22 5-3 4 4m6 0 4-4 5 3'} fill="none" stroke="#272322" strokeWidth="2.4"/><path d="m18 27 6 0-3 4Z" fill="#242424"/></svg>
}
export function Chat({room,act,connected}:{room:Room|null;act:Act;connected:boolean}){
 const [draft,D]=useState(''),[emoji,E]=useState(false),[menu,M]=useState(0),[fresh,F]=useState(false),[busy,B]=useState(false)
 const [nickname,setNickname]=useState('')
 const log=useRef<HTMLDivElement>(null),stick=useRef(true)
 const msgs=room?.messages??[],last=msgs.at(-1)?.id
 useEffect(()=>{const el=log.current;if(el&&stick.current){el.scrollTop=el.scrollHeight;F(false)}else if(last)F(true)},[last])
 return <section className="panel chat"><div className="chat-title"><MessageSquare/><h1>Chat ao vivo</h1><span className="online">{room?.online??'—'} online</span></div>
 {room?.notice&&<div className="notice"><Pin size={16}/>{room.notice}</div>}<div ref={log} className="log" role="log" aria-label="Mensagens do chat" onScroll={()=>{const e=log.current!;stick.current=e.scrollHeight-e.scrollTop-e.clientHeight<56;if(stick.current)F(false)}}>
 {!msgs.length&&<div className="empty"><MessageSquare size={30}/><h2>O chat está aberto para o debate.</h2><p>Envie a primeira mensagem da sessão.</p></div>}
 {msgs.map(m=><article className="msg" key={m.id}>{m.assistant ? <img className="avatar assistant-avatar" src={import.meta.env.BASE_URL + 'chatgpt.svg'} alt="Chat GTP"/> : <Avatar n={m.serial}/>}<div><b>{m.nick}</b> <small>{m.mine?'Você · ':''}{new Date(m.stamp).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</small><p>{m.body}</p></div>{(!m.mine||room?.admin)&&<div className="actions"><button aria-label={'Opções da mensagem de '+m.nick} onClick={()=>M(menu===m.id?0:m.id)}><MoreHorizontal size={17}/></button>{menu===m.id&&<div className="menu">{(m.mine?[]:['report','block']).concat(room?.admin?['delete','mute']:[]).map(k=><button key={k} onClick={()=>{void act(k,{id:m.id,serial:m.serial,enabled:true});M(0)}}>{{report:'Denunciar',block:'Bloquear',delete:'Excluir',mute:'Silenciar'}[k]}</button>)}</div>}</div>}</article>)}</div>
 {fresh&&<button onClick={()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;F(false)}}>Novas mensagens ↓</button>}
 {!room ? <div className="composer">Conectando ao chat…</div> : !room.hasNickname ? (
  <div className="composer">
   <label htmlFor="chat-nickname">Como você quer aparecer no chat?</label>
   <form onSubmit={async event=>{
    event.preventDefault()
    if(busy || !nickname.trim()) return
    B(true)
    try { await act('nickname',{text:nickname.trim()}) } finally { B(false) }
   }}>
    <input id="chat-nickname" aria-label="Seu apelido" aria-describedby="nickname-hint" autoComplete="nickname" maxLength={24} placeholder="Seu apelido" value={nickname} onChange={event=>setNickname(event.target.value)} required/>
    <button type="submit" disabled={!connected || busy || !nickname.trim()}>Confirmar apelido</button>
   </form>
   <small id="nickname-hint">Escolha um apelido para assinar suas mensagens. Evite dados pessoais.</small>
  </div>
 ) : <div className="composer"><small>{room?.nick??'Conectando…'}{room?.slow?' · Modo lento de '+room.slow+' s':''}</small><form onSubmit={async e=>{e.preventDefault();if(busy||!draft.trim())return;B(true);try{if(await act('send',{text:draft})){D('');stick.current=true}}finally{B(false)}}}><input value={draft} onChange={e=>D(e.target.value)} maxLength={240} aria-label="Mensagem" placeholder={room?.chat===false?'O chat está pausado':'Escreva uma mensagem…'} disabled={!room?.chat||!connected}/><button type="button" aria-label="Escolher emoji" onClick={()=>E(!emoji)}><Smile/></button><button disabled={!connected||!room?.chat||!draft.trim()||busy} aria-label="Enviar mensagem"><Send size={20}/></button></form>{emoji&&<div className="emojis">{['😼','🔥','😂','⚖️','👏','💚'].map(v=><button key={v} onClick={()=>{D((draft+v).slice(0,240));E(false)}}>{v}</button>)}</div>}<small>Converse sem compartilhar links ou dados pessoais.</small></div>}</section>
}

