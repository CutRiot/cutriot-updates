const {spawn}=require('node:child_process');
const {dialog,ipcMain}=require('electron');
module.exports=function install(trusted){
 let child;
 function stop(){child?.kill();child=null}
 ipcMain.on('stop-monitor',e=>{if(trusted(e.senderFrame))stop()});
 ipcMain.handle('start-monitor',async e=>{
  const frame=e.senderFrame;
  if(!trusted(frame)||child)return false;
  const answer=await dialog.showMessageBox({title:'CutRiot',message:'Record computer sound?',detail:'Includes all apps playing through the default output. Your microphone stays on its own track if selected.',buttons:['Record sound','Cancel'],defaultId:1,cancelId:1});
  if(answer.response||!trusted(frame)||child)return false;
  return new Promise(resolve=>{
   const proc=child=spawn('/usr/bin/parec',['--device=@DEFAULT_MONITOR@','--raw','--format=s16le','--rate=48000','--channels=2','--latency-msec=40'],{stdio:['ignore','pipe','ignore']});
   let started=false;
   const timer=setTimeout(()=>{if(child===proc&&!started){stop();resolve(false)}},5000);
   function finish(){
    clearTimeout(timer);
    if(child===proc){child=null;if(started&&trusted(frame))frame.send('monitor-ended')}
    resolve(false);
   }
   proc.on('error',finish);proc.on('close',finish);
   proc.stdout.on('data',chunk=>{
    if(child!==proc)return;
    if(!trusted(frame)){stop();return}
    if(!started){started=true;clearTimeout(timer);resolve(true)}
    frame.send('monitor-data',chunk);
   });
  });
 });
 return stop;
};
