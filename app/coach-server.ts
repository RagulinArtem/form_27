import {env} from 'cloudflare:workers'
import {makeCoach} from './coach-core'
export {model} from './coach-core'
export const {enabled,answer}=makeCoach(env as any)
