import {mkdirSync,copyFileSync,readdirSync} from 'node:fs';
mkdirSync('public/assets',{recursive:true});
for(const name of readdirSync('.')) if(name.endsWith('.png')) copyFileSync(name,'public/assets/'+name);
copyFileSync('film.mp4','public/film.mp4');
