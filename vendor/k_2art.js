/* ===== 課本活化：紙藝風美術（故事角色 K_PPL／kPerson、學者圓形頭像 K_SCH／kScholar、故事小劇場橫幅 kStage）。純函式回傳 SVG 字串，不碰 DOM；沿用 h3Cut／H3G0 的剪紙四層 ===== */
const [K_PPL,K_SCH,K_BG]=(()=>{
const INK='#4a3a38',N='#4d4759',I='#fffaf0',C='#fbf0d9',R='#dd8670',Y='#f3cd6e',B='#97c2e3',G='#8dba95',P='#f0a8b0',E='#9a6642',W='#e6bd8c';
const mir=s=>`<g transform="matrix(-1 0 0 1 64 0)">${s}</g>`;
const L=(d,c,w)=>`<path d="${d}" stroke="${c||INK}" stroke-opacity="1" stroke-width="${w||1.5}"/>`;
const ln=(d,c,w)=>`<path d="${d}" stroke-width="${w}"/><path d="${d}" stroke="${c}" stroke-opacity="1" stroke-width="${(w-2.4).toFixed(1)}"/>`;
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c||INK}" stroke="none"/>`;
const hand=(x,y,sk)=>`<circle cx="${x}" cy="${y}" r="3.5" fill="${sk}"/>`;
/* 手臂（觀者右側；左側用 mir 翻）：[袖子路徑, 手x, 手y] */
const ARM={up:['M46 61Q57.5 67 55.5 52.5',55.5,48.5],chin:['M46.5 62Q56 78 42.5 53',41,49.2],cheer:['M46 60Q54.5 57 57 44.5',57.5,40.5],
 chest:['M47 62Q52.5 75 38.5 68',35.5,66.5],cheek:['M47 62Q59 65 50.5 47.5',48,43],head:['M46 60Q62 53 53 31',50.5,26.5],wave:['M46.5 62Q55 69 52 58.5',51.6,54.5],hold:['M47 62Q51 73 42 71',39.5,70]};
const arm=(k,c,sk,ex)=>{const a=ARM[k];return ln(a[0],c,8.6)+hand(a[1],a[2],sk)+(ex||'')};
const finger=sk=>ln('M55.8 46.5V41.2',sk,4.4);
const TOR='M12 80Q11.5 58.5 23.5 54L28 52H36L40.5 54Q52.5 58.5 52 80Z';
const HD=s=>`<g transform="translate(0 4.5)">${s}</g>`;
const neck=sk=>`<path d="M28 40H36V52.5Q36 56.4 32 56.4Q28 56.4 28 52.5Z" fill="${sk}"/>`;
const head=sk=>`<circle cx="18" cy="30.5" r="2.8" fill="${sk}"/><circle cx="46" cy="30.5" r="2.8" fill="${sk}"/><ellipse cx="32" cy="28" rx="14" ry="13.5" fill="${sk}"/>`;
const blush=o=>`<g stroke="none" fill="#ee8f8f" fill-opacity="${o}"><ellipse cx="22.6" cy="34" rx="2.9" ry="1.9"/><ellipse cx="41.4" cy="34" rx="2.9" ry="1.9"/></g>`;
const sweat=`<path d="M48.6 14.5Q52.2 19.8 48.6 21.6Q45 19.8 48.6 14.5Z" fill="#a6d4ec"/>`;
const dots=`<circle cx="11.5" cy="17" r="1.7" fill="${I}"/><circle cx="7.5" cy="10.5" r="2.7" fill="${I}"/>`;
const spark=(x,y,s)=>`<path d="M${x} ${y-s}Q${x} ${y} ${x+s} ${y}Q${x} ${y} ${x} ${y+s}Q${x} ${y} ${x-s} ${y}Q${x} ${y} ${x} ${y-s}Z" fill="${Y}"/>`;
/* 臉：o.y 下移量、o.brow 眉色（0 不畫）、o.shy 害羞版（小嘴）、o.grin 大嘴版、o.nomouth */
const face=(p,o)=>{o=o||{};const bc=o.brow===0?null:(o.brow||INK),bw=o.bw||1.5;let ey,br='',mo;
 if(p==='happy'){ey=L('M23.2 30.2Q26 26.8 28.8 30.2',INK,1.7)+L('M35.2 30.2Q38 26.8 40.8 30.2',INK,1.7);
  if(bc)br=L('M23.4 24.4Q26 22.8 28.6 24.2',bc,bw)+L('M35.4 24.2Q38 22.8 40.6 24.4',bc,bw);
  mo=o.shy?L('M28.8 35.2Q32 38.4 35.2 35.2',INK,1.6):`<path d="M27 33.8Q32 35.2 37 33.8Q36.6 ${o.grin?40.6:39.8} 32 ${o.grin?40.6:39.8}Q27.4 ${o.grin?40.6:39.8} 27 33.8Z" fill="#c8605c" stroke-width="1"/><path d="M29.6 38.6Q32 36.8 34.4 38.6Q32 39.9 29.6 38.6Z" fill="#f4a9a4" stroke="none"/>`}
 else if(p==='think'){ey=dot(27.2,28.8,1.75)+dot(39.2,28.8,1.75)+dot(27.8,28.2,.55,'#fff')+dot(39.8,28.2,.55,'#fff');
  if(bc)br=L('M23.4 25.2H28.4',bc,bw)+L('M35.4 23Q38 21.4 40.6 23.2',bc,bw);
  mo=L('M30.4 36.6Q32.6 35.2 35 36.8',INK,1.6)}
 else if(p==='worry'){ey=dot(26,30.2,1.7)+dot(38,30.2,1.7)+dot(26.5,29.6,.55,'#fff')+dot(38.5,29.6,.55,'#fff');
  if(bc)br=L('M23 26.4L28.6 23.6',bc,bw)+L('M35.4 23.6L41 26.4',bc,bw);
  mo=o.grin?`<path d="M28.6 36.4Q30.2 34.4 32 35.8Q33.8 34.4 35.4 36.4Q34.6 39.6 32 39.4Q29.4 39.6 28.6 36.4Z" fill="#c8605c" stroke-width="1"/>`:L('M28.4 37Q30.2 34.8 32 36.4Q33.8 38 35.6 35.8',INK,1.6)}
 else{ey=dot(26,29.6,1.8)+dot(38,29.6,1.8)+dot(26.6,29,.6,'#fff')+dot(38.6,29,.6,'#fff');
  if(bc)br=L('M23.6 25Q26 23.7 28.4 24.6',bc,bw)+L('M35.6 24.6Q38 23.7 40.4 25',bc,bw);
  mo=o.shy?`<ellipse cx="32" cy="36.6" rx="1.9" ry="1.6" fill="#c8605c" stroke-width="1"/>`:`<path d="M28.8 34.6Q32 33.4 35.2 34.6Q${o.grin?35.4:34.8} ${o.grin?40:39} 32 ${o.grin?40:39}Q${o.grin?28.6:29.2} ${o.grin?40:39} 28.8 34.6Z" fill="#c8605c" stroke-width="1"/>`+(o.grin?`<path d="M29.4 34.9Q32 34 34.6 34.9L34.4 36.2H29.6Z" fill="#fff" stroke="none"/>`:'')}
 if(o.nomouth)mo='';
 return `<g${o.y?` transform="translate(0 ${o.y})"`:''}>${blush(p==='happy'?.62:p==='worry'?.25:.4)}${br}${ey}${mo}</g>`};
const fx=p=>p==='think'?dots:p==='worry'?sweat:p==='happy'?spark(9,15,3.4)+spark(55.5,9.5,2.4):'';
const book=(x,y,w,h,rot,c,mark)=>`<g transform="rotate(${rot} ${x+w/2} ${y+h/2})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.8" fill="${c}"/><rect x="${x+w-3.2}" y="${y+1}" width="2.4" height="${h-2}" fill="${I}" stroke="none"/><path d="M${x+2.6} ${y}V${y+h}" stroke-opacity=".4"/>${mark||`<rect x="${x+5}" y="${y+4}" width="${w-11.5}" height="4.6" rx="1" fill="${I}" stroke-width=".9"/>`}</g>`;
const pad=(x,y,rot,mark)=>`<g transform="rotate(${rot} ${x+7.5} ${y+9.5})"><rect x="${x}" y="${y}" width="15" height="19" rx="1.6" fill="${Y}"/><rect x="${x+1.8}" y="${y+3.8}" width="11.4" height="13.4" rx=".8" fill="${I}" stroke="none"/>${mark||`<path d="M${x+3.6} ${y+7.5}H${x+11.4}M${x+3.6} ${y+10.5}H${x+11.4}M${x+3.6} ${y+13.5}H${x+8.8}" stroke-opacity=".4" stroke-width=".9"/>`}<path d="M${x+3} ${y-.8}V${y+2.2}M${x+6} ${y-.8}V${y+2.2}M${x+9} ${y-.8}V${y+2.2}M${x+12} ${y-.8}V${y+2.2}" stroke="${N}" stroke-opacity="1" stroke-width="1.1"/></g>`;
const pencil=(x1,y1,x2,y2)=>ln(`M${x1} ${y1}L${x2} ${y2}`,'#f0a868',3.6)+`<circle cx="${x2}" cy="${y2}" r="1.5" fill="${P}" stroke-width=".8"/>`;

/* ---- 林老師：短髮、眼鏡、針織外套 ---- */
const lin=p=>{const sk='#fbe0c8',h='#7a5443',cd='#8dba95';
 const back=`<path d="M16.2 31Q13 9 32 8.6Q51 9 47.8 31L49 39.5Q46 44 42.5 40H21.5Q18 44 15 39.5Z" fill="${h}"/>`;
 const tor=`<path d="${TOR}" fill="${cd}"/><path d="M26 52.8L32 68.5L38 52.8Q32 50.4 26 52.8Z" fill="${C}"/><path d="M26 52.8L30.6 70.5L32 68.5L33.4 70.5L38 52.8" stroke-opacity=".8"/><path d="M32 69V80" stroke-opacity=".7"/>${dot(34.2,73.5,1.1,E)}<path d="M15.5 70V74M19 66.5V70.5M45 66.5V70.5M48.5 70V74M22.5 72V76M41.5 72V76" stroke="#fff" stroke-opacity=".45" stroke-width="1.2"/>`;
 const hair=`<path d="M17.2 31.5Q14.5 10.5 32 10Q49.5 10.5 46.8 31.5Q46 22.5 39.5 18.5Q31 25 21.5 22.2Q18.4 25.5 17.2 31.5Z" fill="${h}"/><path d="M39.5 18.5Q36 15 31 14.5" stroke="#fff" stroke-opacity=".28"/>`;
 const gl=`<g stroke="${N}" stroke-opacity="1" stroke-width="1.25"><rect x="21" y="25.6" width="10" height="8" rx="3.4" fill="#fff" fill-opacity=".32"/><rect x="33" y="25.6" width="10" height="8" rx="3.4" fill="#fff" fill-opacity=".32"/><path d="M31 29H33"/></g>`;
 const A={talk:arm('up',cd,sk),think:mir(arm('chest',cd,sk))+arm('chin',cd,sk),
  happy:arm('chest',cd,sk)+mir(arm('chest',cd,sk))+`<ellipse cx="32" cy="66.5" rx="4.6" ry="3.7" fill="${sk}"/><path d="M32 63.4V69.6" stroke-opacity=".35"/>`,
  worry:arm('cheek',cd,sk)+mir(arm('chest',cd,sk))}[p];
 return HD(back)+tor+neck(sk)+HD(head(sk)+hair+face(p,{brow:'#5f4033',y:.4})+gl)+A+fx(p)};

/* ---- 小宇：安靜害羞、瀏海遮眼、常抱著書 ---- */
const yu=p=>{const sk='#f8dcbd',h='#3f3b47',sh='#f8f5ec',vs='#6f86b3',bk='#9cc5df';
 const tor=`<path d="${TOR}" fill="${sh}"/><path d="M16.5 80Q16.5 60.5 24.4 54.6L32 70L39.6 54.6Q47.5 60.5 47.5 80Z" fill="${vs}"/><path d="M26 52.8L29.4 59.6L32 55.6L34.6 59.6L38 52.8Q32 50.4 26 52.8Z" fill="${I}"/>`;
 const hair=`<path d="M16.4 32Q12.8 9.6 32 9Q51.2 9.600 47.6 32Q46.6 28.8 45 30.6L42.6 26.4L39.8 31L36.8 26.6L33.8 31.2L30.8 26.600L27.8 31L24.8 26.4L21.6 30.8L19.2 27.8Q17.2 28.8 16.4 32Z" fill="${h}"/><path d="M24 14.5Q28 12 33 12.2" stroke="#fff" stroke-opacity=".22"/>`;
 const o={brow:0,y:2.2,shy:1};let A,bkF='';
 if(p==='talk'){bkF=book(13,57,17,21,-7,bk);A=bkF+mir(arm('hold',sh,sk))+arm('wave',sh,sk)}
 else if(p==='think'){o.nomouth=1;A=book(20.5,42.4,23,17,3,bk)+hand(22.4,53.6,sk)+hand(43,54.2,sk)}
 else if(p==='happy'){A=book(22.5,57,19,22,4,bk)+arm('hold',sh,sk)+mir(arm('hold',sh,sk))}
 else{A=book(22.5,53,19,22,-3,bk)+`<path d="M24 58.6Q22.6 54.800 26.2 54.4Q29.2 54.6 29 58.2M35 58.2Q34.8 54.2 38 54Q41.4 54.4 40.4 58.4" fill="${sk}"/>`}
 const pre=p==='think'?ln('M18 64Q13.5 60 20 55.5',sh,8.6)+ln('M46 64Q50.5 60 45 56',sh,8.6):p==='worry'?ln('M17.5 63Q15 57 22.5 57.5',sh,8.6)+ln('M46.5 63Q49 57 41.5 57.5',sh,8.6):'';
 return tor+neck(sk)+HD(head(sk)+face(p,o)+hair)+pre+A+fx(p)};

/* ---- 阿凱：活潑愛現、頭髮翹、運動外套 ---- */
const kai=p=>{const sk='#f1c9a2',h='#5a4034',jk='#e8926c',jl='#f4b396';
 const tor=`<path d="${TOR}" fill="${jk}"/><path d="M27.4 53L32 60.5L36.6 53Q32 51 27.4 53Z" fill="${I}"/><path d="M25 53.4L27.2 62L32 57.2L36.8 62L39 53.4L36.4 52L32 57.2L27.6 52Z" fill="${jl}"/><path d="M32 57.5V80" stroke-opacity=".75"/><rect x="30.9" y="60.5" width="2.2" height="4" rx=".9" fill="${S}" stroke-width=".8"/><path d="M14.6 68Q15.8 59.6 24 56.2M49.4 68Q48.2 59.6 40 56.2" stroke="#fff" stroke-opacity=".9" stroke-width="2"/>`;
 const hair=`<path d="M17 31.5Q13.6 15.5 21.6 11.6L19.4 5.4L26.8 9.200L29.6 2.6L34.2 8.6L40.6 3.6L41 10.6Q50.6 15 47 31.5Q45.4 24.5 41.6 21L37.4 24.4L33 20.2L28.4 24.2L24 20.6Q19 24.6 17 31.5Z" fill="${h}"/>`;
 const o={brow:h,bw:2.1,grin:1,y:.8};
 const A={talk:arm('up',jk,sk,finger(sk)),
  think:arm('head',jk,sk),happy:arm('cheer',jk,sk)+mir(arm('cheer',jk,sk)),
  worry:arm('head',jk,sk)+mir(arm('head',jk,sk))}[p];
 return tor+neck(sk)+HD(head(sk)+hair+face(p,o))+A+fx(p)};
const S='#b9c2cf';

/* ---- 小晴：馬尾、認真、拿筆記本 ---- */
const qing=p=>{const sk='#fbe0c8',h='#4d3b33',sh='#f8f5ec',cl='#f0a8b0';
 const back=`<path d="M43.5 14.5Q56.5 9.5 58.5 24Q59.8 35.5 53 43.5Q53.6 33 46.5 27.5Z" fill="${h}"/><path d="M42.2 11.2L47.4 15.2L42 18.6ZM47.4 15.2L52.4 11.6L52 18.6Z" fill="${R}"/>`;
 const tor=`<path d="${TOR}" fill="${sh}"/><path d="M23.4 54L32 70L40.6 54L37.4 52.2L32 62L26.6 52.2Z" fill="${cl}"/><path d="M32 68.2L26.6 65.2V72ZM32 68.2L37.4 65.2V72Z" fill="${R}"/><circle cx="32" cy="68.4" r="1.7" fill="${R}"/>`;
 const hair=`<path d="M17.2 32Q14.4 10.4 32 10Q49.6 10.4 46.8 32Q46.2 25.5 43.4 21.6Q37.6 19.2 32.6 23Q26.6 19.4 20.8 22.2Q18.2 26 17.2 32Z" fill="${h}"/><path d="M32.6 23Q32 17 33.2 11.5" stroke="#fff" stroke-opacity=".2"/><path d="M19 30.5Q18.2 35 19.6 39" stroke="${h}" stroke-opacity="1" stroke-width="2.2"/>`;
 const o={brow:h,y:.6};let A;
 if(p==='talk')A=pad(13.5,57.5,-8)+mir(arm('hold',sh,sk))+arm('up',sh,sk,finger(sk));
 else if(p==='think')A=pad(13.5,57.5,-8)+mir(arm('hold',sh,sk))+pencil(48.8,54,42.4,46.6)+arm('wave',sh,sk).replace(/51\.6/,'50').replace(/54\.5/,'52.8');
 else if(p==='happy')A=mir(arm('chest',sh,sk))+ln(ARM.cheer[0],sh,8.6)+pad(49,24.5,10,`<path d="M54 35.5L56.6 38.6L61 31.6" stroke="${R}" stroke-opacity="1" stroke-width="1.9"/>`)+hand(55.6,43.5,sk);
 else A=pad(24.5,55,0)+arm('hold',sh,sk)+mir(arm('hold',sh,sk));
 return HD(back)+tor+neck(sk)+HD(head(sk)+hair+face(p,o))+A+fx(p)};

const mk=(name,role,f)=>({name,role,talk:f('talk'),think:f('think'),happy:f('happy'),worry:f('worry')});
const PPL={lin:mk('林老師','國中導師',lin),yu:mk('小宇','國二・安靜害羞',yu),kai:mk('阿凱','國二・活潑愛現',kai),qing:mk('小晴','國二・認真',qing)};

/* ===== 學者圓形頭像（64×64，卡通紙片，不是寫實肖像） ===== */
const bust=(c,tie,sh)=>`<path d="M12 53Q13 44 24.5 42L29 40.5H35L39.5 42Q51 44 52 53A29 29 0 0 1 12 53Z" fill="${c}"/><path d="M27.2 41.4L32 51L36.8 41.4Q32 39.6 27.2 41.4Z" fill="${sh||I}"/>${tie?`<path d="M32 45L30.3 47.6L32 56.5L33.7 47.6Z" fill="${tie}"/>`:''}<path d="M27.2 41.4L29.4 53L32 50.4M36.8 41.4L34.6 53L32 50.4" stroke-opacity=".8"/>`;
const sneck=sk=>`<path d="M29 36H35V42Q35 44.6 32 44.6Q29 44.600 29 42Z" fill="${sk}"/>`;
const shead=(sk,rx)=>`<circle cx="${32-(rx||11)-.6}" cy="29.6" r="2.4" fill="${sk}"/><circle cx="${32+(rx||11)+.6}" cy="29.6" r="2.4" fill="${sk}"/><ellipse cx="32" cy="27.6" rx="${rx||11}" ry="11.4" fill="${sk}"/>`;
const tufts=(c,a)=>a.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="${c}"/><circle cx="${64-q[0]}" cy="${q[1]}" r="${q[2]}" fill="${c}"/>`).join('');
const seye=(sm)=>sm?L('M25.4 29.6Q27.4 27.2 29.4 29.6',INK,1.4)+L('M34.6 29.6Q36.6 27.2 38.6 29.6',INK,1.4):dot(27.4,29.2,1.45)+dot(36.6,29.2,1.45)+dot(27.9,28.7,.45,'#fff')+dot(37.1,28.7,.45,'#fff');
const sbrow=(c,w)=>L('M25 24.9Q27.4 23.800 29.6 24.6',c,w||1.5)+L('M34.4 24.6Q36.6 23.8 39 24.9',c,w||1.5);
const sblush=`<g stroke="none" fill="#ee8f8f" fill-opacity=".36"><ellipse cx="24.4" cy="32.800" rx="2.3" ry="1.5"/><ellipse cx="39.6" cy="32.8" rx="2.3" ry="1.5"/></g>`;
const smile=(y,w)=>L(`M${32-(w||3)} ${y}Q32 ${y+2.4} ${32+(w||3)} ${y}`,INK,1.4);
const sgl=(oval)=>`<g stroke="${N}" stroke-opacity="1" stroke-width="1.15">${oval?`<ellipse cx="27.2" cy="29.2" rx="4.7" ry="3.9" fill="#fff" fill-opacity=".32"/><ellipse cx="36.8" cy="29.2" rx="4.7" ry="3.9" fill="#fff" fill-opacity=".32"/>`:`<circle cx="27.2" cy="29.2" r="4.3" fill="#fff" fill-opacity=".32"/><circle cx="36.8" cy="29.2" r="4.3" fill="#fff" fill-opacity=".32"/>`}<path d="M31.5 28.8Q32 28.2 32.5 28.8"/></g>`;
const SCH={
piaget:{bg:'#f7e3b5',art:tufts('#f3f0ea',[[20.4,24.6,3.6],[19.8,30.6,3.4],[21.4,35.4,2.6]])+bust('#dd8670',N)+sneck('#fbe0c8')+shead('#fbe0c8')+sblush+sbrow('#bdb7b0',1.9)+seye()+smile(34.4)+sgl()+`<path d="M34 7.4Q34.2 4.800 36.4 4"/><path d="M19 22.4Q15 7 33.5 7.2Q51.5 7.4 47 19.6Q40 16.4 32.500 17Q25 17.600 19 22.4Z" fill="${N}"/><path d="M24 12.5Q29 10 35 10.2" stroke="#fff" stroke-opacity=".25"/>`},
vygotsky:{bg:'#dcd6ef',art:bust('#9d92c4',N)+sneck('#fbe0c8')+shead('#fbe0c8',10.4)+`<path d="M21 28.4Q18.600 13.6 32 14Q45.4 13.6 43 28.4Q42 21.6 37 19.2Q29 22.800 23.2 21Q21.6 24 21 28.4Z" fill="#3f3b47"/><path d="M37 19.2Q34 16.6 30 16.4" stroke="#fff" stroke-opacity=".22"/>`+sblush+sbrow('#3f3b47',1.7)+seye()+L('M29.6 34.8Q32 36 34.4 34.6',INK,1.4)+sgl()},
elkind:{bg:'#d6e9f3',art:tufts('#cfcac4',[[20.6,25.2,3.2],[20.2,30.4,2.8]])+bust('#8fb0a0',0,'#fbf0d9')+sneck('#f8dcbd')+shead('#f8dcbd')+`<path d="M27 17.4Q30 16 33 16.6M34.5 16.8Q36.5 16.6 38 17.6" stroke="#cfcac4" stroke-opacity="1" stroke-width="1.5"/>`+sblush+sbrow('#bdb7b0',2)+seye(1)+`<path d="M21.2 30.600Q20 42.6 32 43.6Q44 42.6 42.800 30.6Q40.6 35.4 36.4 35Q32 33.2 27.600 35Q23.4 35.4 21.2 30.6Z" fill="#d6d1cb"/>`+smile(37.4,2.6)+`<path d="M26 40Q27.4 41.2 28.800 40M35.2 40Q36.6 41.2 38 40" stroke-opacity=".3"/>`},
gardner:{bg:'#f8d9c9',art:tufts('#dedad5',[[19.4,24.4,3.6],[18.8,30,3]])+bust('#6f86b3',0,'#f8f5ec')+sneck('#fadcc2')+shead('#fadcc2',12)+`<path d="M19.6 26.6Q17.6 12.6 28.6 13Q32 11 36 13Q46.400 12.6 44.4 26.6Q43 20.6 38 19.4Q32 22 26.4 19.4Q21 20.8 19.6 26.6Z" fill="#dedad5"/><path d="M26 15.6Q29 14.4 32 15" stroke="#fff" stroke-opacity=".55"/>`+sblush+sbrow('#a8a29b',1.7)+seye()+smile(34.2,3.6)+sgl(1)},
sternberg:{bg:'#d7ead3',art:tufts('#4d3b33',[[20.6,25.4,2.8]])+bust('#d8b262',R)+sneck('#f8dcbd')+shead('#f8dcbd')+`<path d="M20.6 27.6Q18.6 14 32 14.4Q45.4 14 43.4 27.6Q42.2 21.6 38 19.6Q32 18.200 26 19.6Q21.8 21.6 20.6 27.6Z" fill="#4d3b33"/>`+sblush+sbrow('#4d3b33',1.8)+seye()+`<path d="M21.2 30.6Q20.4 42 32 43Q43.6 42 42.800 30.600Q41 35.2 37.4 35.2Q34.6 33 32 34.4Q29.4 33 26.600 35.2Q23 35.2 21.2 30.6Z" fill="#5a463c"/><path d="M29.6 37.4Q32 39.2 34.4 37.4" stroke="#fff" stroke-opacity=".85" stroke-width="1.3"/>`+sgl()},
cattell:{bg:'#efe1cc',art:bust('#b08a66',0)+`<path d="M25.4 43.6L32 56L38.600 43.6L41 53.5L32 60.6L23 53.5Z" fill="#d9b98a"/><path d="M27.2 41.4L32 49.5L36.800 41.4Q32 39.6 27.2 41.4Z" fill="${I}"/><path d="M32 45L30.4 47.4L32 54L33.6 47.4Z" fill="#7a5a6e"/><path d="M44 50.5L47.6 49.2L48 52.4Z" fill="${I}" stroke-width=".9"/>`+sneck('#f9dcc0')+shead('#f9dcc0',10.6)+`<path d="M21 27Q19.6 13.4 32 13.4Q44.4 13.400 43 27Q40.6 20 32 19.4Q23.4 20 21 27Z" fill="#8f8780"/><path d="M26 16.2Q27.4 18 27 20.4M30.5 15Q31.4 17 31 19.4M35 15.2Q35.6 17.200 35.2 19.6" stroke="#fff" stroke-opacity=".4"/>`+sblush+sbrow('#77706a',1.7)+seye()+`<path d="M27.6 34.2Q30 32.2 32 33.6Q34 32.2 36.400 34.2Q34 35.4 32 34.6Q30 35.4 27.6 34.2Z" fill="#8f8780" stroke-width=".9"/>`+L('M30.2 36.8Q32 37.8 33.8 36.8',INK,1.3)}};

/* ===== 小劇場背景（320×120，淡色、自帶淺色底板，暗色主題也看得清） ===== */
const q=(x,y,w,h,f,rx)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}"${rx?` rx="${rx}"`:''} fill="${f}"/>`;
const cloud=(x,y,s)=>`<path d="M${x} ${y}q${-5*s} 0 ${-5*s} ${-4*s}q0 ${-4*s} ${5*s} ${-3.6*s}q${2*s} ${-5*s} ${8*s} ${-2.6*s}q${6*s} ${-1.4*s} ${6*s} ${4*s}q${4*s} ${.4*s} ${3.6*s} ${3.4*s}q${-.4*s} ${2.800*s} ${-4*s} ${2.8*s}Z" fill="#fff" stroke="none"/>`;
const win=(x,y,w,h)=>q(x,y,w,h,'#fffaf0',2.5)+q(x+3,y+3,w/2-4.5,h-6,'#dcecf3',1)+q(x+w/2+1.5,y+3,w/2-4.5,h-6,'#dcecf3',1)+cloud(x+w*.36,y+h*.48,.62);
const BG={
'class':[`${q(0,0,320,120,'#f7f0e2')}${q(0,82,320,38,'#f0e5cf')}<path d="M0 82H320" stroke-opacity=".5"/>${win(14,16,60,50)}${q(94,12,154,62,'#e4cfa8',3)}${q(98.5,16.5,145,53,'#bfd6c5',1.5)}<g stroke="#fff" stroke-opacity=".8" stroke-width="1.5"><path d="M108 27H150M108 35H138M108 43H144"/><path d="M196 30L206 48H186ZM214 42A8 8 0 1 0 230 42A8 8 0 1 0 214 42" stroke-width="1.3"/><path d="M186 60H232" stroke-dasharray="4 3"/></g>${q(92,74,158,4.5,'#d8c096',2)}${q(112,71.6,9,2.4,'#fff',1)}${q(125,71.6,7,2.4,'#f4b6be',1)}<circle cx="284" cy="30" r="12" fill="#fffaf0"/><path d="M284 22.5V30L289.5 33" stroke-opacity=".7"/>${q(266,50,36,22,'#fbe9c8',2)}<path d="M271 56.500H297M271 61.5H297M271 66.5H288" stroke-opacity=".3"/>`,
 `${q(-4,108.5,328,16,'#e4cfa8',3)}<path d="M40 107V120M120 107V120M200 107V120M280 107V120" stroke-opacity=".3"/>`],
hall:[`${q(0,0,320,120,'#f4efe6')}${q(0,0,320,16,'#ece4d4')}<path d="M0 16H320" stroke-opacity=".4"/>${[0,1,2,3,4,5,6,7].map(i=>{const x=13+i*37,c=i%2?'#dfe9df':'#d7e4ec';return q(x,24,34,84,c,2.5)+`<path d="M${x+7} 33H${x+27}M${x+7} 37.5H${x+27}M${x+7} 42H${x+27}" stroke-opacity=".3"/>`+q(x+25,62,3.6,9,'#fffaf0',1.6)+q(x+7,49,11,6.5,'#fffaf0',1)}).join('')}`,
 `${q(-4,108.5,328,16,'#e6dccb',3)}<path d="M60 107L52 120M140 107L136 120M220 107L224 120M290 107L298 120" stroke-opacity=".28"/>`],
office:[`${q(0,0,320,120,'#f8efe0')}${q(0,84,320,36,'#f1e4cd')}<path d="M0 84H320" stroke-opacity=".45"/>${q(18,56,128,50,'#f3d3c8',9)}${q(10,68,22,40,'#efc6b9',8)}${q(132,68,22,40,'#efc6b9',8)}${q(30,62,50,26,'#f8e2d8',6)}${q(84,62,50,26,'#f8e2d8',6)}${q(96,58,26,22,'#f6dc9c',5)}${q(196,16,40,30,'#fffaf0',2.5)}${q(200,20,32,22,'#dcecf3',1)}<path d="M200 42L211 30L219 37L225 32L232 42Z" fill="#c7dfc0" stroke="none"/><circle cx="224" cy="26" r="3" fill="#f6dc9c" stroke="none"/>${q(180,92,44,5,'#e4cfa8',2.5)}<path d="M187 97V108M217 97V108" stroke-opacity=".5" stroke-width="2"/>${q(193,83,17,9,'#d7e4ec',2)}<path d="M198 83Q201.500 76 205 83Z" fill="#fff"/><g fill="#b9d8b2"><ellipse cx="280" cy="62" rx="7" ry="17" transform="rotate(-22 280 62)"/><ellipse cx="295" cy="62" rx="7" ry="17" transform="rotate(22 295 62)"/><ellipse cx="287.5" cy="54" rx="7" ry="19"/><ellipse cx="270" cy="74" rx="6" ry="14" transform="rotate(-50 270 74)"/><ellipse cx="305" cy="74" rx="6" ry="14" transform="rotate(50 305 74)"/></g><path d="M275 84H300L296.5 108H278.5Z" fill="#eeb9a2"/>${q(272.5,80,30,6,'#eeb9a2',2.5)}`,
 `${q(-4,108.5,328,16,'#ead9bd',3)}<ellipse cx="150" cy="114.500" rx="96" ry="5.5" fill="#f3c9bd" fill-opacity=".7" stroke="none"/>`],
yard:[`${q(0,0,320,120,'#e6f2f7')}<circle cx="226" cy="18" r="10" fill="#fbeab5" stroke="none"/>${cloud(70,30,1.25)}${cloud(176,26,.9)}<path d="M0 86Q60 62 130 78Q210 60 320 82V120H0Z" fill="#d6e9cb" stroke="none"/>${q(128,52,74,32,'#f8f1e3',2)}<path d="M124 52H206" stroke="#e7b9a6" stroke-opacity="1" stroke-width="3.4"/>${[0,1,2,3,4].map(i=>q(135+i*13.5,59,7,7,'#dcecf3',1)+q(135+i*13.5,71,7,7,'#dcecf3',1)).join('')}${q(33,62,6,36,'#dcc3a0',2)}<circle cx="36" cy="46" r="22" fill="#c3ddb8"/><circle cx="21" cy="58" r="12" fill="#c3ddb8" stroke="none"/><circle cx="52" cy="58" r="13" fill="#cbe2c1" stroke="none"/>${q(91,74,4.5,24,'#dcc3a0',2)}<circle cx="93" cy="62" r="14" fill="#cbe2c1"/>${q(293,26,5,82,'#c9d1da',2)}<path d="M295 30H282" stroke="#c9d1da" stroke-opacity="1" stroke-width="3.4"/>${q(262,14,24,30,'#fffaf0',2.5)}${q(268,24,12,10,'none',1)}<path d="M262.500 44H250" stroke="#f0a868" stroke-opacity="1" stroke-width="2.4"/><path d="M251 45L253.5 57H261L262.5 45M254.500 45L256 57M259 45L258.5 57M252 50.5H262" stroke-opacity=".4" stroke-width=".9"/>`,
 `${q(-4,108.5,328,16,'#efc7b0',3)}<path d="M0 113.5H320" stroke="#fff" stroke-opacity=".85" stroke-width="1.6"/>`]};
return [PPL,SCH,BG]})();

/* kPerson(id,pose,size)：故事角色半身像。pose：talk／think／happy／worry；size＝寬度 px（高＝size×88/72） */
const kPersonArt=(id,pose)=>{const p=K_PPL[id];return p?(p[pose]||p.talk):''};
const kPerson=(id,pose,size)=>{const a=kPersonArt(id,pose),w=size||64;return a?`<svg class="k-ppl" viewBox="-4 -4 72 88" width="${w}" height="${Math.round(w*88/72)}" aria-hidden="true" focusable="false"><g ${H3G0}>${h3Cut(a,5.4,.8)}</g></svg>`:''};
/* 場景用：把角色放進別的 SVG（x,y＝64×80 畫格左上角，s＝縮放） */
const kPersonG=(id,pose,x,y,s)=>{const a=kPersonArt(id,pose);s=s||1;return a?`<g transform="translate(${(+x).toFixed(1)} ${(+y).toFixed(1)}) scale(${s})"><g ${H3G0}>${h3Cut(a,(4.4/s).toFixed(1),.7/s)}</g></g>`:''};
/* kScholar(id,size)：學者圓形頭像（piaget／vygotsky／elkind／gardner／sternberg／cattell） */
const kScholar=(id,size)=>{const s=K_SCH[id],w=size||64;return s?`<svg class="k-sch" viewBox="-4 -4 72 73" width="${w}" height="${Math.round(w*73/72)}" aria-hidden="true" focusable="false"><g ${H3G0}>${h3Cut(`<circle cx="32" cy="32" r="29" fill="${s.bg}"/>`,5.4,.8)}<g class="h3f">${s.art}</g></g></svg>`:''};
/* kStage(bg,cast)：故事小劇場橫幅。bg：class／hall／office／yard；cast＝[{id,pose,x}]，x 為 0–320 的中心位置 */
const kStage=(bg,cast)=>{const b=K_BG[bg]||K_BG['class'],s=1.12;
 return `<svg class="k-stage" viewBox="0 0 320 120" width="100%" aria-hidden="true" focusable="false" style="display:block;border-radius:12px"><g stroke="#8a7460" stroke-opacity=".34" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" fill="none">${b[0]}</g>${(cast||[]).map(c=>kPersonG(c.id,c.pose,(c.x==null?160:c.x)-32*s,110-80*s,s)).join('')}<g stroke="#8a7460" stroke-opacity=".34" stroke-width="1" stroke-linecap="round" fill="none">${b[1]}</g></svg>`};
