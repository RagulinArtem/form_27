import {getChatGPTUser} from './chatgpt-auth'
import Board from './Board'
export const dynamic="force-dynamic"
export default async function Page(){const me=await getChatGPTUser();return <Board uid={me?.userId||''}/>}
