import {mkdirSync,chownSync} from 'node:fs'
// Container mounts can be owned by root. Drop privileges before opening the API.
if(process.env.RAILWAY_SERVICE_ID && process.env.RAILWAY_VOLUME_MOUNT_PATH!=='/data'){
 throw Error('Mount a persistent Railway volume at /data before serving journals.')
}
if(process.getuid?.()===0){
 if(process.env.DATA_DIR!=='/data/forma')throw Error('Use /data/forma for this container.')
 mkdirSync('/data/forma',{recursive:true,mode:0o700})
 chownSync('/data/forma',1000,1000)
 process.setgroups([]);process.setgid(1000);process.setuid(1000)
}
await import('./server.mjs')
