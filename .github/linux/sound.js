async function attachComputerSound(stream,signal){
 const video=stream.getVideoTracks()[0],host=window.cutriotHost;
 const ctx=new AudioContext({sampleRate:48000}),dest=ctx.createMediaStreamDestination();
 let next=0,ended=false,tail=new Uint8Array();
 function stop(){
  if(ended)return;
  ended=true;host.stopMonitor();ctx.close().catch(()=>{});
  signal?.removeEventListener('abort',stop);
  video.removeEventListener('ended',stop);
  clearInterval(watch);
 }
 const watch=setInterval(()=>{if(video.readyState==='ended'||dest.stream.getAudioTracks()[0]?.readyState!=='live')stop()},250);
 video.addEventListener('ended',stop,{once:true});signal?.addEventListener('abort',stop,{once:true});
 try{
  await ctx.resume();
  const ok=await host.startMonitor(bytes=>{
   if(ended)return;
   const raw=new Uint8Array(tail.length+bytes.length);raw.set(tail);raw.set(bytes,tail.length);
   const count=Math.floor(raw.length/4);tail=raw.slice(count*4);
   if(!count)return;
   const pcm=new Int16Array(raw.buffer,0,count*2),buf=ctx.createBuffer(2,count,48000);
   for(let c=0;c<2;c++){const out=buf.getChannelData(c);for(let i=0;i<count;i++)out[i]=pcm[i*2+c]/32768}
   const source=ctx.createBufferSource();source.buffer=buf;source.connect(dest);
   if(next<ctx.currentTime)next=ctx.currentTime+.06;
   if(next>ctx.currentTime+.5)return;
   source.start(next);next+=buf.duration;
  },()=>{stop();video.stop();video.dispatchEvent(new Event('ended'));alert('Computer sound stopped. Check the Linux audio output before recording again.')});
  if(!ok||ended||video.readyState!=='live')throw Error('Computer sound unavailable. Check PulseAudio or PipeWire and pulseaudio-utils, or turn off system audio.');
  stream.addTrack(dest.stream.getAudioTracks()[0]);
 }catch(e){stop();throw e}
}
