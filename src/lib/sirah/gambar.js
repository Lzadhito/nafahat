// Gambar peta dan kepala surat Sirah. Hanya tempat dan benda, tanpa makhluk bernyawa.
// Warna memakai variabel CSS (.sirah-pudar / .sirah-warna di styles.css), jadi satu gambar dipakai dua kali.
import { lukisanKisah } from './lukisan.js'
const P=(d,f,s='')=>`<path d="${d}" fill="${f}" ${s}/>`, g='stroke="var(--garis)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const T=(x,y,s,i)=>`<g transform="translate(${x} ${y}) scale(${s})">${i}</g>`;
const kurma=(x,y,s=1)=>T(x,y,s,'<g class="g-kurma">'+P('M-3 0Q0-26 2-44L7-44Q5-24 5 0Z','var(--batang)',g)+[[-26,-40,-14,-60],[-20,-56,-8,-64],[6,-72,8,-62],[30,-56,20,-64],[34,-38,24,-60]].map(a=>P(`M4-46Q${a[2]} ${a[3]} ${a[0]} ${a[1]}Q${a[2]+4} ${a[3]+12} 4-46Z`,'var(--daun)',g)).join('')+'<circle cx="1" cy="-42" r="3.5" fill="var(--emasp)"/><circle cx="8" cy="-41" r="3.5" fill="var(--emasp)"/></g>');
const rumah=(x,y,w,h)=>`<g ${g}><rect x="${x}" y="${y-h}" width="${w}" height="${h}" fill="var(--rumah)"/><path d="M${x+w} ${y-h}l9-7v${h}l-9 7zM${x} ${y-h}l9-7h${w}l-9 7z" fill="var(--teduh)"/><path d="M${x+w/2-5} ${y}v-13q5-7 10 0v13z" fill="var(--gelap)" stroke="none"/><path d="M${x+5} ${y-h+9}h5M${x+w-10} ${y-h+9}h5"/></g>`;
const gunung=(x,y,w,h,f='bukit')=>P(`M${x-w/2} ${y}L${x-w*.22} ${y-h*.62}L${x-w*.1} ${y-h*.55}L${x+w*.04} ${y-h}L${x+w*.2} ${y-h*.6}L${x+w*.3} ${y-h*.66}L${x+w/2} ${y}Z`,`var(--${f})`,g)+P(`M${x+w*.04} ${y-h}L${x+w*.2} ${y-h*.6}L${x+w*.3} ${y-h*.66}L${x+w/2} ${y}H${x+w*.12}L${x+w*.16} ${y-h*.38}Z`,'var(--garis)','opacity=".22"');
const batu=(x,y,s=1)=>T(x,y,s,P('M-14 0L-10-9L0-13L10-8L15 0Z','var(--batu)',g));
const benteng=(x,y,s=1)=>T(x,y,s,P('M-15 0L-12-46H12L15 0Z','var(--teduh)',g)+P('M-15-46v-9h7v5h5v-5h6v5h5v-5h7v9z','var(--rumah)',g)+P('M-4 0v-13q4-6 8 0v13zM-2-26h4v-9h-4z','var(--gelap)'));
const SEGMEN=['M318 872C314 930 290 930 250 972', 'M250 972C214 1000 190 1020 186 1062', 'M186 1062C190 1116 250 1080 292 1118', 'M292 1118C310 1170 220 1140 192 1192', 'M192 1192C176 1240 240 1270 276 1262', 'M276 1262C215 1324 122 1296 112 1190C102 1040 176 900 160 800C150 745 128 705 150 650', 'M150 650C176 580 112 540 134 480C156 425 230 440 262 372', 'M262 372C286 316 230 290 200 262C176 238 180 212 196 178']
const jalan=SEGMEN[0]+SEGMEN.slice(1).map(s=>s.slice(s.indexOf('C'))).join('');
const ombak=[[14,150],[30,260],[10,350],[26,470],[12,580],[34,700],[14,800],[30,930],[12,1040],[28,1170],[14,1290]].map(([x,y])=>`<path d="M${x} ${y}q6-6 12 0t12 0" fill="none" stroke="var(--ombak)" stroke-width="2.5" stroke-linecap="round"/>`).join('');
const isiPeta=`<rect width="400" height="1400" fill="var(--pasir)"/>`
+P('M400 60Q300 90 250 60T90 80V0H400Z','var(--pasir2)')+P('M400 520Q300 470 240 540T190 700Q260 760 400 720Z','var(--pasir2)')+P('M400 860Q280 830 210 900T160 1100Q200 1240 400 1230Z','var(--pasir2)')
+P('M-10 -10H58Q84 60 66 130T84 270Q104 340 76 410T70 540Q92 610 68 690T84 830Q104 900 70 980T62 1120Q86 1190 68 1260T60 1410H-10Z','var(--laut)','stroke="var(--ombak)" stroke-width="7"')+ombak
+gunung(330,250,150,88)+gunung(360,330,120,70,'bukit2')+gunung(330,500,170,120)+gunung(255,560,120,72,'bukit2')+gunung(350,600,130,80,'bukit2')+gunung(290,745,190,120)+gunung(365,800,120,90,'bukit2')+gunung(255,860,110,56)+gunung(380,960,100,60)+gunung(180,1372,120,48,'bukit2')
/* Madinah */
+batu(105,215)+batu(128,232,1.2)+batu(292,205,1.1)+batu(318,190)+batu(338,380,1.2)+batu(196,400,.9)+batu(172,388,1.1)
+rumah(112,140,34,30)+rumah(240,128,38,32)+rumah(150,112,32,26)+benteng(306,150,1)+benteng(98,122,.8)+kurma(212,96,.8)+kurma(312,100,.9)+kurma(134,104,.7)+kurma(330,152,.8)+kurma(80,170,.75)+kurma(262,176,.8)
/* Quba */
+rumah(308,372,36,28)+kurma(300,350,.8)+kurma(358,374,.85)+kurma(216,350,.7)+kurma(340,340,.6)
/* pesisir: jejak kaki kuda dan debu */
+[[290,655],[268,660],[247,654],[226,660],[207,654]].map(([x,y])=>`<path d="M${x+5} ${y-4}q-10-2-10 4t10 4" fill="none" stroke="var(--garis)" stroke-width="3" stroke-linecap="round"/>`).join('')
+kurma(98,760,.6)+kurma(118,890,.6)+batu(218,800,.8)
/* Makkah */
+gunung(300,920,120,60,'bukit2')+rumah(150,960,36,30)+rumah(280,966,38,34)+rumah(172,922,32,26)+rumah(270,920,30,24)+rumah(158,1012,32,26)+rumah(306,1022,34,28)
+`<g ${g}><rect x="216" y="902" width="36" height="38" fill="var(--gelap)"/><path d="M252 902l9-7v38l-9 7zM216 902l9-7h36l-9 7z" fill="var(--garis)"/><path d="M216 912h36l9-7" fill="none" stroke="var(--emasp)" stroke-width="3"/></g>`
/* Tsaur */
+T(0,112,1,gunung(322,1180,170,140)+P('M318 1132q4-26 24-24q20 4 18 28q-20 6-42-4z','var(--gelap)',g)+batu(232,1206,.8)+batu(374,1200,.9))+rumah(248,1128,38,32)+rumah(134,1112,30,26);
const kompas=`<svg viewBox="0 0 400 1400" aria-hidden="true"><g transform="translate(362 40)"><circle r="21" fill="#fffcf7" stroke="#78513d" stroke-width="1.5"/><path d="M0-15L5 0H-5Z" fill="#a94236"/><path d="M0 15L5 0H-5Z" fill="#d8c8b1"/></g><text x="362" y="78" text-anchor="middle" font-weight="800" font-size="13" fill="#78513d">Utara</text></svg>`;
/** Dunia satu peta beserta jalannya yang belum ditempuh. Digambar pudar di halaman, dan berwarna di kanvas (kanvas.js). */
const lukis=(isi,jalur,tinggi)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 ${tinggi}" aria-hidden="true">${isi}
<path d="${jalur}" fill="none" stroke="#fffcf7" stroke-width="15" stroke-linecap="round" opacity=".92"/>
<path d="${jalur}" fill="none" stroke="#b9a68d" stroke-width="3" stroke-dasharray="1 10" stroke-linecap="round"/></svg>`;
/** Pena yang berjalan di ujung tinta; ujungnya di titik (0, 0). */
export const PENA='<svg viewBox="0 0 50 50" width="50" height="50" aria-hidden="true"><g transform="translate(1 49)"><path d="M0 0L7-17L17-7Z" fill="#d9a95b" stroke="#4a3327" stroke-width="2" stroke-linejoin="round"/><path d="M7-17L38-48L48-38L17-7Z" fill="#a94236" stroke="#4a3327" stroke-width="2" stroke-linejoin="round"/></g></svg>';

/* Pemandangan di kepala surat */
const bingkai=(langit,i,dasar='var(--pasir2)')=>`<svg class="sirah-gambar sirah-warna" viewBox="0 0 400 274" aria-hidden="true"><rect width="400" height="274" fill="${langit}"/>${i}<rect y="249" width="400" height="25" fill="${dasar}"/></svg>`;
const bintang=[[40,40],[90,70],[130,28],[200,52],[250,24],[300,80],[60,110],[170,95],[345,130]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3?1.8:3}" fill="#fff3d6" class="g-bintang"/>`).join('');
const awan=(x,y,s)=>T(x,y,s,'<path class="g-awan" d="M0 0h70q14-2 10-14t-20-8q-6-18-24-14T18-20Q-4-24-8-10T0 0Z" fill="#fffcf7"/>');
/** Satu gambar per surat Hijrah, urut. */
const PEMANDANGAN=[
()=>bingkai('#eab98a','<circle cx="206" cy="150" r="46" fill="#fff3d6"/>'+gunung(80,176,240,90,'bukit2')+gunung(330,176,220,80)+P('M0 170Q200 156 400 172V250H0Z','var(--pasir2)')+P('M196 164Q212 190 180 206T190 250H262Q250 226 226 206T208 164Z','#fbf1de','opacity=".8"')+rumah(20,196,78,66)+rumah(112,184,50,44)+rumah(300,198,76,68)+rumah(244,184,42,38)+`<g ${g}><path d="M48 196l18-26v26zM330 198l18-26v26z" fill="var(--batang)"/></g>`+kurma(284,206,1.1)+[[206,240],[218,226],[202,214],[212,202],[204,192]].map(([x,y],i)=>`<ellipse cx="${x}" cy="${y}" rx="${5-i*.7}" ry="${3-i*.4}" fill="#8a6146"/>`).join('')),
()=>bingkai('#f6e2bd','<circle cx="70" cy="62" r="30" fill="#fff3d6"/>'+gunung(80,180,220,84,'bukit2')+gunung(340,180,220,96)+P('M0 178Q200 164 400 180V250H0Z','var(--pasir2)')+`<g ${g}><rect x="22" y="150" width="58" height="60" fill="var(--gelap)"/><path d="M80 150l14-10v60l-14 10zM22 150l14-10h58l-14 10z" fill="var(--garis)"/><path d="M22 166h58l14-10" fill="none" stroke="var(--emasp)" stroke-width="4"/><path d="M128 216V104h212v112z" fill="var(--rumah)"/><path d="M340 104l22-14v112l-22 14zM128 104l22-14h212l-22 14z" fill="var(--teduh)"/>${[146,210,274].map(x=>`<path d="M${x} 216v-56q24-34 48 0v56z" fill="var(--gelap)"/>`).join('')}<path d="M128 124h212" stroke-width="3"/></g>`+P('M146 216h176l26 34H116Z','#8a6146','opacity=".25"')+kurma(108,222,1.3)+kurma(378,218,1.4)),
()=>bingkai('#2f4c69','<circle cx="322" cy="50" r="24" fill="#fff3d6"/><circle cx="332" cy="44" r="21" fill="#2f4c69"/>'+bintang+P('M0 186L60 130L120 168L200 120L290 170L350 134L400 172V250H0Z','#58463f')+P('M0 196Q200 182 400 198V250H0Z','#6f5a55')+`<g ${g}><path d="M112 214V96h176v118z" fill="#d9c4a4"/><path d="M288 96l22-14v118l-22 14zM112 96l22-14h176l-22 14z" fill="#a98f70"/><path d="M170 214v-66q30-32 60 0v66z" fill="var(--batang)"/><path d="M200 132v82M170 176h60"/><circle cx="208" cy="184" r="3" fill="var(--emasp)"/><path d="M130 122h16v18h-16zM254 122h16v18h-16z" fill="#231a17"/></g>`+[34,62,90,310,338,366].map(x=>`<g ${g}><path d="M${x-2} 238v-58l2-9 2 9v58z" fill="#cfdfec"/><path d="M${x-9} 196h18" stroke-width="4"/></g>`).join(''),'#463733'),
()=>bingkai('#2f4c69','<circle cx="322" cy="50" r="24" fill="#fff3d6"/><circle cx="332" cy="44" r="21" fill="#2f4c69"/>'+bintang+P('M0 186L60 130L120 168L200 120L290 170L350 134L400 172V250H0Z','#58463f')+P('M0 196Q200 182 400 198V250H0Z','#6f5a55')+`<g ${g}><path d="M112 214V96h176v118z" fill="#d9c4a4"/><path d="M288 96l22-14v118l-22 14zM112 96l22-14h176l-22 14z" fill="#a98f70"/><path d="M170 214v-66q30-32 60 0v66z" fill="#e6b05c"/><path d="M170 214v-66q8-9 16-14v80z" fill="var(--batang)"/><path d="M130 122h16v18h-16zM254 122h16v18h-16z" fill="#231a17"/></g>`+P('M170 214h60l44 36H126Z','#e6b05c','opacity=".45"')+[[204,244],[216,234],[202,226]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="5" ry="3" fill="#231a17"/>`).join(''),'#463733'),
()=>bingkai('#2f4c69','<circle cx="322" cy="50" r="24" fill="#fff3d6"/><circle cx="332" cy="44" r="21" fill="#2f4c69"/>'+bintang+P('M60 250V200L120 150L150 160L214 78L252 56L290 96L330 88L400 170V250Z','#6f5a55')+P('M252 56L290 96L330 88L400 170V250H300L278 150Z','#58463f')+P('M0 250V214Q160 190 400 222V250Z','#463733')+'<path d="M40 250Q110 226 176 214T236 176T238 132T252 96" fill="none" stroke="#c9a679" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 13"/>'+P('M240 98q2-18 14-18t14 18z','#231a17')+[[96,236],[150,240],[330,232]].map(([x,y])=>P(`M${x-14} ${y}l5-12l10-5l12 6l4 11z`,'#372b28')).join(''),'#463733'),
()=>bingkai('#2f4c69','<circle cx="322" cy="50" r="24" fill="#fff3d6"/><circle cx="332" cy="44" r="21" fill="#2f4c69"/>'+bintang+P('M0 250V170L50 118L84 134L140 62L186 34L226 66L262 60L330 128L360 122L400 160V250Z','#6f5a55')+P('M186 34L226 66L262 60L330 128L360 122L400 160V250H250L230 150Z','#58463f')+P('M118 226Q112 138 178 124Q250 118 262 226Q190 240 118 226Z','#231a17')+P('M140 226Q140 160 186 152Q234 154 240 226Q190 236 140 226Z','#8a5a2f')+P('M160 226Q160 180 190 176Q220 180 222 226Q190 234 160 226Z','#e6b05c')+P('M0 250V222Q190 246 400 218V250Z','#463733')+`<g stroke="#231a17" stroke-width="2"><path d="M172 214h36q-2 18-18 18t-18-18z" fill="#fbf1de"/><ellipse cx="190" cy="214" rx="18" ry="5" fill="#fffcf7"/></g>`+[[60,216],[82,224],[300,222],[324,214]].map(a=>P(`M${a[0]-14} ${a[1]+10}l5-12l10-5l12 6l4 11z`,'#372b28')).join(''),'#463733'),
()=>bingkai('#cfdfec',awan(40,64,.8)+'<circle cx="330" cy="56" r="26" fill="#f8dfac"/>'+P('M0 112H400V160H0Z','var(--laut)')+[[30,130],[110,142],[250,128],[330,144]].map(([x,y])=>`<path class="g-ombak" d="M${x} ${y}q8-7 16 0t16 0" fill="none" stroke="#fffcf7" stroke-width="2.5" stroke-linecap="round"/>`).join('')+P('M0 158Q120 138 230 156T400 146V250H0Z','var(--pasir)')+P('M0 206Q160 180 400 214V250H0Z','var(--pasir2)')
 +[[384,186],[350,196],[316,188],[282,198],[250,190]].map(([x,y])=>`<path d="M${x+9} ${y-6}q-18-3-18 6t18 6" fill="none" stroke="#6b4735" stroke-width="5" stroke-linecap="round"/>`).join('')
 +P('M176 186q-34-14-20-44q-30-20-4-48q-10-34 26-44q38-6 40 30q30 18 8 46q18 34-14 60z','#e3c99c','opacity=".9"')+P('M184 182q-20-18-8-40q-18-22 4-42q0-22 18-22q20 4 14 26q18 18 2 38q10 24-8 40z','#f7e8cb')+'<ellipse cx="194" cy="190" rx="44" ry="11" fill="#6b4735"/><ellipse cx="194" cy="193" rx="34" ry="7" fill="#3b2a22"/>'
 +`<g transform="rotate(-9 82 208)" ${g}><path d="M36 180q46-8 92 0q-5 28 1 56q-48 7-94 0q6-28 1-56z" fill="#c98f5c"/><path d="M52 196h60M52 208h54M52 220h34" stroke="#4a3327" stroke-width="3"/></g>`),
()=>bingkai('#f3dfb8','<circle cx="84" cy="54" r="28" fill="#fff3d6"/>'+gunung(330,170,260,70)+P('M0 166Q200 150 400 168V250H0Z','var(--pasir)')
 +'<g fill="#fffcf7" stroke="#bfae95" stroke-width="1.5"><path d="M52 164q6-26 12 0zM74 166q7-32 14 0zM98 164q6-24 12 0z"/></g><g fill="none" stroke="#fffcf7" stroke-width="4" stroke-linecap="round"><path d="M24 172q12-6 24 0t24 0t24 0t24 0"/><path d="M40 182q12-6 24 0t24 0t24 0"/></g>'
 +benteng(292,212,2.5)+kurma(222,204,1.5)+kurma(372,214,1.7)+P('M0 250V220L30 200L62 212L92 196L130 218L168 208L204 226L250 212L300 230L350 214L400 224V250Z','#5b4a43',g)+P('M30 200L62 212L50 232ZM92 196L130 218L100 230ZM168 208L204 226L180 236ZM250 212L300 230L262 238Z','#7a665c'),'#5b4a43'),
()=>bingkai('#cfdfec',awan(36,58,.8)+'<circle cx="338" cy="52" r="26" fill="#f8dfac"/>'+gunung(210,176,420,60,'bukit2')+P('M0 172Q200 158 400 174V250H0Z','var(--pasir)')+rumah(22,196,76,62)+rumah(286,194,80,66)+rumah(116,182,44,36)+rumah(232,182,42,34)+kurma(112,200,1.4)+kurma(276,200,1.3)+kurma(384,206,1.7)+P('M0 214Q200 198 400 216V250H0Z','var(--pasir2)')+`<g ${g}><path d="M128 240l24-26h112l24 26z" fill="#fbf1de"/></g>`+[[158,232],[176,224],[194,233],[212,223],[230,232],[248,225],[262,234],[204,228],[168,236]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="5" ry="3.4" fill="#78402a"/>`).join(''))
];

/* ---- Perjalanan selain Hijrah: jalan urutan peristiwa, dengan satu tengara di setiap pemberhentian ---- */
const kabah=`<g ${g}><rect x="-22" y="-46" width="44" height="46" fill="#3b2a22"/><path d="M22-46l11-8v46l-11 8zM-22-46l11-8h44l-11 8z" fill="#5b4a43"/><path d="M-22-33h44l11-8" fill="none" stroke="#d9a95b" stroke-width="4"/><path d="M4 0v-20h11v20z" fill="#d9a95b"/></g>`;
const tenda=(x,y,s,f='var(--batang)')=>T(x,y,s,P('M-30 0L-12-26L0-20L14-28L30 0Z',f,g)+P('M-5 0L0-20L7 0Z','var(--gelap)')+'<path d="M-12-26L-36 2M14-28L37 2" stroke="var(--garis)" stroke-width="1.5"/>');
const kapal=(x,y,s)=>T(x,y,s,'<g class="g-kapal">'+P('M-34-10H34Q28 8 14 8H-16Q-30 6-34-10Z','var(--batang)',g)+'<path d="M0-10V-62" stroke="var(--garis)" stroke-width="3"/>'+P('M3-60Q34-44 30-16H3ZM-3-54Q-26-40-24-16H-3Z','#fffcf7',g)+'</g>');
const lengkung=(x,w,h)=>`<path d="M${x-w/2} 0v-${h}q${w/2}-${w*.7} ${w} 0v${h}z" fill="var(--gelap)"/>`;
/** Tengara: gambar kecil berpusat di alasnya, kira-kira 120 lebar dan 80 tinggi. */
const TENGARA={
padang:()=>tenda(-14,0,1.15)+tenda(34,-6,.8,'var(--teduh)')+kurma(-52,2,.9)+batu(58,2,.8),
lembah:()=>gunung(-34,0,90,70,'bukit2')+gunung(40,0,90,58)+P('M-26 6Q0-8 26 6Q0 16-26 6Z','#7d9ab5',g)+batu(-30,8,.7)+batu(30,9,.6)+kurma(46,4,.6),
kabah:()=>rumah(-64,-4,28,24)+rumah(42,-6,28,22)+T(0,0,1,kabah),
pasar:()=>[[-40,'#a94236'],[4,'#5a758f']].map(([x,f])=>`<g ${g}><path d="M${x} 0v-34M${x+36} 0v-34" stroke-width="3"/><rect x="${x}" y="-14" width="36" height="14" fill="var(--batang)"/><path d="M${x-5}-34l7-12h32l7 12z" fill="${f}"/></g><circle cx="${x+10}" cy="-18" r="4" fill="var(--daun)"/><circle cx="${x+19}" cy="-18" r="4" fill="#d9a95b"/><circle cx="${x+28}" cy="-18" r="4" fill="var(--daun)"/>`).join('')+rumah(-76,-2,26,30)+kurma(60,0,.9),
rumah:()=>rumah(-58,0,40,38)+rumah(-10,2,48,46)+rumah(48,-2,24,24)+kurma(-66,4,.8),
malam:()=>gunung(-30,-2,100,64,'bukit2')+gunung(40,-2,90,50)+tenda(-24,4,.8)+tenda(26,6,.7,'var(--teduh)')+P('M-4 8Q0-6 3-12Q8-4 7 8Z','#d9a95b','class="g-api"'),
gua:()=>gunung(0,4,150,104)+P('M-14-22q2-24 18-22q18 2 16 22q-18 6-34 0z','var(--gelap)',g)+batu(-52,6,.9)+batu(56,6,.7),
bukit:()=>gunung(-6,0,130,58)+rumah(34,4,30,26)+rumah(-66,4,28,24)+batu(4,6,.8),
laut:()=>P('M-72-14Q-40-26 0-18T72-16V10Q30 20-10 12T-72 10Z','var(--laut)','stroke="var(--ombak)" stroke-width="4"')+kapal(-22,-2,.9)+kapal(34,-8,.62)+'<path d="M-60 6q6-6 12 0t12 0M24 8q6-6 12 0t12 0" fill="none" stroke="var(--ombak)" stroke-width="2.5" stroke-linecap="round"/>',
istana:()=>`<g ${g}><rect x="-52" y="-52" width="104" height="52" fill="var(--rumah)"/><path d="M-58-52h116l-8-10h-100z" fill="var(--teduh)"/><rect x="-18" y="-80" width="36" height="20" fill="var(--rumah)"/><path d="M-23-80h46l-8-9h-30z" fill="var(--teduh)"/></g>`+lengkung(0,24,26)+lengkung(-34,16,22)+lengkung(34,16,22)+kurma(-68,4,.9)+kurma(70,2,.8),
celah:()=>P('M-76 4L-62-72L-34-88L-14-40L-8 4Z','var(--bukit2)',g)+P('M8 4L16-46L40-92L64-70L78 4Z','var(--bukit)',g)+tenda(0,6,.55)+batu(-24,8,.7),
kebun:()=>`<g ${g}><path d="M-52 0v-44M-14 0v-44M24 0v-44M60 0v-44" stroke="var(--batang)" stroke-width="5"/><path d="M-60-44H68" stroke="var(--batang)" stroke-width="6"/></g>`+P('M-64-42Q-50-66-30-52Q-14-70 6-54Q26-70 40-52Q60-64 70-42Q30-30-64-42Z','var(--daun)',g)+[[-34,-30],[6,-28],[42,-30]].map(([x,y])=>[[0,0],[6,0],[-6,0],[3,6],[-3,6],[0,12]].map(([a,b])=>`<circle cx="${x+a}" cy="${y+b}" r="4" fill="#6b4a78"/>`).join('')).join(''),
gunung:()=>gunung(-40,4,110,96,'bukit2')+gunung(42,4,106,88),
aqsa:()=>`<g ${g}><path d="M-74 0v-34h148v34z" fill="var(--teduh)"/>${[-74,-54,-34,-14,6,26,46].map(x=>`<path d="M${x+2}-34v-8h12v8z" fill="var(--teduh)"/>`).join('')}<path d="M-38-34v-30h76v30z" fill="var(--rumah)"/><path d="M-44-64h88l-14-18h-60z" fill="var(--bukit)"/></g>`+lengkung(0,20,18)+lengkung(-50,14,14)+lengkung(50,14,14)+[-24,0,24].map(x=>`<path d="M${x-5}-40v-10q5-7 10 0v10z" fill="var(--gelap)"/>`).join(''),
langit:()=>P('M-74-10Q-60-40-34-28Q-20-54 6-36Q34-50 44-24Q70-26 72-4Q0 10-74-10Z','#fffcf7','stroke="var(--ombak)" stroke-width="3"')+[[-44,-62,7],[-6,-78,9],[36,-64,7],[62,-46,5],[-66,-42,5]].map(([x,y,r])=>P(`M${x} ${y-r}L${x+r*.3} ${y-r*.3}L${x+r} ${y}L${x+r*.3} ${y+r*.3}L${x} ${y+r}L${x-r*.3} ${y+r*.3}L${x-r} ${y}L${x-r*.3} ${y-r*.3}Z`,'#d9a95b')).join(''),
tenda:()=>gunung(10,-6,150,56,'bukit2')+[[-48,2,.85,'#fbf1de'],[2,-2,.8,'var(--teduh)'],[46,4,.9,'#fbf1de'],[-16,12,.95,'#fbf1de']].map(a=>tenda(...a)).join(''),
masjid:()=>kurma(-66,2,.95)+`<g ${g}><path d="M-50 0v-40h100v40z" fill="var(--rumah)"/><path d="M50-40l12-8v40l-12 8zM-50-40l12-8h100l-12 8z" fill="var(--teduh)"/><path d="M-44-40v-14M-20-40v-14M4-40v-14M28-40v-14" stroke="var(--batang)" stroke-width="4"/><path d="M-54-54q28-8 50-2t44-2l10 6q-26 6-50 2t-54 2z" fill="var(--daun)"/><path d="M-50-20h38M14-20h36M-32-40v20M32-40v20M-22-20v20M24-20v20" stroke-width="1.2"/></g>`+`<path d="M-9 0v-24q9-9 18 0v24z" fill="var(--gelap)"/>`+kurma(74,4,.8),
surat:()=>`<g ${g}><path d="M-44 2q-6-40 0-78q44-8 88 0q-6 38 0 78q-44 8-88 0z" fill="#e3c99c"/><path d="M-28-58h56M-28-44h50M-28-30h56M-28-16h34" stroke="#4a3327" stroke-width="3" fill="none"/><circle cx="26" cy="-10" r="9" fill="#a94236"/></g>`+batu(-60,4,.8)+batu(60,4,.7),
medan:()=>gunung(14,-6,160,50,'bukit2')+[[-52,'#fffcf7'],[-30,'#fffcf7'],[34,'#3b2a22'],[58,'#3b2a22']].map(([x,f])=>`<path d="M${x} 4v-62" stroke="var(--garis)" stroke-width="3" stroke-linecap="round"/>`+P(`M${x}-58h${x<0?18:-18}l-5 7l5 7h${x<0?-18:18}z`,f,g)).join('')+batu(0,6,.8)+batu(14,10,.6),
sumur:()=>`<g ${g}><path d="M-34 4v-22h68v22q-34 14-68 0z" fill="var(--batu)"/><ellipse cx="0" cy="-18" rx="34" ry="9" fill="#7d9ab5"/><path d="M-28-16v-46M28-16v-46M-34-62h68" stroke="var(--batang)" stroke-width="5"/><path d="M0-62v30" stroke-width="2"/><path d="M-8-34h16l-3 13h-10z" fill="var(--batang)"/></g>`+kurma(-62,2,.9)+batu(56,4,.9),
parit:()=>benteng(-58,-14,.8)+rumah(-36,-16,30,26)+rumah(8,-18,28,24)+kurma(56,-12,.8)+P('M-78-4Q-30-14 10-6T78-10V8Q30 16-10 8T-78 12Z','var(--gelap)',g)+P('M-78-6Q-30-20 10-10T78-14L78-8Q30-2 10-4T-78 0Z','var(--bukit)',g)+batu(-30,14,.6)+batu(28,16,.7),
hisn:()=>gunung(0,4,150,52)+benteng(-34,-22,1)+benteng(30,-26,1.15)+rumah(-14,-24,28,24)+kurma(-68,6,.8)+kurma(66,6,.85),
yatsrib:()=>benteng(48,0,1.1)+rumah(-56,0,38,32)+rumah(-8,2,34,28)+[[-64,4,1],[-14,0,1.15],[34,4,.9],[74,4,1]].map(a=>kurma(...a)).join(''),
};

/** Peta satu perjalanan: SVG, ruas jalan antarsurat, titik pemberhentian, dan tinggi kotaknya. */
export function petaSirah(id,surat){
  if(id==='hijrah')return{svg:lukis(isiPeta,jalan,1400),jalur:jalan,hias:kompas,tulisan:{teks:'Laut Merah',x:40,y:640},segmen:SEGMEN,titik:surat.map(({x,y})=>({x,y})),tinggi:1400};
  const JARAK=176,tinggi=surat.length*JARAK+70;
  const titik=surat.map((_,i)=>({x:i%2?282:112,y:110+i*JARAK}));
  const segmen=titik.slice(1).map((b,i)=>{const a=titik[i];return`M${a.x} ${a.y}C${a.x} ${a.y+110} ${b.x} ${b.y-110} ${b.x} ${b.y}`});
  const jalur=segmen.map((s,i)=>i?s.slice(s.indexOf('C')):s).join('');
  const isi=`<rect width="400" height="${tinggi}" fill="var(--pasir)"/>`
    +titik.map((t,i)=>P(i%2?`M0 ${t.y-60}Q120 ${t.y-110} 210 ${t.y-20}T0 ${t.y+90}Z`:`M400 ${t.y-60}Q280 ${t.y-110} 190 ${t.y-20}T400 ${t.y+90}Z`,'var(--pasir2)')).join('')
    +titik.map((t,i)=>T(i%2?98:302,t.y+34,1.08,TENGARA[surat[i].gambar]())).join('')
    +titik.slice(1).map((t,i)=>i%2?kurma(376,t.y-62,.6)+batu(352,t.y-60,.7):batu(24,t.y-62,.8)+batu(46,t.y-56,.5)).join('');
  return{svg:lukis(isi,jalur,tinggi),jalur,segmen,titik,tinggi};
}

const LANGIT_SIANG=['#cfdfec','#eab98a','#f6e2bd'];
const GELAP=new Set(['malam','gua','langit','aqsa']);
/** Apakah gambar kepala surat itu sudah berlangit malam. */
export const gelap=(id,no,kunci)=>id==='hijrah'?no>=3&&no<=6:GELAP.has(kunci);
/** Gambar kepala satu surat: lukisan bila kisahnya punya (lukisan.js), selain itu tengaranya diperbesar, siang atau malam. */
export function pemandangan(id,no,kunci){
  const l=lukisanKisah(id,no);
  if(l)return`<svg class="sirah-lukisan${l.malam?' malam':''}" viewBox="0 0 400 274" aria-hidden="true"><image href="${l.src}" width="400" height="274" preserveAspectRatio="xMidYMid slice"/>${l.malam?'<rect width="400" height="274"/>':''}</svg>`;
  if(id==='hijrah')return PEMANDANGAN[no-1]();
  const malam=GELAP.has(kunci),atas=kunci==='langit';
  const langit=malam?'#2f4c69':LANGIT_SIANG[no%3];
  const benda=malam?'<circle cx="322" cy="50" r="24" fill="#fff3d6"/><circle cx="332" cy="44" r="21" fill="#2f4c69"/>'+bintang:`<circle cx="${no%2?330:72}" cy="56" r="28" fill="#fff3d6"/>`+(no%3?'':awan(no%2?40:250,64,.8));
  if(kunci==='laut')return bingkai(langit,benda+P('M0 172L70 140L140 172L190 154L240 172L330 134L400 170V190H0Z','var(--bukit)','opacity=".55"')+P('M0 174Q100 166 200 174T400 172V250H0Z','var(--laut)')+kapal(150,200,1.7)+kapal(270,188,1.1)+'<path class="g-ombak" d="M30 200q10-9 20 0t20 0M310 206q10-9 20 0t20 0M200 226q10-9 20 0t20 0M70 232q10-9 20 0t20 0" fill="none" stroke="var(--ombak)" stroke-width="4" stroke-linecap="round"/>','#7d9ab5');
  const jauh=atas?'':P(`M0 178L60 ${no%2?128:146}L130 170L210 ${no%2?140:122}L290 172L350 136L400 170V250H0Z`,malam?'#58463f':'var(--bukit)',malam?'':'opacity=".55"');
  const tanah=atas?P('M0 226Q60 196 120 220T250 214T400 222V250H0Z','#7d9ab5'):P('M0 184Q200 166 400 186V250H0Z',malam?'#8a6c5c':'var(--pasir)')+P('M0 222Q180 204 400 226V250H0Z',malam?'#6f5a55':'var(--pasir2)');
  return bingkai(langit,benda+jauh+tanah+T(200,atas?206:208,atas?2.1:1.75,TENGARA[kunci]()),atas?'#7d9ab5':malam?'#6f5a55':undefined);
}

/* Bagian yang dipakai juga oleh gambar perjalanan tafsir (src/lib/tilawah/gambar.js) */
export { awan, batu, benteng, g, gunung, kurma, P, rumah, T, tenda };
