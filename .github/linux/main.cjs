const {app,BrowserWindow,session,dialog,desktopCapturer,ipcMain,Menu}=require('electron');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const speech=require('./speech.cjs'),updates=require('./updates.cjs');
const editor=path.join(__dirname,'editor.html'),url=pathToFileURL(editor).href;
let win;
const trusted=frame=>!!frame&&win&&!win.isDestroyed()&&frame===win.webContents.mainFrame&&frame.url===url;
ipcMain.on('check-release',e=>{if(trusted(e.senderFrame))updates.check(win,true)});
ipcMain.on('transcribe',(e,msg)=>{
 const frame=e.senderFrame;
 if(trusted(frame))speech.transcribe(msg,data=>{if(trusted(frame))frame.send('result',data)});
});
const stopMonitor=require('./monitor.cjs')(trusted);
async function choose(req){
 if(!trusted(req.frame)||!req.userGesture||!req.videoRequested)return null;
 let sources=await desktopCapturer.getSources({types:['screen','window'],thumbnailSize:{width:0,height:0}});
 if(!sources.length)sources=await desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:0,height:0}});
 if(!sources.length)throw Error('No display available');
 for(let i=0;i<sources.length;i++){
   const source=sources[i];
   const audio=req.audioRequested&&process.platform!=='linux';
   const result=await dialog.showMessageBox(win,{title:'CutRiot screen recording',message:'Record '+source.name+'?',detail:'Source '+(i+1)+' of '+sources.length+(audio?' · Include system audio':req.audioRequested?' · Computer sound requested separately':' · Video only'),buttons:['Record',i+1<sources.length?'Next source':'Cancel',...(i+1<sources.length?['Cancel']:[])],defaultId:1,cancelId:i+1<sources.length?2:1});
   if(result.response===0&&trusted(req.frame))return {video:source,...(audio?{audio:'loopback'}:{})};
   if(result.response!==1)return null;
 }
 return null;
}
function open(){
 win=new BrowserWindow({width:1550,height:960,minWidth:960,minHeight:640,title:'CutRiot — Video Editor',backgroundColor:'#0a0a0c',icon:path.join(__dirname,'icon.png'),show:false,
 webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false,webSecurity:true,webviewTag:false}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',e=>e.preventDefault());
 win.webContents.on('will-attach-webview',e=>e.preventDefault());
 win.once('ready-to-show',()=>{win.show();updates.check(win)});
 win.on('closed',()=>{stopMonitor();speech.stop();win=null});
 win.loadFile(editor);
}
app.whenReady().then(()=>{
 if(process.platform!=='darwin')Menu.setApplicationMenu(null);
 else Menu.setApplicationMenu(Menu.buildFromTemplate([{role:'appMenu'},{role:'editMenu'},{role:'windowMenu'}]));
 const ses=session.defaultSession;
 ses.setDisplayMediaRequestHandler((req,cb)=>choose(req).then(cb,err=>{console.error('Screen selection:',err.message);cb(null)}),{useSystemPicker:true});
 ses.setPermissionRequestHandler(async(wc,permission,reply,details)=>{
 const local=()=>wc===win?.webContents&&!wc.isDestroyed()&&wc.getURL()===url&&details.isMainFrame!==false;
 if(!local())return reply(false);
 if(permission==='display-capture')return reply(true);
 if(permission!=='media'||details.mediaTypes?.join(',')!=='audio')return reply(false);
 try{
 const answer=await dialog.showMessageBox(win,{message:'Allow CutRiot to record your microphone on a separate voice track?',buttons:['Allow once','Cancel'],defaultId:1,cancelId:1});
 reply(answer.response===0&&local());
 }catch{reply(false)}
 });
 ses.on('will-download',(e,item,wc)=>{
 if(wc!==win?.webContents||!item.getURL().startsWith('blob:')){e.preventDefault();return}
 item.setSaveDialogOptions({defaultPath:path.join(app.getPath('downloads'),path.basename(item.getFilename()))});
 });
 open();
 app.on('activate',()=>{if(!win)open()});
});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
