import { useEffect, useState } from 'react'
import { doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore'
import { services, useAuth } from '../firebase/client.ts'
import { totals } from '../firebase/leaderboard.ts'
import { updateMyPresence, useSession } from '../multiplayer/room.ts'
import { outbox } from '../offline/index.ts'
import { taskReward } from './tasks.ts'
import type { AreaDef, AreaId, UserArea, UserProfile, LeaderboardEntry } from '../types/index.ts'

type Action = {type:'solve';scenario:string;index:number} | {type:'buy';item:string} | {type:'place';item:string;slot:string}
type State = {coin:number;streak:number;area:UserArea}
type Pending = {areaId:AreaId;action:Action}
export const emptyArea = (): UserArea => ({tokens:0,power:0,placed:{},owned:[],completedScenarios:[]})

export function advance(def:AreaDef, state:State, action:Action) {
  const area = structuredClone(state.area)
  let coin = state.coin
  let earned = 0
  if (action.type === 'solve') {
    const scenario = def.scenarios.find(s=>s.id===action.scenario)
    const task = scenario?.tasks[action.index]
    if (!scenario || !task) throw new Error('Görev bulunamadı.')
    const reward = taskReward(task.reward,area)
    coin += reward.coin
    earned = reward.areaToken
    area.tokens += earned
    if (action.index === scenario.tasks.length-1 && !area.completedScenarios.includes(scenario.id)) {
      area.completedScenarios.push(scenario.id)
    }
  } else {
    // TODO: replace this fallback with yunuscodex's economy helpers when available.
    const item = def.items.find(it=>it.id===action.item)
    if (!item) throw new Error('Eşya bulunamadı.')
    if (action.type === 'buy') {
      if (area.owned.includes(item.id)) throw new Error('Zaten alındı.')
      if (item.unlock && (item.unlock.type === 'streak' ? state.streak : area.completedScenarios.length) < item.unlock.value) throw new Error('Eşya kilitli.')
      if (coin < item.price.coin || area.tokens < item.price.areaToken) throw new Error('Yetersiz bakiye.')
      area.owned.push(item.id)
      coin -= item.price.coin
      area.tokens -= item.price.areaToken
    } else {
      const slot = def.slots.find(s=>s.id===action.slot)
      if (!area.owned.includes(item.id) || !slot?.accepts.includes(item.category)) throw new Error('Geçersiz yerleşim.')
      for (const [key,value] of Object.entries(area.placed)) if (value===item.id) delete area.placed[key]
      area.placed[slot.id] = item.id
      area.power = def.items.filter(it=>Object.values(area.placed).includes(it.id)).reduce((n,it)=>n+it.power,0)
    }
  }
  return {area,coin,earned,streak:state.streak}
}

export async function commitProgress(uid:string, def:AreaDef, action:Action, id:string) {
  const { db,auth } = services()
  if (auth.currentUser?.uid !== uid) throw new Error('Oturum değişti.')
  const user = doc(db,'users',uid)
  const area = doc(user,'areas',def.id)
  const board = doc(db,'leaderboard',def.id,'entries',uid)
  const global = doc(db,'leaderboard','global','entries',uid)
  const event = doc(user,'events',id)
  return runTransaction(db,async tx=>{
    if ((await tx.get(event)).exists()) return
    const [u,a,b,g] = await Promise.all([user,area,board,global].map(r=>tx.get(r)))
    const profile = u.data() as UserProfile
    const previous = (b.data() as LeaderboardEntry) ?? {power:0,earned:0}
    const aggregate = (g.data() as LeaderboardEntry) ?? {power:0,earned:0}
    const next = advance(def,{...profile,area:(a.data() as UserArea) ?? emptyArea()},action)
    const points = {power:next.area.power,earned:previous.earned+next.earned}
    const displayName = profile.displayName
    tx.update(user,{coin:next.coin,lastActiveAt:serverTimestamp()})
    tx.set(area,next.area)
    tx.set(board,{...points,score:points.power+points.earned,displayName})
    const total = totals(aggregate,previous,points)
    tx.set(global,{...total,displayName})
    tx.set(doc(user,'summary','current'),{power:total.power,displayName,level:profile.level,
      streak:profile.streak,lastActiveAt:serverTimestamp()},{merge:true})
    const task = action.type==='solve' ? def.scenarios.find(s=>s.id===action.scenario)?.tasks[action.index] : null
    const word = task?.type==='objectName' || task?.type==='fillBlank' ? task.answer[0] : null
    tx.set(event,{kind:action.type,word:word ?? null,areaId:def.id,earned:next.earned,ts:serverTimestamp()})
    return next
  })
}

export async function syncProgress(uid:string) {
  const {loadArea} = await import('./areaLoader.ts')
  return outbox<Pending>(uid).flush((id,{areaId,action})=>commitProgress(uid,loadArea(areaId),action,id))
}

export function useAreaProgress(areaId:AreaId) {
  const {user} = useAuth()
  const uid = user?.uid
  const room = useSession()
  const [profile,setProfile] = useState<UserProfile>()
  const [area,setArea] = useState<UserArea>(emptyArea)
  const [error,setError] = useState<Error|null>(null)
  useEffect(()=>{
    setProfile(undefined)
    setArea(emptyArea())
    if (!uid) return
    const ref = doc(services().db,'users',uid)
    const stop = onSnapshot(ref,s=>setProfile(s.data() as UserProfile),setError)
    const stopArea = onSnapshot(doc(ref,'areas',areaId),s=>setArea((s.data() as UserArea) ?? emptyArea()),setError)
    return ()=>{stop();stopArea()}
  },[uid,areaId])
  useEffect(()=>{
    if (room?.areaId===areaId && room.uid===uid && profile) {
      void updateMyPresence({power:area.power,placed:area.placed}).catch(setError)
    }
  },[area,areaId,room,uid,profile])
  async function submit(action:Action) {
    if (!uid) throw new Error('Giriş gerekli.')
    const id = Date.now()+'-'+crypto.randomUUID()
    if (action.type==='solve') {
      outbox<Pending>(uid).add(id,{areaId,action})
      if (navigator.onLine) await syncProgress(uid)
      return
    }
    if (!navigator.onLine) throw new Error('Mağaza için bağlantı gerekli.')
    const { loadArea } = await import('./areaLoader.ts')
    return commitProgress(uid,loadArea(areaId),action,id)
  }
  return {area,coin:profile?.coin ?? 0,loading:!profile,error,
    completeTask:(scenario:string,index:number)=>submit({type:'solve',scenario,index}),
    buyItem:(item:string)=>submit({type:'buy',item}),
    placeItem:(slot:string,item:string)=>submit({type:'place',slot,item}),
    setStatus:(status:'idle'|'solving')=>room?.areaId===areaId ? updateMyPresence({status}) : Promise.resolve(),
  }
}
