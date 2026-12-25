
app.on('browser-window-created',(_,w)=>{
 w.webContents.once('did-finish-load',async()=>{
  try{
   const result=await w.webContents.executeJavaScript(`(async()=>{
    if(!window.cutriotHost||!document.querySelector('#voiceFiles')||!document.querySelector('#exportBtn'))throw Error('Missing controls');
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const stream=canvas.captureStream(20),chunks=[];
    const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});
    rec.ondataavailable=e=>chunks.push(e.data);
    rec.start();
    for(let i=0;i<10;i++){ctx.fillRect(i,0,10,10);await new Promise(r=>setTimeout(r,60))}
    await new Promise(r=>{rec.onstop=r;rec.stop()});
    return new Blob(chunks).size;
   })()`);
   if(!result)throw Error('Empty recording');
   console.log('PASS Linux editor, voice controls, native WebM encoding',result);app.exit(0);
  }catch(e){console.error(e);app.exit(1)}
 });
});
