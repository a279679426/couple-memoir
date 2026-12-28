import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {applyOperation,initialState} from '../lib/home-domain.mjs';
export function validateClientConfig(value={}){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('客户配置必须是 JSON 对象。');
 const allowed=['names','start','intro','title','headline','subtitle','theme'];
 if(Object.keys(value).some(key=>!allowed.includes(key)))throw Error('客户配置包含不支持的字段，请勿放入密码或密钥。');
 let state=applyOperation(initialState(),{kind:'settings',payload:{names:value.names||['你','TA'],start:value.start||'',intro:value.intro||''}},{userId:'config-validator',slot:1});
 state=applyOperation(state,{kind:'site.configure',payload:{title:value.title||'两人之间',headline:value.headline||'把日常，写成我们的故事。',subtitle:value.subtitle||'三餐四季，身边有你。',theme:value.theme||'lavender',coverPhotoId:'',expectedUpdatedAt:0}},{userId:'config-validator',slot:1,canManageSharedImport:true,photoIds:[]});
 return {names:state.names,start:state.start,intro:state.intro,...Object.fromEntries(['title','headline','subtitle','theme'].map(k=>[k,state.site[k]]))};
}
export function readClientConfig(root){try{return validateClientConfig(JSON.parse(readFileSync(resolve(root,'client.config.json'),'utf8')))}catch(error){if(error.code==='ENOENT')return null;throw error}}
