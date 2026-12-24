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
if(img)document.querySelector('.screen').onclick=()=>{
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
  if(document.querySelector('.news'))document.querySelector('.news b').textContent=tag;
  if(document.querySelector('#releaseTitle'))document.querySelector('#releaseTitle').textContent=release.name?.split(' — ')[1]||'See what’s new';
  const installer=document.querySelector('#installer');
  installer.href=exe.browser_download_url;
  installer.textContent='↓ Download installer · '+Math.ceil(exe.size/1e6)+' MB';
  document.querySelector('#archive').hidden=!zip;
  if(!zip)document.querySelector('#archive').removeAttribute('href');
  if(!sha)Object.assign(document.querySelector('#checksums'),{href:'https://github.com/'+repo+'/releases/latest',textContent:'Release files and checksums'});
  if(zip)Object.assign(document.querySelector('#archive'),{href:zip.browser_download_url,hidden:false});
  if(sha)Object.assign(document.querySelector('#checksums'),{href:sha.browser_download_url,textContent:'View SHA-256 checksums'});
 }catch{ /* The static GitHub link remains usable. */ }
}

if(img && Object.hasOwn(shots,location.hash.slice(1))){
 document.querySelector('[data-shot="'+location.hash.slice(1)+'"]').click();
 document.querySelector('#editor').scrollIntoView();
 document.querySelector('.screen').click();
}
async function historyFeed(){
 const root=document.querySelector('#history');
 try{
  const r=await fetch('https://api.github.com/repos/CutRiot/cutriot-updates/releases?per_page=100',{credentials:'omit',cache:'no-store'});
  if(!r.ok)return;
  const articles=[];
  for(const item of await r.json()){
   if(item.draft||item.prerelease||!/^v[0-9a-z.-]+$/i.test(item.tag_name))continue;
   const card=document.createElement('article');
   function add(tag,value){const el=document.createElement(tag);el.textContent=value;card.append(el);return el}
   add('b','Stable'+' · '+item.tag_name+' · '+new Date(item.published_at).toLocaleDateString('en-CA'));
   add('h2',(item.name||item.tag_name).split(' — ').pop());
   const body=(item.body||'').replaceAll('**','').trim();
   if(body){
    const notes=add('p',body);
    notes.style.whiteSpace='pre-line';
    notes.style.overflowWrap='anywhere';
   }
   add('a','Full notes →').href='https://github.com/CutRiot/cutriot-updates/releases/tag/'+item.tag_name;
   articles.push(card)
  }
  if(articles.length)root.replaceChildren(...articles)
 }catch{}
}
// Use one GitHub endpoint per visible page. Recheck after returning to a stale tab.
const checkRelease=document.querySelector('#installer')?loadRelease:
 document.querySelector('#history')?historyFeed:null;
if(checkRelease){
 let checked=0,loading=false;
 async function refresh(){
  if(document.hidden||loading||Date.now()-checked<300000)return;
  loading=true;
  checked=Date.now();
  try{await checkRelease()}finally{loading=false}
 }
 refresh();
 setInterval(refresh,300000);
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('pageshow',refresh);
}
