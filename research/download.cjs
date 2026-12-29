const fs=require('node:fs/promises'); const path=require('node:path');
const root=path.resolve('colours-of-hope');
async function save(url,file){const r=await fetch(url);if(!r.ok)throw Error(`${r.status} ${url}`); await fs.writeFile(path.join(root,file),Buffer.from(await r.arrayBuffer()));}
(async()=>{
const items=JSON.parse(await fs.readFile(path.join(root,'research/gallery-inventory.json'),'utf8')); const jobs=items.flatMap(x=>[[x.source+'?w=1200&fit=max&auto=format&fm=webp&q=82',x.image],[x.source+'?w=480&fit=max&fm=webp&q=78',x.thumbnail]]);jobs.push(['https://colours-of-hope-website.vercel.app/logo.jpeg','assets/images/logo/logo.jpeg']);
let done=0;await Promise.all(Array.from({length:8},async()=>{while(jobs.length){const [u,f]=jobs.shift();await save(u,f);done++;if(done%40===0)console.log('Saved',done,'assets');}}));
for(const [name,url] of [['dm-sans','https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap'],['fraunces','https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,500;0,600;0,700;1,500;1,600&display=swap']]){
let css=await (await fetch(url,{headers:{'User-Agent':'Mozilla/5.0'}})).text();let i=0;for(const m of [...css.matchAll(/url\((https[^)]+)\)/g)]){const file=`assets/fonts/${name}-${i++}.woff2`;await save(m[1],file);css=css.replace(m[1],`../fonts/${name}-${i-1}.woff2`);}await fs.writeFile(path.join(root,`assets/fonts/${name}.css`),css);}
console.log('Asset download complete:',done);
})().catch(e=>{console.error(e);process.exitCode=1});
