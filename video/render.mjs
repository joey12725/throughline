// node render.mjs OUT.mp4 [fps=60] [workers=4]     full film (silent)
// node render.mjs --stills DIR t1 t2 ...           check frames
import {createRequire} from 'module';import {spawn} from 'child_process';import http from 'http';import fs from 'fs';import path from 'path';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT||'playwright'),root=import.meta.dirname;
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.woff2':'font/woff2','.webp':'image/webp'};
const srv=http.createServer((q,r)=>{const f=path.join(root,path.normalize(decodeURIComponent(q.url.split('?')[0])));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});r.end(d)})}).listen(0);
await new Promise(r=>srv.once('listening',r));const url=`http://127.0.0.1:${srv.address().port}/index.html`;
const open=async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const pg=await b.newPage({viewport:{width:1920,height:1080}});pg.on('console',m=>['error','warning'].includes(m.type())&&!/GPU stall|GL Driver/.test(m.text())&&console.log(m.text()));pg.on('pageerror',e=>console.log('ERR',e.message));await pg.goto(url);await pg.waitForFunction('window.ready',null,{timeout:60000});
 return{b,shot:async(t,q=95)=>{await pg.evaluate(t=>seek(t),t);return pg.screenshot({type:'jpeg',quality:q})}}};
const A=process.argv.slice(2);
if(A[0]==='--stills'){fs.mkdirSync(A[1],{recursive:true});const ts=A.slice(2).map(Number),n=Math.min(4,ts.length);await Promise.all(Array.from({length:n},async(_,k)=>{const o=await open();for(let i=k;i<ts.length;i+=n)fs.writeFileSync(`${A[1]}/${ts[i].toFixed(2).padStart(6,'0')}.jpg`,await o.shot(ts[i],88));await o.b.close()}))}
else{const out=A[0],fps=+(A[1]||60),n=+(A[2]||4),N=Math.round(JSON.parse(fs.readFileSync(root+'/timeline.json')).duration*fps),dir=out+'.parts';fs.mkdirSync(dir,{recursive:true});const CH=n*6,size=Math.ceil(N/CH);let next=0,done=0;const t0=Date.now();
 await Promise.all(Array.from({length:n},async()=>{let o=await open();while(next<CH){const c=next++,f=`${dir}/${String(c).padStart(3,'0')}.mp4`;if(fs.existsSync(f)){done+=size;continue}
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r',fps,'-i','-','-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-threads','1',f+'.tmp.mp4'],{stdio:['pipe','inherit','inherit']});
  for(let i=c*size;i<Math.min(N,(c+1)*size);i++){if(!ff.stdin.write(await o.shot(i/fps)))await new Promise(r=>ff.stdin.once('drain',r));if(++done%300===0)console.log(done,'/',N,((Date.now()-t0)/1000|0)+'s')}
  ff.stdin.end();await new Promise(r=>ff.on('close',r));fs.renameSync(f+'.tmp.mp4',f)}await o.b.close()}));
 fs.writeFileSync(dir+'/list.txt',Array.from({length:CH},(_,c)=>`file '${path.resolve(dir)}/${String(c).padStart(3,'0')}.mp4'`).join('\n'));
 await new Promise(r=>spawn('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',dir+'/list.txt','-c','copy',out],{stdio:'inherit'}).on('close',r))}
srv.close();
