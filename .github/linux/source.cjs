const fs=require('fs'),crypto=require('crypto');
const envelope=JSON.parse(fs.readFileSync('../../v2/latest.json'));
const body=Buffer.from(envelope.payload,'base64');
if(!crypto.verify('sha256',body,{format:'jwk',key:require('./trust.json')},Buffer.from(envelope.signature,'base64')))throw Error('Invalid release signature');
const r=JSON.parse(body);
if(r.product!=='CutRiot'||!/^\d+\.\d+\.\d+$/.test(r.version))throw Error('Invalid release');
require('node:child_process').execFileSync('curl',['-fsSL','--retry','3','https://github.com/CutRiot/cutriot-updates/releases/download/v'+r.version+'/CutRiot-Setup-'+r.version+'.exe','-o','setup.exe']);const input=fs.readFileSync('setup.exe');
if(input.length!==r.length||crypto.createHash('sha256').update(input).digest('hex').toUpperCase()!==r.sha256.toUpperCase())throw Error('Invalid installer');
fs.writeFileSync('setup.exe',input);
const pkg=require('./package.json');pkg.version=r.version+'-beta.1';
fs.writeFileSync('package.json',JSON.stringify(pkg));
fs.writeFileSync('version',r.version);


