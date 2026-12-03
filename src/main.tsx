import React,{useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Gavel,MessageSquare,Radio,Users,X,Check,ChartNoAxesColumnIncreasing,Share2,Shield,Vote,Scale,RefreshCw} from 'lucide-react'
import {call,identify,subscribe,captchaKey,type Room} from './api'
import {Admin} from './Admin'
import {Chat} from './Chat'
import {Captcha} from './Captcha'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-700.css'
import './style.css'
const base=import.meta.env.BASE_URL
function App(){
 const [room,R]=useState<Room|null>(null),[connected,C]=useState(false),[toast,T]=useState(''),[tab,S]=useState(location.hash.slice(1)||'votacao'),[needsCaptcha,K]=useState(false),[challenge,H]=useState(0),[failure,J]=useState(''),[busy,B]=useState(false),[effect,F]=useState(''),[newMsg,N]=useState(false),[shareLink,L]=useState('')
 const latest=useRef<Room|null>(null),activeTab=useRef(tab),queue=useRef(Promise.resolve()),token=useRef<string|undefined>(undefined),refresh=useRef<()=>void>(()=>{}),effectTimeout=useRef(0)
 activeTab.current=tab
 async function run(action='read',payload:Record<string,unknown>={},quiet=false){
 let success=false
 queue.current=queue.current.then(async()=>{try{const data=await call(action,payload);if(latest.current && (data.messages.at(-1)?.id??0)>(latest.current.messages.at(-1)?.id??0)&&activeTab.current!=='chat')N(true)
 latest.current=data;R(data);C(true);J('');success=true
 if(action==='report')T('Denúncia enviada à moderação.');else if(action==='block')T('Participante bloqueado.')
 }catch(e){const msg=e instanceof Error?e.message:'Falha de conexão.';if(quiet){C(false);J(msg)}else T(msg)}})
 await queue.current;return success
 }
 useEffect(()=>{const h=()=>{S(location.hash.slice(1)||'votacao');if(location.hash==='#chat')N(false)};h();window.addEventListener('hashchange',h)
 let unsub:(()=>void)|undefined,started=false,pending=false
 async function start(){if(pending)return;pending=true;try{await identify(token.current);K(false);if(!started){started=true;unsub=subscribe(()=>void run('read',{},true))}await run('pulse',{},true)}catch(e){C(false);const m=e instanceof Error?e.message:'Conexão indisponível.';J(m);if(captchaKey){K(true);H(n=>n+1)}}finally{pending=false}}
 refresh.current=start;void start();const timer=setInterval(()=>{if(document.visibilityState==='visible')void start()},15000)
 window.addEventListener('online',start);document.addEventListener('visibilitychange',start)
 return ()=>{clearInterval(timer);unsub?.();window.removeEventListener('hashchange',h);window.removeEventListener('online',start);document.removeEventListener('visibilitychange',start)}
 },[])
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>T(''),4200);return()=>clearTimeout(t)},[toast])
 const total=(room?.exclui??0)+(room?.deixa??0),red=total?Math.round(100*room!.exclui/total):0,green=total?100-red:0
 const verdict=total===0?'O destino do jogo está nas mãos do chat.': red===green?'O chat está dividido.':total<5?'O tribunal do Roblox está em sessão.':'A comunidade está tomando sua decisão.'
 const isVote=!['chat','admin'].includes(tab)
 async function vote(choice:'exclui'|'deixa'){if(busy||!room)return;B(true);try{if(await run('vote',{choice,revision:room.revision})){F(choice);clearTimeout(effectTimeout.current);effectTimeout.current=window.setTimeout(()=>F(''),850);T('Voto registrado. Você pode mudar de lado.')}}finally{B(false)}}
 async function share(){const url=location.origin+base;try{if(navigator.share)await navigator.share({title:'Exclui ou Mantém?',url});else{await navigator.clipboard.writeText(url);T('Link copiado!')}}catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))L(url)}}
 const question=room?.question??'JOGO DO ROBLOX QUE O EL GATO FEZ'
 return <><header><div className="head-inner"><a className="brand" href="#votacao" aria-label="Exclui ou Mantém, votação"><span className="brand-icon"><Gavel size={23} strokeWidth={2.6}/></span>EXCLUI<span className="brand-ou">OU</span>MANTÉM<span className="yellow">?</span></a><span className="header-line"/><span className="community">COMUNIDADE EL GATO</span><span className="connection"><i className={connected?'on':''}/>{connected?'Conectado':'Desconectado'}</span></div></header>
 <main><nav aria-label="Principal"><a className={isVote?'selected':''} href="#votacao"><Vote/>Votação</a><a className={tab==='chat'?'selected':''} href="#chat"><MessageSquare/>Chat ao vivo{newMsg&&<i className="unread" aria-label="Novas mensagens"/>}</a><span className="people"><Users size={16}/>{room?.online??'—'} online</span></nav>
 {needsCaptcha&&tab!=='admin'&&<div className="panel"><Captcha key={challenge} done={t=>{if(t){token.current=t;refresh.current()}}}/></div>}
 {failure&&!needsCaptcha&&<p className="warning" role="status">{failure} <button onClick={()=>refresh.current()}><RefreshCw size={14}/> Reconectar</button></p>}
 {isVote?<><section className="ballot"><div className="hero"><img className="hero-art" src={base+'jogo-roblox.png'} alt="Personagem do jogo do Roblox caminhando pelo gramado entre casas"/><div className="hero-text"><span className="session"><Gavel size={15}/> TRIBUNAL DO CHAT</span><h1>{question==='JOGO DO ROBLOX QUE O EL GATO FEZ'?<>JOGO DO ROBLOX<br/>QUE O <em>EL GATO</em> FEZ</>:question}</h1><p>{verdict}</p></div></div>
 <div className="decision"><div className="decision-heading"><span className="rule"/><h2>{room?.opened===false?'VOTAÇÃO ENCERRADA':room?.choice?'SEU VOTO ESTÁ NA URNA':'QUAL É O SEU VEREDITO?'}</h2><span className="rule"/></div>
 <div className="choices">{(['exclui','deixa'] as const).map((v,i)=><button key={v} disabled={!connected||!room?.opened||busy} aria-pressed={room?.choice===v} className={'choice '+v+(effect===v?' impact':'')} onClick={()=>vote(v)}><span className="choice-icon">{i?<Check/>:<X/>}</span><span className="choice-text"><strong>{v.toUpperCase()}</strong><small>{room?.choice===v?'Seu voto atual':i?'O jogo continua!':'Pode apagar!'}</small></span><span className="slashes" aria-hidden="true">///</span></button>)}<span className="versus">VS</span></div></div></section>
 <section className="panel scoreboard"><div className="score-head"><h2><ChartNoAxesColumnIncreasing/>Placar da comunidade</h2><span className="live"><Radio size={13}/>{connected?'AO VIVO':'OFFLINE'}</span></div><div className="scores"><span className="red">EXCLUI <b>{room?red+'%':'—'}</b></span><span className="green"><b>{room?green+'%':'—'}</b> DEIXA</span></div><div className={'meter'+(!total?' neutral':'')} aria-label={'Exclui '+red+'%, deixa '+green+'%'}>{!!total&&<><i style={{width:red+'%'}}/><i style={{width:green+'%'}}/></>}</div><div className="score-foot"><span><Users size={16}/> <b>{room?total:'—'}</b> {total===1?'voto no total':'votos no total'}</span><button onClick={share}><Share2 size={15}/>Compartilhar</button></div>{shareLink&&<input aria-label="Link para compartilhar" readOnly value={shareLink} onFocus={e=>e.target.select()}/>}</section></>:tab==='chat'?<Chat room={room} act={run} connected={connected}/>:<Admin room={room} act={run} refresh={()=>refresh.current()}/>}
 <footer><span><Scale size={16}/> Brincadeira não oficial da comunidade do El Gato.</span><a href="#admin"><Shield size={14}/> Moderação</a></footer></main>{toast&&<div className="toast" role="status">{toast}</div>}</>
}
createRoot(document.getElementById('root')!).render(<App/>)

