const {contextBridge,ipcRenderer}=require('electron');
let audio,end;
ipcRenderer.on('monitor-data',(_,data)=>audio?.(data));
ipcRenderer.on('monitor-ended',()=>end?.());
const listeners=new Map();
contextBridge.exposeInMainWorld('cutriotHost',{
 startMonitor:(fn,done)=>{audio=fn;end=done;return ipcRenderer.invoke('start-monitor')},
 stopMonitor:()=>{audio=end=null;ipcRenderer.send('stop-monitor')},
 updates:()=>ipcRenderer.send('check-release'),
 listen:(key,fn)=>{listeners.set(key,fn)},
 unlisten:key=>{listeners.delete(key)},
 postMessage:msg=>{
   if(typeof msg==='string'&&msg.startsWith('lyrics:'))ipcRenderer.send('transcribe',msg);
 }
});
ipcRenderer.on('result',(_,data)=>{
 const key=data.slice(0,data.indexOf(':',7)+1);
 listeners.get(key)?.({data});
});
