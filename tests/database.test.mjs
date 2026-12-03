import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {database,invoke} from '../dev/database.mjs'
let db
const user=randomUUID(), other=randomUUID(), admin=randomUUID()
before(async()=>{db=await database();await invoke(db,admin);await db.query('insert into private.admins values($1)',[admin])})
after(()=>db?.close())
test('votos simultâneos, troca e encerramento',async()=>{
 await Promise.all([invoke(db,user,'vote',{choice:'exclui',revision:1}),invoke(db,other,'vote',{choice:'deixa',revision:1})])
 let room=await invoke(db,user);assert.equal(room.exclui,1);assert.equal(room.deixa,1)
 room=await invoke(db,user,'vote',{choice:'deixa',revision:1});assert.equal(room.deixa,2);assert.equal(room.exclui,0)
 await invoke(db,admin,'open',{enabled:false});await assert.rejects(invoke(db,user,'vote',{choice:'deixa',revision:1}),/encerrou/)
 await invoke(db,admin,'question',{text:'Nova votação?'});await invoke(db,admin,'open',{enabled:true})
 await assert.rejects(invoke(db,user,'vote',{choice:'deixa',revision:1}),/mudou/)
 assert.equal((await invoke(db,user)).deixa,0)
})
test('permissões de tabelas, RPC e ações administrativas',async()=>{
 for(const action of ['mute','notice','reset','question','open','delete','slow','chat'])await assert.rejects(invoke(db,user,action),/restrito/)
 for(const [role,query] of [['authenticated','select * from private.admins'],['authenticated','update public.room_events set changed_at=now()'],['anon','select public.tribunal()']])await assert.rejects(db.transaction(async tx=>{await tx.exec('set local role '+role);await tx.exec(query)}),/permission denied/)
})
test('chat, filtros, denúncias, bloqueio, exclusão e silêncio',async()=>{
 await assert.rejects(invoke(db,user,'send',{text:'Olá'}),/Escolha um apelido/)
 for(const text of [' ','123456789','a@b.com','porra'])await assert.rejects(invoke(db,user,'nickname',{text}),/Escolha um apelido/)
 assert.equal((await invoke(db,user,'nickname',{text:'  Lince Azul  '})).nick,'Lince Azul')
 assert.equal((await invoke(db,user)).hasNickname,true)
 for(const body of ['https://example.com','(11) 91234-5678','a@b.com','a@chat','@chat.example.com','@chat oi a@b.com','porra'])await assert.rejects(invoke(db,user,'send',{text:body}),/Revise/)
 let room=await invoke(db,user,'send',{text:'@chat oi'});const id=room.messages.at(-1).id
 assert.equal(room.messages.at(-1).body,'@chat oi')
 await assert.rejects(invoke(db,user,'send',{text:' de novo'}),/Aguarde/)
 room=await invoke(db,other,'report',{id});assert.deepEqual(room.reports,[])
 assert.equal((await invoke(db,admin)).reports[0].id,id)
 room=await invoke(db,other,'block',{id});assert.equal(room.messages.length,0)
 room=await invoke(db,user);await invoke(db,admin,'mute',{serial:room.serial,enabled:true})
 await assert.rejects(invoke(db,user,'send',{text:'oi'}),/pausado/)
 room=await invoke(db,admin,'delete',{id});assert.equal(room.reports.length,0);assert.equal(room.messages.length,0)
 await invoke(db,admin,'chat',{enabled:false});await assert.rejects(invoke(db,other,'send',{text:'oi'}),/pausado/)
})

