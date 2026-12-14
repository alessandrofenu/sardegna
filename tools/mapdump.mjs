// Usage: node tools/mapdump.mjs out.png  -> renders the generated world (1 tile = 3 px) and prints worldgen stats
import { generateWorld } from '../js/world/worldgen.js';
import { TILE_INFO } from '../js/world/tiles.js';
import zlib from 'zlib'; import fs from 'fs';
const w = generateWorld();
console.log('size', w.W, w.H, 'gen ms', w.genMs, 'structures', w.structures.length, 'routes', w.routes.length);
console.log(w.log.join('\n'));
const S = 3, Wp = w.W*S, Hp = w.H*S;
const buf = Buffer.alloc((Wp*3+1)*Hp);
const hex = h => [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const cols = TILE_INFO.map(t=>hex(t.map));
for (let y=0;y<Hp;y++){ buf[y*(Wp*3+1)]=0; for(let x=0;x<Wp;x++){ const i=w.idx((x/S)|0,(y/S)|0); let c=cols[w.tiles[i]].slice(); if(w.obj[i]&&w.obj[i]!==7) c=c.map(v=>v*0.75|0); if(w.structAt[i]>=0) c=[200,40,40]; const o=y*(Wp*3+1)+1+x*3; buf[o]=c[0];buf[o+1]=c[1];buf[o+2]=c[2]; } }
const crc=(b)=>{let c,crc=0xffffffff;for(let n=0;n<b.length;n++){c=(crc^b[n])&0xff;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;crc=(crc>>>8)^c;}return (crc^0xffffffff)>>>0;};
const chunk=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c]);};
const ih=Buffer.alloc(13);ih.writeUInt32BE(Wp,0);ih.writeUInt32BE(Hp,4);ih[8]=8;ih[9]=2;
fs.writeFileSync(process.argv[2], Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(buf)),chunk('IEND',Buffer.alloc(0))]));
