
// Appended only to the disposable test copy after packaging.
const fsTest=require('fs');
const outTest=process.env.TEST_EXPORT;
if(!outTest)throw Error('Missing test output');
const oldDialog=dialog.showMessageBox;
dialog.showMessageBox=async(...args)=>{
 const opts=args.at(-1);
 console.log('Test dialog:',opts.message);
 if(['Record','Record sound','Allow once'].includes(opts.buttons?.[0]))return {response:0};
 return {response:opts.cancelId??1};
};
app.on('browser-window-created',(_,w)=>{
 w.webContents.on('console-message',(_,d)=>{if(d.level==='error')console.log('renderer:',d.message)});
 w.webContents.once('did-finish-load',async()=>{
  session.defaultSession.on('will-download',(_,item)=>{
   console.log('Saving test',item.getFilename());
   item.setSavePath(outTest);
   item.once('done',(_,state)=>{
    if(state!=='completed'||!fsTest.statSync(outTest).size)return app.exit(1);
    console.log('PASS editor export',item.getReceivedBytes());app.exit(0)
   });
  });
  try{
   await w.webContents.executeJavaScript(`(async()=>{
    const q=s=>document.querySelector(s),sleep=ms=>new Promise(r=>setTimeout(r,ms));
    async function wait(s){
     for(let i=0;i<180;i++){if(q(s)?.getClientRects().length)return;await sleep(100)}
     throw Error(s+' '+q('#recordStatus')?.textContent+' '+document.querySelector('dialog[open]')?.innerText.slice(0,400))
    }
    q('.rail-button[data-panel="media"]').click();
    q('#recordScreenBtn').click();
    await wait('#recordChoose');
    for(const s of ['#recordAudio','#recordMic'])if(!q(s).checked)q(s).click();
    q('#recordChoose').click();
    await wait('#recordStop:enabled');
    await sleep(2700);q('#recordStop').click();
    await wait('#recordClose:enabled');await sleep(1200);
    q('#recordClose').click();
    await wait('.voice-chip');await wait('.timeline-clip');
    q('#exportBtn').click();await wait('#startExport');
    q('#resolution').value='480';q('#resolution').dispatchEvent(new Event('change'));
    q('#startExport').click();
   })()`,true);
   console.log('PASS separate timeline tracks');
  }catch(e){console.error(e);app.exit(1)}
 });
});
