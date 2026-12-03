import { randomUUID } from 'node:crypto'
import { database, invoke } from './database.mjs'
export function localRoom() {
  let backend
  const sessions = new Map(), listeners = new Set()
  return {name:'tribunal-local',apply:'serve',configureServer(server) {
    server.middlewares.use('/excluioumantem/api',async(req,res,next)=>{
      if (!['localhost','127.0.0.1','[::1]'].some(h=>req.headers.host?.split(':')[0]===h)) {res.writeHead(403).end();return}
      if (req.headers.origin && req.headers.origin!== 'http://'+req.headers.host) {res.writeHead(403).end();return}
      if(req.url==='/events' && req.method==='GET') {
        res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'})
        res.write(': conectado\n\n');listeners.add(res);req.on('close',()=>listeners.delete(res));return
      }
      if(req.url!=='/room'||req.method!=='POST') return next()
      if(req.headers['content-type']!=='application/json') {res.writeHead(415).end();return}
      try {
        let raw=''
        for await(const chunk of req){raw+=chunk;if(raw.length>4096)throw Error('Pedido muito longo.')}
        const {action,payload}=JSON.parse(raw)
        let token=req.headers.cookie?.match(/(?:^|; )tribunal_local=([a-f0-9-]+)/)?.[1]
        if(!sessions.has(token)){token=randomUUID();sessions.set(token,randomUUID());res.setHeader('Set-Cookie','tribunal_local='+token+'; HttpOnly; SameSite=Strict; Path=/excluioumantem/')}
        backend??=database()
        const result=await invoke(await backend,sessions.get(token),action,payload)
        if(!['read','pulse'].includes(action)) for(const listener of listeners)listener.write('data: mudou\n\n')
        res.setHeader('Content-Type','application/json');res.end(JSON.stringify(result))
      }catch(error){res.writeHead(400,{'Content-Type':'application/json'}).end(JSON.stringify({error:error.message}))}
    })
  }}
}

