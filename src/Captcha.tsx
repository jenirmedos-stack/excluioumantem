import {useEffect,useRef} from 'react'
import {captchaKey} from './api'
type Widget={render:(el:HTMLElement,opts:Record<string,unknown>)=>string;remove:(id:string)=>void}
declare global {interface Window{turnstile?:Widget}}
export function Captcha({done}:{done:(token:string)=>void}){
 const el=useRef<HTMLDivElement>(null),callback=useRef(done);callback.current=done
 useEffect(()=>{let id:string|undefined
 if(!document.querySelector('#turnstile')){const s=document.createElement('script');s.id='turnstile';s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;document.head.append(s)}
 const timer=setInterval(()=>{if(window.turnstile&&el.current){clearInterval(timer);id=window.turnstile.render(el.current,{sitekey:captchaKey,callback:(token:string)=>callback.current(token),'expired-callback':()=>callback.current('')})}},150)
 return ()=>{clearInterval(timer);if(id)window.turnstile?.remove(id)}
 },[]);return <div ref={el}/>
}

