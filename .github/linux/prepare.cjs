const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
process.chdir(__dirname);
const input=fs.readFileSync('input.html','utf8');
let html=input;
function edit(a,b){if(!html.includes(a))throw Error('Editor integration changed: '+a);html=html.replaceAll(a,b)}
edit('window.chrome.webview','window.cutriotHost');
edit('window.chrome?.webview','window.cutriotHost');
edit('class="update-link" href="https://cutriot.example/__updates"','class="update-link" href="#updates"');
edit("const updates=document.querySelector('.update-link');","const updates=document.querySelector('.update-link');updates.onclick=e=>{e.preventDefault();window.cutriotHost.updates()};");
edit('Use the Windows app to set a folder.','Use the system save dialog instead.');
edit('Open CutRiot on Windows or use a current desktop Edge or Chrome.','Check your screen recording permissions.');
const v=require('./package.json').version.split('-')[0];edit('CutRiot '+v+' · Video editor for Windows','CutRiot '+v+' · Linux preview');
edit("bridge.removeEventListener('message',reply)","bridge.unlisten(key)");
edit("bridge.addEventListener('message',reply)","bridge.listen(key,reply)");
edit('const hasAudio = stream.getAudioTracks().length > 0;',fs.readFileSync('sound.js','utf8')+'\nif(audio&&!stream.getAudioTracks().length)await attachComputerSound(stream,signal);\nconst hasAudio = stream.getAudioTracks().length > 0;');
const hashes=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>{
 new Function(m[1]);return "'sha256-"+crypto.createHash('sha256').update(m[1].replace(/\r\n?/g,'\n')).digest('base64')+"'";
});
if(hashes.length!==18)throw Error('Script count changed');
html=html.replace(/script-src [^;]+;/,'script-src '+hashes.join(' ')+';');
fs.writeFileSync('editor.html',html);


