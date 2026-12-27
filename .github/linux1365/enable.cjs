const fs=require('fs'),crypto=require('crypto');
process.chdir(process.argv[2]);
function patch(file,changes){
 let s=fs.readFileSync(file,'utf8');
 for(const [a,b] of changes){if(!s.includes(a))throw Error('Missing '+a);s=s.replaceAll(a,b)}
 fs.writeFileSync(file,s)
}
patch('main.cjs',[[ "ipcMain.on('check-release'",`const separation=require('./separate.cjs');
app.on('before-quit',separation.cancel);
ipcMain.on('separate',async(e,msg)=>{
 const frame=e.senderFrame;
 if(!trusted(frame))return;
 const data=await separation.analyze(msg);
 if(data&&trusted(frame))frame.send('result',data);
});
ipcMain.on('check-release'`]]);
patch('preload.cjs',[[ "postMessage:msg=>{","postMessage:msg=>{if(typeof msg==='string'&&msg.startsWith('split:'))return ipcRenderer.send('separate',msg);"]]);
patch('editor.html',[
 ['<html lang="en">','<html lang="en" data-separation="local">'],
 ["bridge.removeEventListener('message',receive)","bridge.unlisten(key)"],
 ["bridge.addEventListener('message',receive)","bridge.listen(key,receive)"],
 ['Automatic separation requires the Windows preview.','Automatic separation requires the desktop app.']
]);
let html=fs.readFileSync('editor.html','utf8');
if(!html.includes('const bridge=window.cutriotHost'))throw Error('Missing bridge');
const hashes=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>{
 new Function(m[1]);return "'sha256-"+crypto.createHash('sha256').update(m[1].replace(/\r\n?/g,'\n')).digest('base64')+"'";
});
if(hashes.length!==18)throw Error('Script count changed');
html=html.replace(/script-src [^;]+;/,'script-src '+hashes.join(' ')+';');
fs.writeFileSync('editor.html',html);
