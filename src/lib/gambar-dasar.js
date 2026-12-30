// Bentuk dasar untuk gambar perjalanan tafsir (src/lib/tilawah/). Hanya tempat dan benda, tanpa makhluk bernyawa.
// Gambar Sirah punya bentuknya sendiri yang lebih rinci, di src/lib/sirah/benda.js.
export const P=(d,f,s='')=>`<path d="${d}" fill="${f}" ${s}/>`, g='stroke="var(--garis)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
export const T=(x,y,s,i)=>`<g transform="translate(${x} ${y}) scale(${s})">${i}</g>`;
export const kurma=(x,y,s=1)=>T(x,y,s,'<g class="g-kurma">'+P('M-3 0Q0-26 2-44L7-44Q5-24 5 0Z','var(--batang)',g)+[[-26,-40,-14,-60],[-20,-56,-8,-64],[6,-72,8,-62],[30,-56,20,-64],[34,-38,24,-60]].map(a=>P(`M4-46Q${a[2]} ${a[3]} ${a[0]} ${a[1]}Q${a[2]+4} ${a[3]+12} 4-46Z`,'var(--daun)',g)).join('')+'<circle cx="1" cy="-42" r="3.5" fill="var(--emasp)"/><circle cx="8" cy="-41" r="3.5" fill="var(--emasp)"/></g>');
export const rumah=(x,y,w,h)=>`<g ${g}><rect x="${x}" y="${y-h}" width="${w}" height="${h}" fill="var(--rumah)"/><path d="M${x+w} ${y-h}l9-7v${h}l-9 7zM${x} ${y-h}l9-7h${w}l-9 7z" fill="var(--teduh)"/><path d="M${x+w/2-5} ${y}v-13q5-7 10 0v13z" fill="var(--gelap)" stroke="none"/><path d="M${x+5} ${y-h+9}h5M${x+w-10} ${y-h+9}h5"/></g>`;
export const gunung=(x,y,w,h,f='bukit')=>P(`M${x-w/2} ${y}L${x-w*.22} ${y-h*.62}L${x-w*.1} ${y-h*.55}L${x+w*.04} ${y-h}L${x+w*.2} ${y-h*.6}L${x+w*.3} ${y-h*.66}L${x+w/2} ${y}Z`,`var(--${f})`,g)+P(`M${x+w*.04} ${y-h}L${x+w*.2} ${y-h*.6}L${x+w*.3} ${y-h*.66}L${x+w/2} ${y}H${x+w*.12}L${x+w*.16} ${y-h*.38}Z`,'var(--garis)','opacity=".22"');
export const batu=(x,y,s=1)=>T(x,y,s,P('M-14 0L-10-9L0-13L10-8L15 0Z','var(--batu)',g));
export const benteng=(x,y,s=1)=>T(x,y,s,P('M-15 0L-12-46H12L15 0Z','var(--teduh)',g)+P('M-15-46v-9h7v5h5v-5h6v5h5v-5h7v9z','var(--rumah)',g)+P('M-4 0v-13q4-6 8 0v13zM-2-26h4v-9h-4z','var(--gelap)'));
export const tenda=(x,y,s,f='var(--batang)')=>T(x,y,s,P('M-30 0L-12-26L0-20L14-28L30 0Z',f,g)+P('M-5 0L0-20L7 0Z','var(--gelap)')+'<path d="M-12-26L-36 2M14-28L37 2" stroke="var(--garis)" stroke-width="1.5"/>');
export const awan=(x,y,s)=>T(x,y,s,'<path class="g-awan" d="M0 0h70q14-2 10-14t-20-8q-6-18-24-14T18-20Q-4-24-8-10T0 0Z" fill="#fffcf7"/>');
