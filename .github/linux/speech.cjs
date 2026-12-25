const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFile}=require('node:child_process');
let active;
function stop(){active?.child.kill();}
function transcribe(msg,reply){
 if(typeof msg!=='string'||msg.length>3000000)return;
 const [prefix,id,body,extra]=msg.split(':');
 if(prefix!=='lyrics'||!/^[-a-f0-9]{36}$/i.test(id)||!body||extra!==undefined)return;
 const send=s=>reply('lyrics:'+id+':'+s);
 if(body==='cancel'){if(active?.id===id)stop();return}
 const pcm=Buffer.from(body,'base64');
 if(active||!pcm.length||pcm.length%2||pcm.length>65*32000)return send('error');
 const root=path.join(process.resourcesPath,'Speech');
 let dir;
 const done=result=>{if(dir)for(const file of ['input.wav','lines.srt']){try{fs.unlinkSync(path.join(dir,file))}catch{}}
 if(dir)try{fs.rmdirSync(dir)}catch{}send(result)};
 try{
 dir=fs.mkdtempSync(path.join(os.tmpdir(),'cutriot-'));
 const wav=Buffer.alloc(44);wav.write('RIFF');wav.writeUInt32LE(pcm.length+36,4);wav.write('WAVEfmt ',8);
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(16000,24);wav.writeUInt32LE(32000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(pcm.length,40);
 const file=path.join(dir,'input.wav'),out=path.join(dir,'lines');
 fs.writeFileSync(file,Buffer.concat([wav,pcm]),{mode:0o600});
 const child=execFile(path.join(root,process.platform==='win32'?'whisper-cli.exe':'whisper-cli'),['-m','ggml-base.en-q5_1.bin','-l','en','-t','4','-ml','1','-sow','-osrt','-np','-of',out,'-f',file],
 {cwd:root,windowsHide:true,timeout:480000,env:{...process.env,LD_LIBRARY_PATH:root}},error=>{
 active=null;let result='error';
 try{if(!error)result=fs.readFileSync(out+'.srt','utf8')}catch{}done(result)});
 active={id,child};
 }catch{done('error')}
}
module.exports={transcribe,stop};
