const shots={
 studio:['effects library and timeline with a neon city at sunset','Hover over an effect in CutRiot to see it on your footage before applying it.'],
 titles:['animated title templates and a Neon Drive title','Pick a title, customize the text, then drag its edges on the timeline to set the timing.'],
 transitions:['transition library and two shots meeting on the timeline','Select the incoming clip, choose a transition and adjust its duration.'],
 color:['manual color controls and RGB histogram','Adjust white balance, check the histogram and hold Original to compare your changes.']
};
const img=document.querySelector('#shot'),dialog=document.querySelector('dialog');
document.querySelectorAll('[data-shot]').forEach(button=>button.onclick=()=>{
 const key=button.dataset.shot;
 img.src='assets/'+key+'.png';
 img.alt='CutRiot '+shots[key][0];
 document.querySelector('.caption').textContent=shots[key][1];
 document.querySelectorAll('[data-shot]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
});
document.querySelector('.screen').onclick=()=>{
 const large=dialog.querySelector('img');large.src=img.src;large.alt=img.alt;dialog.showModal();
};
dialog.onclick=()=>dialog.close();

// Keep the latest-release page as the fallback if GitHub cannot provide file details.
async function loadRelease(){
 const repo='CutRiot/cutriot-updates';
 try{
  const response=await fetch('https://api.github.com/repos/'+repo+'/releases/latest',{cache:'no-store',credentials:'omit'});
  if(!response.ok)return;
  const release=await response.json();
  const tag=release.tag_name;
  if(release.draft||release.prerelease||!/^v\d+\.\d+\.\d+$/.test(tag))return;
  const version=tag.slice(1);
  const base='https://github.com/'+repo+'/releases/download/'+tag+'/CutRiot-Setup-'+version;
  const asset=suffix=>release.assets.find(a=>a.browser_download_url===base+suffix&&a.state==='uploaded'&&a.size>0);
  const exe=asset('.exe'),zip=asset('.zip'),sha=asset('-SHA256.txt');
  if(!exe)return;
  document.querySelector('#releaseVersion').textContent='CutRiot '+version;
  document.querySelector('.news b').textContent=tag;
  document.querySelector('#releaseTitle').textContent=release.name?.split(' — ')[1]||'See what’s new';
  const installer=document.querySelector('#installer');
  installer.href=exe.browser_download_url;
  installer.textContent='↓ Download installer · '+Math.ceil(exe.size/1e6)+' MB';
  if(zip)Object.assign(document.querySelector('#archive'),{href:zip.browser_download_url,hidden:false});
  if(sha)Object.assign(document.querySelector('#checksums'),{href:sha.browser_download_url,textContent:'View SHA-256 checksums'});
 }catch{ /* The static GitHub link remains usable. */ }
}
loadRelease();
