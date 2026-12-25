const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const {app,dialog}=require('electron');
const origin='https://cutriot.github.io/cutriot-updates/desktop/';
const target=process.platform+'-'+process.arch;
const suffix=process.env.APPIMAGE?'.AppImage':fs.existsSync('/usr/bin/dpkg')?'.deb':'.rpm';
let busy=false;
function verify(envelope){
 const raw=Buffer.from(envelope.payload,'base64');
 if(!crypto.verify('sha256',raw,{format:'jwk',key:require('./trust.json')},Buffer.from(envelope.signature,'base64')))throw Error('Signature mismatch');
 const item=JSON.parse(raw);
 if(item.product!=='CutRiot'||item.target!==target||!/^\d+\.\d+\.\d+$/.test(item.version)||!Number.isSafeInteger(item.length)||item.length<1||item.length>600000000||!/^([a-f0-9]{64})$/i.test(item.sha256))throw Error('Invalid release');
 const name='CutRiot-'+item.version+'-'+target+suffix;
 if(item.url!=='https://github.com/CutRiot/cutriot-updates/releases/download/linux-v'+item.version+'/'+name)throw Error('Invalid download');
 return {...item,name};
}
async function check(win,manual=false){
 if(busy||win.isDestroyed())return;
 busy=true;
 const info=message=>dialog.showMessageBox(win,{message,title:'CutRiot updates'});
 try{
 const response=await fetch(origin+target+suffix+'.json',{redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('No feed');
 const release=verify(await response.json());
 const current=app.getVersion().split('-')[0].split('.').map(Number);
 const diff=release.version.split('.').map((n,i)=>Number(n)-current[i]).find(n=>n!==0)??(app.getVersion().includes('-')?1:0);
 if(diff<=0){if(manual)await info('CutRiot is up to date.');return}
 const choice=await dialog.showMessageBox(win,{title:'CutRiot updates',message:'CutRiot '+release.version+' is available',detail:(release.notes||[]).join('\n'),buttons:['Download update','Later'],cancelId:1});
 if(choice.response)return;
 const save=await dialog.showSaveDialog(win,{defaultPath:path.join(app.getPath('downloads'),release.name)});
 if(save.canceled)return;
 busy="download";const res=await fetch(release.url,{redirect:'follow',signal:AbortSignal.timeout(300000)});
 if(!res.ok)throw Error('Download failed');
 const hash=crypto.createHash('sha256'),chunks=[];let bytes=0;
 for await(const buf of res.body){bytes+=buf.length;if(bytes>release.length)throw Error('Size');hash.update(buf);chunks.push(buf)}
 if(bytes!==release.length||hash.digest('hex')!==release.sha256.toLowerCase())throw Error('Verification failed');
 await fs.promises.writeFile(save.filePath,Buffer.concat(chunks),{flag:'wx',mode:0o700});
 await info('Verified update saved. Close CutRiot and use your package manager to install it. For AppImage, launch the new file instead.');
 }catch{if(manual||busy==='download')await info('A verified update is unavailable for this preview. Check your connection and try again later.')}
 finally{busy=false}
}
module.exports={check,verify};

