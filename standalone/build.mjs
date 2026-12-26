import {build} from 'vite'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const sha=process.env.RAILWAY_GIT_COMMIT_SHA||process.env.RELEASE_SHA||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
if(!/^(?:[0-9a-f]{7,40}|local)$/.test(sha))throw Error('Invalid release identifier')
await build({configFile:false,root:'standalone',publicDir:resolve('public'),build:{outDir:resolve('out'),emptyOutDir:true},define:{__RELEASE__:JSON.stringify(sha)},oxc:{jsx:{runtime:'automatic'}}})
writeFileSync('out/version.json',JSON.stringify({commit:sha}))
