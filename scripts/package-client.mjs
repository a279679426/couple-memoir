import {readFile,mkdir,cp,writeFile,stat,readdir,rm} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';import {fileURLToPath} from 'node:url';
import {validateClientConfig} from '../server/client-config.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);let configPath=resolve(root,'client.config.example.json'),output=resolve(root,'outputs/client-template');
for(let i=0;i<args.length;i+=2){if(!args[i+1])throw Error('参数缺少值');if(args[i]==='--config')configPath=resolve(args[i+1]);else if(args[i]==='--output')output=resolve(args[i+1]);else throw Error('仅支持 --config 与 --output');}
if(output===root||output===resolve(root,'dist-node'))throw Error('请使用独立的空交付目录。');
try{await stat(output);throw Error('交付目录已存在，请指定新的目录，以免覆盖。')}catch(e){if(e.code!=='ENOENT')throw e}
const config=validateClientConfig(JSON.parse(await readFile(configPath,'utf8')));
await stat(resolve(root,'dist-node/server.mjs'));await mkdir(output,{recursive:true});
try{
 // Explicit allowlist. Never copy databases, uploads, passwords, backups or .env.
 const files=['server.mjs','admin.mjs','backup.mjs','application.mjs','package.json','start.cmd','LICENSE','THIRD_PARTY_NOTICES.md'];
 for(const f of files)await cp(resolve(root,'dist-node',f),resolve(output,f));
 for(const dir of ['public','drizzle'])await cp(resolve(root,'dist-node',dir),resolve(output,dir),{recursive:true});
 await cp(resolve(root,'deploy/node/environment.example'),resolve(output,'.env.example'));
 await cp(resolve(root,'docs/客户使用说明.md'),resolve(output,'README.md'));
 await cp(resolve(root,'docs/部署与交付.md'),resolve(output,'部署与交付.md'));
 await writeFile(resolve(output,'client.config.json'),JSON.stringify(config,null,2)+'\n');
 await writeFile(resolve(output,'start.command'),'#!/bin/zsh\ncd "$(dirname "$0")"\nnode --env-file-if-exists=.env server.mjs\n',{mode:0o755});
 await writeFile(resolve(output,'start.sh'),'#!/bin/sh\ncd "$(dirname "$0")"\nexec node --env-file-if-exists=.env server.mjs\n',{mode:0o755});
 await writeFile(resolve(output,'DELIVERY.json'),JSON.stringify({edition:'custom-delivery',createdAt:new Date().toISOString(),includesPrivateData:false,license:'MIT upstream notice retained',initialization:'Customer chooses two passwords on first visit'},null,2));
 console.log('客户交付包已生成：'+output);
}catch(error){await rm(output,{recursive:true,force:true});throw error}
