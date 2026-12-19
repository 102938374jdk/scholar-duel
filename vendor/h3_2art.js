/* ===== 知識家園：紙藝立體舞台風 SVG（每片都是剪紙：白邊＋厚度＋投影）（家具、紀念小物、Q 版教育家、小樹） ===== */
const H3K='#6e4b3a';
/* 剪紙：同一份圖畫四層（投影／紙厚／白邊／本體），不用濾鏡。w=白邊粗細（本地單位），k=投影位移倍率 */
const h3Cut=(inner,w,k)=>{k=k||1;const v=w?` style="--h3w:${w}px"`:'';return `<g class="h3s"${v} transform="translate(${(2.2*k).toFixed(2)} ${(3.8*k).toFixed(2)})">${inner}</g><g class="h3e"${v} transform="translate(${(.7*k).toFixed(2)} ${(1.3*k).toFixed(2)})">${inner}</g><g class="h3w"${v}>${inner}</g><g class="h3f">${inner}</g>`};
const [H3_ICON,H3_SICON]=(()=>{const K=H3K,C='#fbf0d9',W='#e6bd8c',D='#c9925f',E='#9a6642',R='#e28b73',O='#f0a868',Y='#f3cd6e',G='#a5cf9b',F='#6dab78',B='#97c2e3',U='#bbaade',P='#f4b6be',S='#b9c2cf',N='#4d4759',I='#fffaf0',GL='#e4f1f6';
const hl=d=>`<path d="${d}" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/>`;
const ln=(d,c,w)=>`<path d="${d}" stroke-width="${w}"/><path d="${d}" stroke="${c}" stroke-width="${w-3}"/>`;
const fl=(x,y,c,r)=>{r=r||4;return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${(r*.36).toFixed(1)}" fill="${Y}" stroke="none"/>`};
const bl=(x,y,r)=>{let o='';for(let k=0;k<5;k++){const a=k*1.2566-1.5708;o+=`<circle cx="${(x+Math.cos(a)*r*.6).toFixed(1)}" cy="${(y+Math.sin(a)*r*.6).toFixed(1)}" r="${(r*.5).toFixed(1)}" fill="${P}"/>`}return o+`<circle cx="${x}" cy="${y}" r="${(r*.36).toFixed(1)}" fill="${Y}"/>`};
const pot=(x,y)=>`<path d="M${x-4.5} ${y-7}H${x+4.5}L${x+3.5} ${y}H${x-3.5}Z" fill="${R}"/>`;
const ICON={
blocks:`<path d="M23 58H41L38.5 52H25.5Z" fill="${D}"/><rect x="30" y="17" width="4" height="35" rx="2" fill="${W}"/><path d="M9 21Q32 13 55 21" stroke-width="2.6"/><circle cx="32" cy="15.5" r="3.6" fill="${Y}"/><path d="M9 21L4.5 36M9 21L13.5 36M55 21L50.5 39M55 21L59.5 39" stroke-width="1.1"/><path d="M2.5 36H15.5Q14 43.5 9 43.5Q4 43.5 2.5 36Z" fill="${C}"/><path d="M48.5 39H61.5Q60 46.5 55 46.5Q50 46.5 48.5 39Z" fill="${C}"/><rect x="5" y="28.5" width="8" height="7.5" rx="1.5" fill="${R}"/><rect x="51.5" y="32" width="7" height="7" rx="1.5" fill="${B}"/><path d="M51.5 32L55 26.5L58.5 32Z" fill="${G}"/>`,
bench:`<rect x="9" y="38" width="5.5" height="20" rx="1.5" fill="${D}"/><rect x="49.5" y="38" width="5.5" height="20" rx="1.5" fill="${D}"/><path d="M14.5 49H49.5"/><rect x="5" y="31" width="54" height="8" rx="3" fill="${W}"/>${hl('M9 34.5H28')}${ln('M17.5 30L23.5 17',E,5)}<rect x="16" y="9" width="15" height="8" rx="2.5" fill="${S}" transform="rotate(22 23.5 13)"/><path d="M38 31V21L45.5 13.5L53 21V31Z" fill="${Y}"/><circle cx="45.5" cy="23.5" r="2.6" fill="${E}"/>${ln('M35.5 22.5L45.5 12.5L55.5 22.5',R,5)}`,
shelf:`<rect x="6" y="5" width="40" height="53" rx="3.5" fill="${D}"/><rect x="10" y="9" width="32" height="13" rx="1" fill="${C}"/><rect x="10" y="26" width="32" height="13" rx="1" fill="${C}"/><rect x="10" y="43" width="32" height="11" rx="1" fill="${C}"/><g stroke-width="1.1"><rect x="12" y="11" width="5" height="11" fill="${R}"/><rect x="17" y="13" width="5" height="9" fill="${B}"/><rect x="22" y="10.5" width="4.5" height="11.5" fill="${G}"/><path d="M28 22L31 11.5L35.5 13L32.5 22Z" fill="${Y}"/><rect x="14.5" y="35" width="6" height="4" fill="${E}"/><circle cx="17.5" cy="32" r="4" fill="${F}"/><rect x="26" y="28" width="5" height="11" fill="${U}"/><rect x="31" y="30" width="5" height="9" fill="${R}"/><rect x="36" y="28.5" width="4.5" height="10.5" fill="${Y}"/><rect x="12" y="45" width="5" height="9" fill="${B}"/><rect x="17" y="46.5" width="5" height="7.5" fill="${P}"/><rect x="27" y="48" width="12" height="3" fill="${G}"/><rect x="28.5" y="51" width="11" height="3" fill="${R}"/></g><path d="M48.5 58L52 19M58.5 58L60 19M49.3 49H58.8M50.2 40H59.1M51 31H59.5" stroke="${E}" stroke-width="2.3"/>`,
tea:`${[3,9,15,21,27].map(x=>`<rect x="${x}" y="15" width="5.6" height="31" rx="1.6" fill="#d9dea6"/>`).join('')}<path d="M3 23H32.6M3 38H32.6" stroke="${R}" stroke-width="1.5"/><path d="M5.8 27V34M11.8 27V34M17.8 27V34M23.8 27V34M29.8 27V34" stroke-opacity=".45" stroke-width="1.2" stroke-dasharray="2 1.5"/><rect x="31" y="54" width="31" height="4.5" rx="2.2" fill="${D}"/><path d="M53 46Q60 44.5 60.5 38.5"/><path d="M38.5 45Q32.5 44 33 49Q33.5 52.5 38 52"/><path d="M38 54Q34 42 46 40.5Q58 42 54 54Z" fill="${C}"/><path d="M37.3 48H54.7" stroke="${B}" stroke-width="2"/><path d="M41 40.8Q46 36.5 51 40.8"/><circle cx="46" cy="36.5" r="2" fill="${R}"/>`,
bell:`<circle cx="32" cy="6" r="3.2"/><path d="M16 42Q17 15 32 13Q47 15 48 42Z" fill="${Y}"/><rect x="12" y="41" width="40" height="7" rx="3.5" fill="${Y}"/><circle cx="32" cy="53" r="4.5" fill="${D}"/><path d="M32 15L24.5 10V20ZM32 15L39.5 10V20Z" fill="${R}"/><circle cx="32" cy="15" r="2.5" fill="${R}"/>${hl('M22.5 25Q21 32 21.5 37')}`,
stairs:`<path d="M4 58V44H22V32H40V20H60V58Z" fill="${W}"/><path d="M22 44V58M40 32V58M4 51H22M22 44H40M40 32H60" stroke-opacity=".45"/><path d="M13 37V30M31 25V18M50 13V8" stroke="${F}" stroke-width="2"/><path d="M13 34Q9 33 8 29.5M31 22Q35 21 36 17.5M50 11Q46 10.5 45.5 7" stroke="${F}" stroke-width="2"/>${pot(13,44)}${pot(31,32)}${pot(50,20)}${fl(13,27.5,P,4.2)}${fl(31,15.5,U,4.2)}${fl(50,5.5,B,4)}`,
cradle:`<path d="M7 58.5Q32 65 57 58.5" stroke-width="2.6"/><path d="M8 36Q5 21 15 21Q20 27 20 36Z" fill="${D}"/><path d="M8 36H56Q55 54 32 54Q9 54 8 36Z" fill="${W}"/><path d="M12 36Q32 30 52 36Z" fill="${E}"/><path d="M31 34V22M31 27Q24 27 23 20Q30 20 31 27M31 25Q38 25 39 18Q32 18 31 25" fill="${G}"/><path d="M45 34V27M19.5 33V28" stroke="${F}" stroke-width="2"/>${fl(45,24,P,3.8)}${fl(19.5,25.5,Y,3.2)}<path d="M32 42.5Q29.5 39.5 27.5 42Q26.5 45 32 49Q37.5 45 36.5 42Q34.5 39.5 32 42.5Z" fill="${P}"/>`,
stool:`${ln('M19.5 47L16 60',E,5)}${ln('M44.5 47L48 60',E,5)}${ln('M32 50V60',E,5)}<ellipse cx="32" cy="45.5" rx="17" ry="6" fill="${W}"/><ellipse cx="32" cy="43.5" rx="13.5" ry="4" fill="${R}"/><path d="M14 5H42Q48 5 48 11V19Q48 25 42 25H28L21 32V25H14Q8 25 8 19V11Q8 5 14 5Z" fill="${I}"/><g fill="${K}" stroke="none"><circle cx="20" cy="15" r="1.8"/><circle cx="28" cy="15" r="1.8"/><circle cx="36" cy="15" r="1.8"/></g>`,
triangle:`<path d="M8 56V10Q8 7 10.5 9.5L55 52Q58 56 54 56Z" fill="${Y}"/><path d="M18 47V30L36 47Z" fill="${C}"/><path d="M8 20H12M8 29H12M8 38H12M8 47H12M17 56V52M26 56V52M35 56V52M44 56V52" stroke-width="1.2"/><g stroke-width="1"><circle cx="20.5" cy="25.5" r="2.3" fill="${R}"/><circle cx="30" cy="34.5" r="2.3" fill="${B}"/><circle cx="39.5" cy="43.5" r="2.3" fill="${G}"/></g>`,
clock:`<circle cx="32" cy="6.5" r="2.8"/><circle cx="32" cy="33.5" r="24" fill="${D}"/><circle cx="32" cy="33.5" r="19.5" fill="${C}"/><g stroke="none">${[[32,18.5,R],[42.6,22.9,O],[47,33.5,Y],[42.6,44.1,G],[32,48.5,F],[21.4,44.1,B],[17,33.5,U],[21.4,22.9,P]].map(a=>`<circle cx="${a[0]}" cy="${a[1]}" r="2.3" fill="${a[2]}"/>`).join('')}</g><path d="M32 33.5V23M32 33.5L39.5 38" stroke-width="2.2"/><circle cx="32" cy="33.5" r="1.9" fill="${K}"/>`,
lighthouse:`<path d="M8 58.5Q32 49 56 58.5Z" fill="${G}"/><path d="M22 14L7 10.5M22 18L7 21.5M42 14L57 10.5M42 18L57 21.5" stroke="${Y}" stroke-width="1.8"/><path d="M22.5 56L26 24H38L41.5 56Z" fill="${I}"/><path d="M24.5 37.5H39.5L40.5 46.5H23.5Z" fill="${R}"/><rect x="23" y="20.5" width="18" height="4.5" rx="1.8" fill="${D}"/><rect x="26.5" y="11.5" width="11" height="9" rx="1" fill="${Y}"/><path d="M24.5 12L32 4.5L39.5 12Z" fill="${R}"/><path d="M29.5 56V51.5Q32 49 34.5 51.5V56" fill="${E}"/>`,
dart:`${ln('M22 42L14.5 60',E,5)}${ln('M42 42L49.5 60',E,5)}${ln('M32 44V60',E,5)}<circle cx="32" cy="26" r="21" fill="${R}"/><circle cx="32" cy="26" r="14.5" fill="${I}"/><circle cx="32" cy="26" r="8" fill="${R}"/><circle cx="32" cy="26" r="2.7" fill="${Y}"/><path d="M33.5 24.5L49 9" stroke-width="2.2"/><path d="M47.5 10.5L47 5L52.5 5.5L55.5 2.5L55.5 8.5L53 11Z" fill="${B}"/>`,
mirror:`<path d="M32 10L24 4.5V13.5ZM32 10L40 4.5V13.5Z" fill="${P}"/><ellipse cx="32" cy="36" rx="20" ry="23.5" fill="${W}"/><ellipse cx="32" cy="36" rx="15" ry="18.5" fill="${GL}"/><g opacity=".5"><circle cx="27.5" cy="35" r="1.4" fill="${K}" stroke="none"/><circle cx="36.5" cy="35" r="1.4" fill="${K}" stroke="none"/><path d="M28 40.5Q32 44 36 40.5"/></g>${hl('M22.5 30Q24 23 30 20.5')}<circle cx="32" cy="10" r="2.4" fill="${P}"/>`,
hourglass:`<path d="M15 12V52M49 12V52" stroke="${E}" stroke-width="2.2"/><path d="M17.5 12H46.5Q46.5 27 34.5 32Q46.5 37 46.5 52H17.5Q17.5 37 29.5 32Q17.5 27 17.5 12Z" fill="${GL}"/><g stroke="none" fill="${Y}"><path d="M21.5 20H42.5Q40 27 32 30.5Q24 27 21.5 20Z"/><path d="M20.5 51Q24 42.5 32 41Q40 42.5 43.5 51Z"/></g><path d="M32 30V42" stroke="${Y}" stroke-width="1.6"/><rect x="11" y="5" width="42" height="7" rx="3.5" fill="${D}"/><rect x="11" y="52" width="42" height="7" rx="3.5" fill="${D}"/>${hl('M22 15Q22.5 19 24.5 22')}`,
pyramid:`<path d="M32 6L37 16H27Z" fill="${R}"/><path d="M27 16H37L41.5 25H22.5Z" fill="${O}"/><path d="M22.5 25H41.5L46 34H18Z" fill="${Y}"/><path d="M18 34H46L50 42H14Z" fill="${G}"/><path d="M14 42H50L54 50H10Z" fill="${B}"/><path d="M10 50H54L58 58H6Z" fill="${U}"/>${hl('M29.5 20.5L26 27.5M22 37L20 41')}`,
globe:`<rect x="21" y="54.5" width="22" height="4.5" rx="2.2" fill="${D}"/><path d="M32 54.5V47.5"/><path d="M13.5 11Q5 33 23 48" stroke="${E}" stroke-width="2.4"/><circle cx="33" cy="27.5" r="19" fill="${B}"/><g stroke="none" fill="${G}"><path d="M24 16.5Q30 12 35 16.5Q36 22.5 30 24.5Q26 27.5 22.5 23.5Q21.5 19.5 24 16.5Z"/><path d="M37 28.5Q44 26 47.5 30.5Q47 37.5 41.5 40Q36.5 37.5 37 28.5Z"/><path d="M22 33.5Q26 32.5 27 36.5Q25 40.5 22 38.5Z"/></g><circle cx="33" cy="27.5" r="19"/>${hl('M19 22Q17.5 27 18.5 32')}`,
gavel:`<rect x="8" y="51" width="40" height="8" rx="3.5" fill="${D}"/><g transform="rotate(-32 30 26)"><rect x="27" y="29" width="6" height="25" rx="3" fill="${E}"/><rect x="14" y="14" width="32" height="16" rx="5" fill="${W}"/><path d="M21 14V30M39 14V30"/><path d="M24 18H36" stroke="#fff" stroke-opacity=".7"/></g>`,
rocker:`${ln('M6 54.5Q32 66 58 54.5',E,5)}<path d="M19 44L16.5 57.5M45 44L47.5 57.5" stroke="${E}" stroke-width="2.6"/><path d="M13 10Q19 5.5 25 10L27 40H17Q12 26 13 10Z" fill="${W}"/><path d="M17.5 13L20 38M22 12.5L23.8 38" stroke-opacity=".4"/><path d="M26 29H45Q49 29 48.5 33L47.5 38" stroke="${E}" stroke-width="2.6"/><rect x="15" y="38" width="36" height="7" rx="3.5" fill="${W}"/><path d="M19 38Q32 30 47 38Z" fill="${P}"/>`,
rubric:`<rect x="11" y="9" width="42" height="50" rx="4.5" fill="${D}"/><rect x="15" y="14" width="34" height="41" rx="2" fill="${I}"/><rect x="23" y="4.5" width="18" height="9" rx="3.5" fill="${S}"/><path d="M19 24L21.5 27L26 21M19 34L21.5 37L26 31M19 44L21.5 47L26 41" stroke="${F}" stroke-width="2.3"/><path d="M30 24.5H45M30 34.5H45M30 44.5H40" stroke-opacity=".5" stroke-width="1.5"/>`,
inkstone:`<rect x="4" y="42" width="36" height="15" rx="4.5" fill="#9a97a6"/><ellipse cx="22" cy="48" rx="12" ry="4" fill="${N}"/>${ln('M56 6L34 37',W,5.4)}<path d="M36.5 39L31.5 35.5Q25.5 40.5 23.5 48Q31.5 46.5 36.5 39Z" fill="${N}"/><rect x="45" y="46" width="15" height="11" rx="2.2" fill="${N}"/><path d="M49.5 49.5V53.5M55.5 49.5V53.5" stroke="${Y}" stroke-width="1.5"/>`,
lantern:`<path d="M32 1.5V7M32 53V58"/><rect x="24" y="6.5" width="16" height="5.5" rx="2" fill="${D}"/><ellipse cx="32" cy="30" rx="19" ry="18.5" fill="${R}"/><path d="M32 11.5V48.5M22.5 14.5Q15 30 22.5 45.5M41.5 14.5Q49 30 41.5 45.5" stroke-opacity=".3"/><rect x="24" y="48" width="16" height="5" rx="2" fill="${D}"/><path d="M29 57H35L36.5 63H27.5Z" fill="${Y}"/>${hl('M20.5 23Q18.5 29.5 20 36')}`,
flag:`<ellipse cx="16" cy="58.5" rx="9" ry="2.8" fill="${D}"/>${ln('M16 57V9',W,5)}<circle cx="16" cy="6.5" r="3.3" fill="${Y}"/><path d="M18.6 11Q28 7 36 11T54 11L49.5 21L54 31Q44 35 36 31T18.6 31Z" fill="${G}"/><path d="M33 15.2L34.9 19.2L39.2 19.6L36 22.5L37 26.8L33 24.5L29 26.8L30 22.5L26.8 19.6L31.1 19.2Z" fill="${Y}" stroke-width="1"/>`,
rainbow:`<g stroke-width="5.5"><path d="M6 56V46A26 26 0 0 1 58 46V56" stroke="${R}"/><path d="M11.5 56V46A20.5 20.5 0 0 1 52.5 46V56" stroke="${Y}"/><path d="M17 56V46A15 15 0 0 1 47 46V56" stroke="${G}"/><path d="M22.5 56V46A9.5 9.5 0 0 1 41.5 46V56" stroke="${B}"/></g><path d="M3.2 56V46A28.8 28.8 0 0 1 60.8 46V56M25.3 56V46A6.7 6.7 0 0 1 38.7 46V56"/><ellipse cx="14" cy="57" rx="12" ry="4.8" fill="${G}"/><ellipse cx="50" cy="57" rx="12" ry="4.8" fill="${G}"/><g stroke-width="1">${fl(9,55,P,2.6)}${fl(18,56.5,I,2.4)}${fl(46,56.5,Y,2.4)}${fl(55,55,P,2.6)}</g>`,
pinwheel:`${ln('M32 26V60',W,5)}<g class="h3-spin">${[[R,0],[Y,90],[B,180],[G,270]].map(a=>`<path d="M32 24V5Q45.5 8 44.5 20Z" fill="${a[0]}" transform="rotate(${a[1]} 32 24)"/>`).join('')}</g><circle cx="32" cy="24" r="3.2" fill="${I}"/>`
};
const SICON={
bamboo:`<path d="M32 11Q36 3.5 43 5" stroke="${R}"/><rect x="24" y="8" width="16" height="44" rx="3.5" fill="#d9dea6"/><path d="M24 20H40M24 41H40" stroke-opacity=".45"/><path d="M32 25V36" stroke-opacity=".5" stroke-dasharray="3 2"/><circle cx="32" cy="13.5" r="1.9" fill="${I}"/><path d="M32 52V56"/><path d="M29 56H35L36.5 62.5H27.5Z" fill="${R}"/>`,
apricot:`<path d="M8 58Q26 45 34 31T56 8M29.5 38Q22 32.5 15 33.5" stroke="${E}" stroke-width="2.8"/><g stroke-width="1.2">${bl(46,19,8.5)}${bl(27,42,7.5)}${bl(14,31,5.5)}<circle cx="55" cy="9" r="3" fill="${P}"/></g>`,
seed:`<path d="M32 37Q31 22 25.5 11M32 37Q33.5 21 40.5 9M32 37Q28 27 18.5 22.5M32 37Q37 28 46.5 23.5M32 37V17" stroke="${F}" stroke-width="2.6"/><path d="M17 41H47L43.5 58H20.5Z" fill="${R}"/><rect x="14.5" y="35.5" width="35" height="6.5" rx="3" fill="${R}"/>${hl('M21.5 45.5L22.8 53')}`,
lamp:`<circle cx="10" cy="41" r="5.2"/><path d="M23 53L21 59H39L37 53"/><path d="M12 42Q13 54 30 54Q44 54 48.5 47L57 41L47 38.5Q40 34.5 27 35.5Q13 36.5 12 42Z" fill="${D}"/><path d="M55 39Q49 30.5 55.5 21Q61.5 30.5 55 39Z" fill="${Y}"/><path d="M55.2 37.5Q52.5 33 55.4 28.5Q58 33 55.2 37.5Z" fill="${R}" stroke="none"/>${hl('M18.5 41Q24 38.5 31 38.5')}`,
olive:`<path d="M8 57Q28 43 56 10" stroke="${E}" stroke-width="2.6"/>${[[20,38,-65],[25,50,-20],[32,29,-70],[38,41,-22],[44,19,-72],[50,29,-25]].map(a=>`<ellipse cx="${a[0]}" cy="${a[1]}" rx="8" ry="3.6" transform="rotate(${a[2]} ${a[0]} ${a[1]})" fill="#a9c487"/>`).join('')}<ellipse cx="33" cy="48.5" rx="4" ry="5" fill="${N}"/><ellipse cx="46" cy="38" rx="3.6" ry="4.6" fill="${N}"/>`,
acorn:`<path d="M32 13Q32 7 36.5 5"/><path d="M19 28Q18 52 32 58.5Q46 52 45 28Z" fill="${W}"/><path d="M15 30Q14 13 32 13Q50 13 49 30Q32 34.5 15 30Z" fill="${E}"/><path d="M20 20Q32 23 44 20M17 25.5Q32 29 47 25.5M26 15.5V31.5M38 15.5V31.5" stroke-opacity=".3"/>${hl('M24 38Q23.5 45 27 50')}`,
wrench:`<g transform="rotate(-42 32 32)"><path d="M26 22H38V54Q38 60 32 60Q26 60 26 54Z" fill="${S}"/><path d="M21 5H27V13H37V5H43Q46 16 38 22H26Q18 16 21 5Z" fill="${S}"/><circle cx="32" cy="53" r="2.5" fill="${I}"/><path d="M29.5 26V46" stroke="#fff" stroke-opacity=".7"/></g>`,
cups:`<path d="M12 8H26V54Q26 57 23 57H15Q12 57 12 54Z" fill="${GL}"/><path d="M12 26H26V54Q26 57 23 57H15Q12 57 12 54Z" fill="${B}"/><path d="M34 33H60V54Q60 57 57 57H37Q34 57 34 54Z" fill="${GL}"/><path d="M34 41.5H60V54Q60 57 57 57H37Q34 57 34 54Z" fill="${B}"/><path d="M22 14H26M22 20H26M56 37H60" stroke-width="1.2"/>${hl('M15.5 30V48M38 45V52')}`,
cube:`<rect x="7" y="34" width="24" height="24" rx="4" fill="${R}"/><rect x="33" y="34" width="24" height="24" rx="4" fill="${B}"/><path d="M19.5 34L32 12L44.5 34Z" fill="${Y}"/><circle cx="19" cy="46" r="4.5" fill="${I}"/><rect x="41" y="42" width="8" height="8" rx="1.5" fill="${I}"/>${hl('M29 22.5L25.5 28.5')}`,
ladder:`${ln('M20 6L13 58',W,5.4)}${ln('M44 6L51 58',W,5.4)}<path d="M18.5 17H45.5M17 29H47M15.5 41H48.5M14.3 51H49.7" stroke="${E}" stroke-width="2.6"/>`,
feather:`<path d="M14 56Q8 28 38 8Q58 22 36 46Q24 56 14 56Z" fill="#e3e8f0"/><path d="M38 8Q52 20 44 34Q40 22 38 8Z" fill="${S}" stroke="none"/><path d="M14 56Q8 28 38 8Q58 22 36 46Q24 56 14 56Z"/><path d="M9 61Q24 34 38 8"/><path d="M19 43L30 41M23.5 34L35 30.5M29 25L39.5 21" stroke-opacity=".4"/>`,
minipyr:`<path d="M32 7L37.2 17H26.8Z" fill="${U}"/><path d="M26.8 17H37.2L42.4 27H21.6Z" fill="${B}"/><path d="M21.6 27H42.4L47.6 37H16.4Z" fill="${G}"/><path d="M16.4 37H47.6L52.8 47H11.2Z" fill="${Y}"/><path d="M11.2 47H52.8L58 57H6Z" fill="${R}"/>${hl('M28.5 21.5L25.5 27.5M20 40.5L18 44')}`,
shell:`<path d="M12 38Q8 14 34 12Q58 14 54 38Q50 56 32 54Q14 54 12 38Z" fill="${P}"/><path d="M33 36Q38 31 42 36Q44 43 35 45Q24 45 24 33Q25 22 37 22Q50 24 48 38"/>${hl('M17 31Q18 21 27 17.5')}`,
star:`<path d="M32 5L39.5 23.5L59.5 25L44 38L49 57.5L32 47L15 57.5L20 38L4.5 25L24.5 23.5Z" fill="${Y}"/><g stroke="none">${[R,O,G,F,B,U,P,I].map((c,k)=>{const a=k*.7854;return `<circle cx="${(32+Math.cos(a)*8.5).toFixed(1)}" cy="${(33+Math.sin(a)*8.5).toFixed(1)}" r="2.5" fill="${c}"/>`}).join('')}</g>`,
note:`<path d="M12 10H43L54 21V55H12Z" fill="${I}"/><path d="M43 10V21H54Z" fill="${C}"/><path d="M27 31Q27 25 32.5 25Q38 25 38 30Q38 33.5 33 36V39.5" stroke="${R}" stroke-width="2.6"/><circle cx="33" cy="45.5" r="1.9" fill="${R}" stroke="none"/><path d="M18 17H34" stroke-opacity=".35"/>`
};return [ICON,SICON]})();
const H3G0=`stroke="${H3K}" stroke-opacity=".62" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
const h3Icon=(id,sz,souv)=>`<svg viewBox="-4 -3 72 72" width="${sz||48}" height="${sz||48}" aria-hidden="true" focusable="false"><g ${H3G0}>${h3Cut(souv?h3SouvArt(id):h3FurnArt(id),6.4)}</g></svg>`;
/* 場景用：白邊粗細不隨縮放改變（約 2.3 場景單位） */
const h3IconG=(id,x,y,s,souv,cls)=>`<g transform="translate(${x},${y}) scale(${s})"><g class="${cls||''}" ${H3G0}>${h3Cut(souv?h3SouvArt(id):h3FurnArt(id),(4.6/s+1).toFixed(1),.8/s)}</g></g>`;

/* ===== 參數化紙片人物產生器 =====
   look 物件 → 人物零件。欄位說明見 tools/heal/LOOK_SCHEMA.md。
   來源順序：H3_SCH[i].look（資料）→ H3_LOOK[id]（內建 12 位）→ 依 id 自動配一個樣子。 */
const H3_PAL={skin:{light:'#fbe0c8',fair:'#f8dcbd',tan:'#eec39a',brown:'#c98f63',dark:'#8d5f43'},
 hair:{black:'#3f3b47',dark:'#4d3b33',brown:'#6b4a3a',chestnut:'#8d735f',blond:'#e3c27a',red:'#b8643e',gray:'#bdb7b0',silver:'#d2d0cd',white:'#f1eee8'},
 cloth:{blue:'#6f8fb5',navy:'#6680ad',sky:'#97c2e3',green:'#8dba95',olive:'#93a877',teal:'#8fb0a0',red:'#dd8670',pink:'#f0a8b0',purple:'#9d92c4',yellow:'#d8b262',orange:'#f0a868',brown:'#d9a86f',gray:'#8a96ab',white:'#f8f5ec',cream:'#f6f0e2',black:'#5b5665'}};
const H3_LOOK={
confucius:{skin:'fair',hair:'bun',hairColor:'black',beard:'long',outfit:'hanfu',outfitColor:'blue'},
mencius:{skin:'fair',hair:'topknot',hairColor:'#4f3a2e',beard:'goatee',outfit:'robe',outfitColor:'green'},
socrates:{skin:'#f6d3b3',hair:'bald',hairColor:'#efebe3',beard:'full',outfit:'toga',outfitColor:'cream'},
rousseau:{skin:'light',hair:'wavy',hairColor:'#f2efea',outfit:'coat',outfitColor:'olive'},
dewey:{skin:'#f9dcc0',hair:'side',hairColor:'silver',beard:'mustache',beardColor:'#c4c1bd',glasses:'round',outfit:'suit',outfitColor:'gray',tieColor:'#e28b73'},
piaget:{skin:'light',hair:'bald',hairColor:'#f3f0ea',hat:'beret',glasses:'round',acc:'pipe',outfit:'suit',outfitColor:'red',tieColor:'#4d4759'},
vygotsky:{skin:'light',hair:'short',hairColor:'#3f2f28',outfit:'suit',outfitColor:'purple',tieColor:'#4d4759'},
skinner:{skin:'#f9dcc2',hair:'bald',hairColor:'#e9e6df',glasses:'square',outfit:'labcoat',outfitColor:'sky',acc:'pigeon'},
maslow:{skin:'#f8d9bb',hair:'back',hairColor:'gray',beard:'mustache',beardColor:'#6b5a50',outfit:'cardigan',outfitColor:'brown'},
bruner:{skin:'light',hair:'back',hairColor:'white',glasses:'thick',outfit:'suit',outfitColor:'teal',tie:'bowtie',tieColor:'#97c2e3'},
gardner:{skin:'#fadcc2',hair:'tuft',hairColor:'chestnut',glasses:'oval',outfit:'suit',outfitColor:'navy',tie:'none',acc:'palette'},
kohlberg:{skin:'#f8dabd',hair:'curly',hairColor:'dark',beard:'stubble',outfit:'sweater',outfitColor:'yellow'}};
const h3Spec=(()=>{const K=H3K,C='#fbf0d9',I='#fffaf0',R='#e28b73',Y='#f3cd6e',B='#97c2e3',N='#4d4759',E='#9a6642',S='#b9c2cf';
const col=(v,t,d)=>!v?d:(H3_PAL[t][v]||v);
const mix=(h,t,f)=>{const p=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));if(!/^#[0-9a-f]{6}$/i.test(h))return h;const a=p(h),b=p(t);return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*f).toString(16).padStart(2,'0')).join('')};
const cap=(c,d)=>`<path d="${d}" fill="${c}"/>`;
const side=(c,a)=>a.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="${p[2]}" fill="${c}"/><circle cx="${100-p[0]}" cy="${p[1]}" r="${p[2]}" fill="${c}"/>`).join('');
const shirt=(c)=>`<path d="M42 67.5L50 81L58 67.5Q50 64 42 67.5Z" fill="${c||I}"/>`;
const tie=c=>`<path d="M50 71L47 75.5L50 91L53 75.5Z" fill="${c}"/>`;
const bow=c=>`<path d="M50 72L43 68V76ZM50 72L57 68V76Z" fill="${c}"/><circle cx="50" cy="72" r="2.1" fill="${c}"/>`;
const lap=`<path d="M42 67.5L45.5 86L50 81M58 67.5L54.5 86L50 81"/>`;
const rnd=(x,r)=>`<circle cx="${x}" cy="44" r="${r}" fill="#fff" fill-opacity=".3"/>`;
const GL={round:rnd(41,7.4)+rnd(59,7.4)+`<path d="M48.4 43.5Q50 42 51.6 43.5M33.6 43L27.5 41M66.4 43L72.5 41"/>`,
 oval:`<g stroke-width="1.3"><ellipse cx="41" cy="44" rx="7.6" ry="6.2" fill="#fff" fill-opacity=".28"/><ellipse cx="59" cy="44" rx="7.6" ry="6.2" fill="#fff" fill-opacity=".28"/><path d="M48.6 43.5H51.4"/></g>`};
const sq=(w,rx)=>`<g stroke="${N}" stroke-opacity="1" stroke-width="${w}"><rect x="33.5" y="38.5" width="14" height="11.5" rx="${rx}" fill="#fff" fill-opacity=".3"/><rect x="52.5" y="38.5" width="14" height="11.5" rx="${rx}" fill="#fff" fill-opacity=".3"/><path d="M47.5 43H52.5"/></g>`;
GL.square=sq(2,4);GL.thick=sq(2.8,5.5);
const collar=c=>`<path d="M40.5 68.5L51 86H54.5L62 69.5L58.5 67.5L52.5 80L44 67Z" fill="${c}"/>`;
const mand=(c)=>`<path d="M43.5 66.5Q50 69.5 56.5 66.5L56 72Q50 75 44 72Z" fill="${c}"/><path d="M50 74Q58 77 65 88" stroke-opacity=".5"/><g stroke-width="1"><circle cx="54.5" cy="76.5" r="1.5" fill="${Y}"/><circle cx="61" cy="82.5" r="1.5" fill="${Y}"/></g>`;
/* 髮型：回傳 [前髮, 後髮（畫在身體後面）] */
const HAIR={
 none:()=>['',''],
 bald:(h)=>[`<path d="M38 20.5Q44 16.5 50 18M52.5 17.5Q58 16.5 63 21" stroke="${mix(h,'#8a7a70',.12)}" stroke-opacity="1" stroke-width="2"/>`,side(h,[[25,38,5.5],[24.5,46.5,5]])],
 short:(h)=>[cap(h,'M25.5 41Q21.5 14 50 14.5Q78.5 14 74.5 41Q72.5 29 61 25.5Q47 31 34 27.5Q28 31 25.5 41Z'),''],
 side:(h)=>[cap(h,'M25.5 40Q23 16 50 16.5Q77 16 74.5 40Q71 28 57 26Q45 31 32 28Q27.5 32 25.5 40Z'),''],
 back:(h)=>[cap(h,'M26 39Q24 15.5 50 16Q76 15.5 74 39Q69 26.5 50 25.5Q31 26.5 26 39Z'),''],
 tuft:(h)=>[cap(h,'M25 38Q22 15 44 15Q50 12.5 58 15Q78 15 75 38Q71 27 60 26.5Q52 30 42 26.5Q30 28 25 38Z'),side(h,[[25,36,6],[24.5,45,5]])],
 curly:(h)=>[[[33,22.5,8],[67,22.5,8],[43.5,17.5,8.5],[56.5,17.5,8.5],[50,22,8]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="${p[2]}" fill="${h}"/>`).join('')+`<path d="M30 27Q50 34 70 27L66 20H34Z" fill="${h}" stroke="none"/>`,side(h,[[26,34,6.5],[25,43,4.5]])],
 wavy:(h)=>[cap(h,'M26 39Q25 16 50 16.5Q75 16 74 39Q66 27 50 29.5Q34 27 26 39Z')+`<path d="M50 17V29.5" stroke-opacity=".22"/>`,side(h,[[24.5,38,6],[23.5,47,6],[26,55.5,6]])],
 bun:(h)=>[cap(h,'M26 37Q27 17.5 50 17.5Q73 17.5 74 37Q63 27.5 50 27.5Q37 27.5 26 37Z')+`<ellipse cx="50" cy="12.5" rx="8.5" ry="7" fill="${h}"/><path d="M36.5 12.5H63.5" stroke="#c9925f" stroke-opacity="1" stroke-width="2.6"/>`,''],
 topknot:(h)=>[cap(h,'M26 37Q27 18 50 18Q73 18 74 37Q63 28 50 28Q37 28 26 37Z')+`<path d="M41.5 19.5Q41.5 5.5 50 5.5Q58.5 5.5 58.5 19.5Z" fill="#f3e3c2"/><path d="M41.6 16H58.4" stroke="${R}" stroke-opacity="1" stroke-width="2"/>`,''],
 long:(h)=>[cap(h,'M25.5 43Q22 15 50 15Q78 15 74.5 43Q72 30 60 25Q46 32 33 29Q27.5 33 25.5 43Z'),`<path d="M23.500 40Q20 13 50 13Q80 13 76.500 40L80 76Q70 82 61 72H39Q30 82 20 76Z" fill="${h}"/>`],
 bob:(h)=>[cap(h,'M26 39Q25 15 50 15Q75 15 74 39Q70 31 50 30.5Q30 31 26 39Z'),`<path d="M23 40Q20 13 50 13Q80 13 77 40L78 58Q72 64 66 58H34Q28 64 22 58Z" fill="${h}"/>`],
 updo:(h)=>[cap(h,'M25.5 41Q22 16 50 16Q78 16 74.5 41Q72 29 59 25.5Q46 31 33 28Q27.5 32 25.5 41Z'),`<circle cx="50" cy="12" r="9.500" fill="${h}"/>`],
 braid:(h)=>[cap(h,'M26 39Q25 15 50 15Q75 15 74 39Q64 26 50 28Q36 26 26 39Z'),[[24,52],[23,61],[24,70]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="${h}"/><circle cx="${100-p[0]}" cy="${p[1]}" r="5" fill="${h}"/>`).join('')]};
const HAT={
 beret:()=>`<path d="M50 12Q50 8 53 6.5"/><path d="M24.5 31Q21 12 50 11.5Q80 11 76 27.5Q64 22.5 50 23.5Q36 24.5 24.5 31Z" fill="${N}"/>`,
 futou:()=>`<path d="M13 19H87" stroke="${N}" stroke-opacity="1" stroke-width="3.4"/><path d="M31 25Q30 7 50 7Q70 7 69 25Q50 20 31 25Z" fill="${N}"/><path d="M38 15H62" stroke="#fff" stroke-opacity=".25"/>`,
 rucap:()=>`<path d="M31 25L34 7H66L69 25Q50 20 31 25Z" fill="${N}"/><path d="M50 7.500V21" stroke="#fff" stroke-opacity=".25"/>`,
 mortar:()=>`<path d="M33 18V27Q50 22 67 27V18Z" fill="${N}"/><path d="M50 4L81 13.500L50 23L19 13.500Z" fill="${N}"/><path d="M50 13.500L75 16V26" stroke="${Y}" stroke-opacity="1" stroke-width="1.6"/><circle cx="75" cy="27.500" r="2.2" fill="${Y}"/>`,
 laurel:()=>[[28,27,-60],[32,20,-40],[39,15.5,-20],[61,15.5,20],[68,20,40],[72,27,60]].map(p=>`<ellipse cx="${p[0]}" cy="${p[1]}" rx="5.2" ry="2.6" fill="#8fbf7f" transform="rotate(${p[2]} ${p[0]} ${p[1]})"/>`).join(''),
 kerchief:(c)=>`<path d="M24.500 36Q22 13 50 13Q78 13 75.500 36Q63 25 50 25Q37 25 24.500 36Z" fill="${c}"/><path d="M73 33L82 44L71 41Z" fill="${c}"/>`};
const BEARD={
 mustache:(b)=>[`<path d="M40.5 54.5Q45.5 49.5 50 52.5Q54.5 49.5 59.5 54.5Q54.5 57 50 55Q45.5 57 40.5 54.5Z" fill="${b}"/>`,1],
 goatee:(b)=>[`<path d="M46 57.5Q50 68 54 57.5Q50 59.5 46 57.5Z" fill="${b}"/><path d="M50 53Q46.5 52.3 43.5 55.5M50 53Q53.5 52.3 56.5 55.5" stroke="${b}" stroke-opacity="1" stroke-width="2"/>`,1],
 long:(b)=>[`<path d="M43.5 58Q42 72 50 82Q58 72 56.5 58Q50 61.5 43.5 58Z" fill="${b}"/><path d="M50 52.5Q45 51 40.5 56.5M50 52.5Q55 51 59.5 56.5" stroke="${b}" stroke-opacity="1" stroke-width="2.3"/>`,1],
 full:(b)=>[`<path d="M27.5 47Q24 70 38 77Q44 84 50 81Q56 84 62 77Q76 70 72.5 47Q69 55 61 54.5Q55 51.5 50 54.5Q45 51.5 39 54.5Q31 55 27.5 47Z" fill="${b}"/><path d="M35 66Q38 69 41 66M59 66Q62 69 65 66M46 74Q50 77 54 74" stroke-opacity=".28"/>`,0,`<path d="M46.5 60Q50 63.2 53.5 60"/>`],
 chin:(b)=>[`<path d="M30.500 50Q31 67 50 69Q69 67 69.500 50Q63 58.500 50 58.500Q37 58.500 30.500 50Z" fill="${b}"/>`,0,`<path d="M46.5 53Q50 55.6 53.5 53"/>`],
 stubble:(b)=>[`<path d="M33.5 53Q36 64 50 65Q64 64 66.5 53Q60 59.5 50 59.5Q40 59.5 33.5 53Z" fill="${b}" fill-opacity=".22" stroke="none"/>`,0]};
const OUT={
 hanfu:(o,a)=>collar(C)+`<path d="M28.5 98Q50 103 71.5 98" stroke="${a||'#e8c28c'}" stroke-opacity="1" stroke-width="3.2"/>`,
 robe:()=>collar(C),
 gown:(o)=>`<path d="M42 67.5Q50 74 58 67.5L56.500 71.500Q50 76 43.500 71.500Z" fill="${I}"/><path d="M50 75.500V107" stroke-opacity=".3"/><path d="M36 73Q40 90 37 106M64 73Q60 90 63 106" stroke-opacity=".22"/>`,
 toga:(o,a,sk)=>`<path d="M56 66.5Q69 69 73 85Q63 79 56 66.5Z" fill="${sk}"/><path d="M38 70Q55 82 72 98M33 77Q46 90 56 107" stroke-opacity=".3"/><circle cx="39" cy="71.5" r="2.8" fill="${Y}"/>`,
 coat:()=>`<path d="M43 67.5L39 101M57 67.5L61 101" stroke-opacity=".45"/><path d="M43 67.5Q50 73 57 67.5L55.5 85Q50 89.5 44.5 85Z" fill="${I}"/><path d="M46 75Q50 78 54 75M46.5 81Q50 84 53.5 81" stroke-opacity=".3"/><g stroke-width="1"><circle cx="35" cy="84" r="1.6" fill="${Y}"/><circle cx="34.5" cy="94" r="1.6" fill="${Y}"/><circle cx="65" cy="84" r="1.6" fill="${Y}"/><circle cx="65.5" cy="94" r="1.6" fill="${Y}"/></g>`,
 suit:(o,a,sk,t)=>shirt()+(t==='none'?'':t==='bowtie'?bow(a||B):tie(a||R))+lap,
 shirt:()=>`<path d="M42 67.5L46 78L50 73L54 78L58 67.5Q50 64 42 67.5Z" fill="${I}"/><path d="M50 74V106" stroke-opacity=".28"/><g stroke-width="1"><circle cx="50" cy="84" r="1.3" fill="${I}"/><circle cx="50" cy="94" r="1.3" fill="${I}"/></g>`,
 labcoat:(o,a,sk,t)=>shirt(o)+(t==='none'?'':`<path d="M50 72L48 75.5L50 84L52 75.5Z" fill="${a||R}"/>`)+`<path d="M42 67.5L36.5 78L46 89L50 81ZM58 67.5L63.5 78L54 89L50 81Z" fill="${I}"/><path d="M61 97H69M63.5 97V91.5" stroke-opacity=".6"/>`,
 cardigan:()=>shirt(C)+`<path d="M42 67.5L50 96L58 67.5"/><g stroke-width="1"><circle cx="50" cy="100" r="1.7" fill="${E}"/></g>`,
 sweater:(o)=>`<path d="M40 66.5Q50 62 60 66.5L59 74Q50 77.5 41 74Z" fill="${mix(o,'#ffffff',.3)}"/><path d="M45 67V75M50 66.5V76M55 67V75" stroke-opacity=".3"/>`,
 dress:(o,a)=>`<path d="M40.500 67.500Q50 79 59.500 67.500Q57 66 55 66.500Q50 73 45 66.500Q43 66 40.500 67.500Z" fill="${I}"/><circle cx="50" cy="79" r="2.2" fill="${a||Y}"/><path d="M33 96Q50 101 67 96" stroke-opacity=".25"/>`,
 qipao:(o)=>mand(mix(o,'#ffffff',.35)),
 changshan:(o)=>mand(mix(o,'#ffffff',.35))};
const ACC={
 pigeon:()=>['after',`<path d="M82 69L90.5 67L85.5 73.5Z" fill="${S}"/><path d="M67.5 73Q65.5 62.5 74 61.5Q82.5 61.5 84.5 70.5Q78 76 67.5 73Z" fill="${S}"/><circle cx="71.5" cy="59" r="4.8" fill="${S}"/><path d="M67 58.3L63 59.6L67 61Z" fill="${Y}"/><circle cx="70.8" cy="58.4" r="1" fill="${K}" stroke="none"/><path d="M72 68Q76 71 80 68.5" stroke-opacity=".4"/>`],
 pipe:()=>['face',`<path d="M54.5 57.5H65.5" stroke="${E}" stroke-opacity="1" stroke-width="2.8"/><rect x="62.4" y="52" width="6.6" height="6.4" rx="1.8" fill="${E}"/>`],
 palette:()=>['cloth',`<g stroke="none">${['#e28b73','#f0a868','#f3cd6e','#a5cf9b','#6dab78','#97c2e3','#bbaade','#f4b6be'].map((c,k)=>`<circle cx="${61+(k%4)*3.4}" cy="${78+(k>>2)*3.4}" r="1.4" fill="${c}"/>`).join('')}</g>`],
 medal:(a)=>['cloth',`<path d="M62 77L65 84L68 77Z" fill="${a||R}"/><circle cx="65" cy="86.500" r="3.2" fill="${Y}"/>`],
 flower:(a)=>['hat',`<g stroke-width="1">${[0,1,2,3,4].map(k=>{const t=k*1.2566-1.57;return `<circle cx="${(69+Math.cos(t)*3.3).toFixed(1)}" cy="${(25+Math.sin(t)*3.3).toFixed(1)}" r="2.9" fill="${a||'#f4b6be'}"/>`}).join('')}<circle cx="69" cy="25" r="2" fill="${Y}"/></g>`],
 scroll:(a)=>['after',`<g transform="rotate(-18 80 90)"><rect x="75.500" y="74" width="9" height="28" rx="4.500" fill="#f6ecd0"/><path d="M75.500 85H84.500V91H75.500Z" fill="${a||R}"/></g>`],
 fan:(a)=>['after',`<path d="M76 97L66.500 78Q78 70 89.500 78Z" fill="${a||'#fbf0d9'}"/><path d="M76 97L72 75.500M76 97L80 75.500M76 97L86 76.500" stroke-opacity=".35"/><circle cx="76" cy="97" r="1.6" fill="${E}"/>`],
 quill:(a)=>['after',`<path d="M70 100Q73 80 86 66Q88 82 74 96Z" fill="${a||'#fffaf0'}"/><path d="M70 100Q76 84 85 68" stroke-opacity=".4"/>`],
 staff:()=>['after',`<path d="M82.500 108V64" stroke="${E}" stroke-opacity="1" stroke-width="3.2"/><circle cx="82.500" cy="62" r="3.4" fill="${Y}"/>`]};
const auto=id=>{let n=7;for(let i=0;i<id.length;i++)n=(n*31+id.charCodeAt(i))>>>0;const p=(a)=>a[(n=(n*1103515245+12345)>>>0)%a.length];
 return {skin:p(['light','fair','#f8d9bb']),hair:p(['short','side','back','tuft']),hairColor:p(['black','dark','brown','chestnut','gray','silver']),beard:p(['none','none','none','mustache','goatee']),glasses:p(['none','none','round','square']),outfit:p(['suit','suit','gown','cardigan','shirt']),outfitColor:p(['blue','navy','green','olive','teal','red','purple','yellow','brown','gray'])}};
const memo={};
return id=>{const key=typeof id==='string'?id:null;if(key&&memo[key])return memo[key];
 let L=typeof id==='object'&&id?id:null;if(!L){const sc=(typeof H3_SCH!=='undefined')&&H3_SCH.find(x=>x.id===id);L=(sc&&sc.look)||H3_LOOK[id]||auto(String(id))}
 const f=L.gender==='f',sk=col(L.skin,'skin','#fbe0c8');
 let hs=L.hair===true?'short':(L.hair||(f?'long':'short'));if(!HAIR[hs])hs=({cap:'short',bare:'none'})[hs]||'short';
 const hc=col(L.hairColor,'hair',hs==='bald'?'#efebe3':'#4d3b33');
 let ot=L.outfit||'suit';if(!OUT[ot])ot='suit';
 let o=col(L.outfitColor,'cloth',ot==='labcoat'?'#97c2e3':'#8a96ab');const robe=ot==='labcoat'?'#f8f5ec':o;
 let acc=[].concat(L.acc||[]).filter(Boolean),hat=L.hat||'',tk=L.tie||'tie';
 acc=acc.filter(a=>{if(a==='beret'){hat=hat||'beret';return 0}if(a==='bowtie'){tk='bowtie';return 0}return !!ACC[a]});
 const ac=L.accColor?col(L.accColor,'cloth'):'',tc=L.tieColor?col(L.tieColor,'cloth'):'';
 const [front,back]=HAIR[hs](hc);
 const c={sk,robe,back,hair:front,cloth:OUT[ot](o,ot==='hanfu'?ac:tc,sk,tk),face:'',after:'',hat:'',f,brow:mix(hc,'#6b5a50',/^#(e|f|d|c)/i.test(hc)?.45:.1),bw:2.1};
 let g=L.glasses===true?'round':(L.glasses||'none');if(GL[g]){c.face+=GL[g];c.by=-3.4}
 const bd=L.beard&&BEARD[L.beard]?BEARD[L.beard](col(L.beardColor,'hair',hc)):null;
 if(bd){c.beard=bd[0];c.nm=bd[1];if(bd[2])c.mouth=bd[2];if(L.beard==='full')c.face+=`<ellipse cx="50" cy="49.5" rx="3.6" ry="3" fill="${mix(sk,'#c9825f',.3)}"/>`}
 if(hat&&HAT[hat]){c.hat=HAT[hat](col(L.hatColor,'cloth',R));if(hat==='beret')c.brow=0}
 acc.forEach(a=>{const r=ACC[a](ac);c[r[0]]+=r[1]});
 if(f)c.face+=`<path d="M37.6 42L35.400 40.400M62.400 42L64.600 40.400" stroke="#4a3428" stroke-opacity="1" stroke-width="1.3"/>`;
 if(key)memo[key]=c;return c}})();
function h3Char(id,mode,cls){const c=h3Spec(id);if(!c)return'';const K=H3K,sk=c.sk,z=mode==='z'||mode==='daze',bk=mode==='book',tea=mode==='tea',still=/h3-still/.test(cls||'');
 const eyes=z?`<path d="M37.8 45Q41 47.6 44.2 45M55.8 45Q59 47.6 62.2 45"/>`:`<g class="h3-eye"${bk?' transform="translate(0,1.6)"':''} stroke="none"><ellipse cx="41" cy="44" rx="2.5" ry="3.1" fill="#4a3428"/><ellipse cx="59" cy="44" rx="2.5" ry="3.1" fill="#4a3428"/><circle cx="41.8" cy="43" r=".9" fill="#fff"/><circle cx="59.8" cy="43" r=".9" fill="#fff"/></g>`;
 const by=37.5+(c.by||0),brow=c.brow===0?'':`<path d="M37 ${by}Q41 ${by-2.2} 45 ${by}M55 ${by}Q59 ${by-2.2} 63 ${by}" stroke="${c.brow||'#8a6a58'}" stroke-opacity="1" stroke-width="${c.bw||1.9}"/>`;
 const mouth=c.nm?'':(c.mouth||(c.f?`<path d="M46.5 53.5Q50 57 53.5 53.5" stroke="#c9634c" stroke-opacity=".9"/>`:`<path d="M46.5 53.5Q50 56.6 53.5 53.5"/>`));
 const hand=(x,y)=>`<circle cx="${x}" cy="${y}" r="4.6" fill="${sk}"/>`;
 let prop;
 if(tea)prop=`<g class="h3-sip"><path class="h3-steam nx" d="M47 80Q45 76.5 47 73M53 80Q51 76.5 53 73" stroke="#fff" stroke-opacity=".85" stroke-width="1.4"/><path d="M43 84H57L55.5 94Q50 96 44.5 94Z" fill="#fffaf0"/><path d="M43.6 88H56.4" stroke="#97c2e3" stroke-width="1.8"/><path d="M30.5 80Q29 91 37 92.5M69.5 80Q71 91 63 92.5" stroke-opacity=".55"/>${hand(40,90)}${hand(60,90)}</g>`;
 else if(bk)prop=`<g class="h3-read"><path d="M50 84Q42 80 33 83V97Q42 94 50 98Z" fill="#fffaf0"/><path d="M50 84Q58 80 67 83V97Q58 94 50 98Z" fill="#fffaf0"/><path d="M37 87.5Q42 86 46.5 88M37 91.5Q42 90 46.5 92M53.5 88Q58 86 63 87.5M53.5 92Q58 90 63 91.5" stroke-opacity=".35" stroke-width="1.1"/><path d="M33 97Q42 94 50 98Q58 94 67 97" stroke="#e28b73" stroke-width="2.6"/>${hand(32.5,92)}${hand(67.5,92)}</g>`;
 else prop=`<path d="M30.5 80Q29.5 92.5 39 94M69.5 80Q70.5 92.5 61 94" stroke-opacity=".55"/>`+hand(42.5,91.5)+hand(57.5,91.5);
 const zz=z?`<g class="h3-zz nx" stroke="none" fill="${K}" font-family="ui-rounded,system-ui,sans-serif" font-weight="700"><text x="77" y="27" font-size="10">z</text><text x="83" y="17" font-size="14">Z</text></g>`:'';
 const inner=`${c.back||''}<path d="M27 106Q22 82 36 71Q50 64 64 71Q78 82 73 106Q50 111.5 27 106Z" fill="${c.robe}"/><path d="M62 72Q74 82 71.5 105Q66 107 60 108Q68 90 62 72Z" fill="${K}" fill-opacity=".1" stroke="none"/>${c.cloth||''}<g class="${z?'h3-nod':bk?'h3-look':''}"><circle cx="26" cy="45" r="4" fill="${sk}"/><circle cx="74" cy="45" r="4" fill="${sk}"/><ellipse cx="50" cy="41" rx="24.5" ry="23" fill="${sk}"/>${c.hair||''}<g stroke="none" fill="#f28f8f" opacity="${c.f?.55:.42}"><ellipse cx="34" cy="51.5" rx="4.6" ry="2.9"/><ellipse cx="66" cy="51.5" rx="4.6" ry="2.9"/></g>${eyes}${brow}${c.face||''}${c.beard||''}${mouth}${c.hat||''}</g>${c.after||''}${prop}${zz}`;
 /* 靜態（圖鑑、縮圖）只畫白邊＋本體兩層，近百位也不重 */
 return `<g class="h3-wob ${cls||''}" stroke="${K}" stroke-opacity=".7" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" fill="none">${still?'':`<ellipse cx="52" cy="108" rx="27" ry="3.6" fill="#2e2018" opacity=".2" stroke="none"/>`}<g class="h3-flip">${still?`<g class="h3w" style="--h3w:6.6px">${inner}</g><g class="h3f">${inner}</g>`:h3Cut(inner,6.6,1.1)}</g></g>`}
/* 紀念小物通用樣板：H3_SOUV 的項目可帶 {icon:'scroll',color:'red'}，不必另外畫圖。見 tools/heal/LOOK_SCHEMA.md */
const H3_SGEN=(()=>{const C='#fbf0d9',D='#c9925f',E='#9a6642',Y='#f3cd6e',I='#fffaf0',F='#6dab78',G='#a5cf9b';
const pet=(x,y,r,c)=>[0,1,2,3,4].map(k=>{const t=k*1.2566-1.5708;return `<circle cx="${(x+Math.cos(t)*r*.62).toFixed(1)}" cy="${(y+Math.sin(t)*r*.62).toFixed(1)}" r="${(r*.5).toFixed(1)}" fill="${c}"/>`}).join('')+`<circle cx="${x}" cy="${y}" r="${(r*.34).toFixed(1)}" fill="${Y}"/>`;
return {
scroll:c=>`<rect x="15" y="21" width="34" height="24" fill="${C}"/><path d="M23 29H41M23 35H41M23 41H33" stroke-opacity=".4"/><rect x="9" y="17" width="9" height="32" rx="4.500" fill="${c}"/><rect x="46" y="17" width="9" height="32" rx="4.500" fill="${c}"/>`,
book:c=>`<path d="M15 13H45Q50 13 50 18V52H20Q15 52 15 47Z" fill="${c}"/><path d="M20 44H50V52H20Q16 52 16 48Q16 44 20 44Z" fill="${I}"/><rect x="23" y="20" width="19" height="10" rx="2" fill="${C}"/><path d="M27 25H38" stroke-opacity=".4"/>`,
leaf:c=>`<path d="M15 49Q12 22 47 12Q53 44 23 52Q18 53 15 49Z" fill="${c}"/><path d="M12 56Q24 38 43 17M25 39L23 29M32 30L31 21M28 35L39 36M35 26L45 27" stroke-opacity=".45"/>`,
flower:c=>`<path d="M32 34Q30 46 32 58" stroke="${F}" stroke-opacity="1" stroke-width="3"/><path d="M32 48Q22 44 20 36Q30 38 32 48Z" fill="${G}"/><path d="M32 52Q42 48 44 40Q34 42 32 52Z" fill="${G}"/>${pet(32,22,17,c)}`,
cup:c=>`<ellipse cx="30" cy="51" rx="22" ry="4.500" fill="${C}"/><path d="M44 27Q55 27 53 36Q51 43 42 42" stroke-width="3" stroke-opacity="1" stroke="${c}"/><path d="M15 23H45L42 44Q30 51 18 44Z" fill="${c}"/><ellipse cx="30" cy="23" rx="15" ry="3.600" fill="${I}"/><path d="M26 15Q24 11 26 7M33 15Q31 11 33 7" stroke="#fff" stroke-opacity=".9" class="nx"/>`,
key:c=>`<path d="M30 29H55V36H50V42H44V36H30Z" fill="${c}"/><circle cx="20" cy="32" r="12" fill="${c}"/><circle cx="20" cy="32" r="5" fill="${I}"/>`,
medal:c=>`<path d="M21 8H33L37 30H27ZM43 8H31L27 30H37Z" fill="${c}"/><circle cx="32" cy="41" r="15" fill="${Y}"/><circle cx="32" cy="41" r="9.500" fill="#fbe39c"/><path d="M27 41L31 45L38 37" stroke-opacity=".6" stroke-width="2"/>`,
quill:c=>`<path d="M17 50Q17 26 48 9Q52 34 26 50Z" fill="${c}"/><path d="M11 57L22 42Q32 28 46 13M24 40L23 31M30 32L29 24M27 44L36 42M33 36L42 33" stroke-opacity=".45"/><path d="M9 59L15 51L18 54Z" fill="${E}"/>`,
gem:c=>`<path d="M20 14H44L54 27L32 54L10 27Z" fill="${c}"/><path d="M10 27H54M20 14L26 27L32 54L38 27L44 14M26 27L32 14L38 27" stroke="#fff" stroke-opacity=".6"/>`,
letter:c=>`<rect x="9" y="17" width="46" height="32" rx="3" fill="${I}"/><path d="M9 20L32 37L55 20" /><path d="M9 47L25 32M55 47L39 32" stroke-opacity=".35"/><circle cx="32" cy="38" r="6" fill="${c}"/>`,
bottle:c=>`<rect x="26" y="8" width="12" height="9" rx="2" fill="${D}"/><path d="M27 17H37V25Q48 30 48 42V50Q48 56 42 56H22Q16 56 16 50V42Q16 30 27 25Z" fill="#e4f1f6"/><path d="M17 40Q24 36 32 40T47 40V50Q47 55 42 55H22Q17 55 17 50Z" fill="${c}" stroke="none"/><path d="M22 34Q22 30 26 28" stroke="#fff" stroke-opacity=".8"/>`,
candle:c=>`<ellipse cx="32" cy="54" rx="18" ry="4.500" fill="${D}"/><rect x="23" y="26" width="18" height="28" rx="3" fill="${c}"/><path d="M27 26Q27 32 30 33" stroke="#fff" stroke-opacity=".6"/><path d="M32 26V21" /><path d="M32 6Q39 14 32 21Q25 14 32 6Z" fill="${Y}"/>`,
seal:c=>`<rect x="20" y="8" width="24" height="12" rx="5" fill="${D}"/><rect x="24" y="19" width="16" height="18" fill="${C}"/><rect x="15" y="36" width="34" height="16" rx="3" fill="${c}"/><path d="M22 44H42" stroke="#fff" stroke-opacity=".5"/><path d="M13 57H51" stroke="${c}" stroke-opacity=".7" stroke-width="2.4"/>`,
brush:c=>`<path d="M41 8L48 15L27 40L20 33Z" fill="${c}"/><path d="M20 33L27 40L24 44L16 36Z" fill="${Y}"/><path d="M16 36L24 44Q18 53 8 56Q10 45 16 36Z" fill="#4d4759"/>`,
bookmark:c=>`<path d="M18 8H46V56L32 46L18 56Z" fill="${c}"/><path d="M24 17H40M24 24H40M24 31H34" stroke="#fff" stroke-opacity=".6"/>`,
badge:c=>`<path d="M23 36L18 58L32 50L46 58L41 36Z" fill="${c}"/><circle cx="32" cy="26" r="17" fill="${Y}"/><circle cx="32" cy="26" r="11" fill="${I}"/><path d="M27 26L31 30L38 22" stroke-opacity=".6" stroke-width="2"/>`,
bell:c=>`<path d="M14 46Q20 40 20 28Q20 14 32 14Q44 14 44 28Q44 40 50 46Z" fill="${c}"/><circle cx="32" cy="11" r="3.500" fill="${Y}"/><circle cx="32" cy="51" r="4.500" fill="${D}"/><path d="M25 22Q26 18 30 17" stroke="#fff" stroke-opacity=".7"/>`,
stone:c=>`<path d="M10 46Q8 30 22 24Q30 12 42 20Q56 24 54 42Q52 54 32 54Q12 54 10 46Z" fill="${c}"/><path d="M20 34Q24 28 30 27M38 44Q44 43 47 38" stroke="#fff" stroke-opacity=".55"/>`,
gift:c=>`<rect x="12" y="26" width="40" height="28" rx="3" fill="${c}"/><rect x="9" y="18" width="46" height="10" rx="3" fill="${c}"/><path d="M28 18H36V54H28Z" fill="${I}"/><path d="M32 18Q22 6 18 13Q16 18 32 18Q42 6 46 13Q48 18 32 18" fill="${Y}"/>`}})();
const h3SouvArt=id=>{if(H3_SICON[id])return H3_SICON[id];const x=(typeof H3_SOUV!=='undefined')&&H3_SOUV.find(s=>s.id===id)||{};if(x.icon&&H3_SICON[x.icon])return H3_SICON[x.icon];
 let n=0;const k=String(id);for(let i=0;i<k.length;i++)n=(n*31+k.charCodeAt(i))>>>0;const pal=['#e28b73','#f0a868','#f3cd6e','#a5cf9b','#97c2e3','#bbaade','#f4b6be','#8fb0a0'];
 const c=x.color?(H3_PAL.cloth[x.color]||x.color):pal[n%pal.length];return (H3_SGEN[x.icon]||H3_SGEN.gift)(c)};
const h3Face=(id,sz)=>`<svg viewBox="-6 -8 112 100" width="${Math.round((sz||64)*1.12)}" height="${sz||64}" aria-hidden="true" focusable="false">${h3Char(id,'','h3-still')}</svg>`;

/* 小樹：原點在樹根（0,0），往上長。lv={i:0~8,frac} */
function h3Tree(lv){const i=lv.i,f=Math.max(0,Math.min(1,lv.frac||0)),n=v=>v.toFixed(1);
 const sh=r=>`<ellipse cx="0" cy="1.5" rx="${r}" ry="${n(r*.2)}" fill="#2e2018" opacity=".2"/>`;
 const mound=`<path d="M-21 2Q-13 -8 0 -8Q13 -8 21 2Q0 5 -21 2Z" fill="#b98a5e"/><path d="M-13 -3Q-6 -7 2 -6.5" stroke="#d3a679" stroke-width="2" stroke-linecap="round" fill="none"/>`;
 const leaf=(x,y,d,s,c)=>`<path d="M${n(x)} ${n(y)}q${n(d*6*s)} ${n(-9*s)} ${n(d*17*s)} ${n(-10*s)}q${n(-d*4*s)} ${n(10*s)} ${n(-d*17*s)} ${n(10*s)}z" fill="${c}"/>`;
 if(i===0)return sh(24)+h3Cut(mound+`<ellipse cx="0" cy="-9" rx="6.5" ry="4.8" fill="#8a5d3b" transform="rotate(-16 0 -9)"/><path d="M-2.5 -10.5Q0 -12 2.5 -10.8" stroke="#b98a5e" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M1.5 -13Q4 -17.5 1 -21" stroke="#8fcf7a" stroke-width="2.6" fill="none" stroke-linecap="round" opacity="${n(.15+f*.85)}"/>`,5,1);
 if(i===1){const h=15+f*15;return sh(24)+h3Cut(mound+`<g class="h3-sway"><path d="M0 -6Q-1.5 ${n(-h*.5)} 0 ${n(-h)}" stroke="#6dab78" stroke-width="3" fill="none" stroke-linecap="round"/>${leaf(0,-h+2,-1,.8+f*.3,'#8fcf7a')}${leaf(0,-h+1,1,.9+f*.3,'#a8d894')}</g>`,5,1)}
 if(i===2){const h=36+f*18;return sh(26)+h3Cut(mound+`<g class="h3-sway"><path d="M0 -6Q-3 ${n(-h*.5)} 1 ${n(-h)}" stroke="#6dab78" stroke-width="3.6" fill="none" stroke-linecap="round"/>${leaf(-1,-h*.35,-1,1,'#7dbb78')}${leaf(-1,-h*.5,1,1.05,'#8fcf7a')}${leaf(0,-h*.72,-1,.95,'#8fcf7a')}${leaf(0,-h*.82,1,.85,'#a8d894')}${leaf(1,-h+1,-1,.6,'#a8d894')}${leaf(1,-h,1,.55,'#bfe3a4')}</g>`,5,1)}
 const g=Math.min(1,(i-3+f)/5.2),th=44+g*64,tw=9+g*17,cr=27+g*45,cy=-(th+cr*.42);
 let s=11+i;const rnd=()=>(s=(s*9301+49297)%233280)/233280;
 let o=sh(30+g*26);
 if(i>=8)o+=`<circle cx="0" cy="${n(cy)}" r="${n(cr*1.5)}" fill="url(#h3halo)"/>`;const pre=o;o='';
 o+=`<path d="M${n(-tw/2-5)} 2Q${n(-tw/2)} ${n(-th*.25)} ${n(-tw*.3)} ${n(-th-4)}L${n(tw*.3)} ${n(-th-4)}Q${n(tw/2)} ${n(-th*.25)} ${n(tw/2+5)} 2Q0 5.5 ${n(-tw/2-5)} 2Z" fill="#a8774f"/><path d="M${n(tw*.04)} ${n(-th-4)}L${n(tw*.3)} ${n(-th-4)}Q${n(tw/2)} ${n(-th*.25)} ${n(tw/2+5)} 2L${n(tw*.12)} 3.6Q${n(tw*.22)} ${n(-th*.4)} ${n(tw*.04)} ${n(-th-4)}Z" fill="#8f6140" opacity=".5"/>`;
 if(i>=5)o+=`<ellipse cx="${n(-tw*.08)}" cy="${n(-th*.42)}" rx="${n(tw*.13)}" ry="${n(tw*.2)}" fill="#7a5236" opacity=".7"/><path d="M${n(-tw*.28)} ${n(-th*.18)}q${n(tw*.1)} -6 0 -12" stroke="#8f6140" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".6"/>`;
 if(i>=5){const sx=cr*.5,sy=cy+cr*.55,by=-th*.3;o+=`<path d="M${n(sx-6)} ${n(sy)}V${n(by)}M${n(sx+6)} ${n(sy)}V${n(by)}" stroke="#c9a27a" stroke-width="1.3"/><rect x="${n(sx-9)}" y="${n(by)}" width="18" height="4" rx="2" fill="#c9925f"/>`}
 const m=i>=5?9:7,bl=[];for(let k=0;k<m;k++){const a=k/m*6.2832+.3;bl.push([Math.cos(a)*cr*.6,cy+Math.sin(a)*cr*.5,cr*(.42+.05*((k*7)%3)),Math.cos(a),Math.sin(a)])}
 const lay=(c,dx,dy)=>`<g fill="${c}"><circle cx="${n(dx)}" cy="${n(cy+dy)}" r="${n(cr*.72)}"/>${bl.map(b=>`<circle cx="${n(b[0]+dx)}" cy="${n(b[1]+dy)}" r="${n(b[2])}"/>`).join('')}</g>`;
 let can=lay('#5d9d6b',cr*.05,cr*.1)+lay('#7dbb78',0,0)+`<g fill="#9bd08b">${bl.filter(b=>b[3]<.35&&b[4]<.45).map(b=>`<circle cx="${n(b[0]-b[2]*.16)}" cy="${n(b[1]-b[2]*.2)}" r="${n(b[2]*.62)}"/>`).join('')}<circle cx="${n(-cr*.12)}" cy="${n(cy-cr*.2)}" r="${n(cr*.42)}"/></g><g fill="#bfe3a4" opacity=".8"><circle cx="${n(-cr*.38)}" cy="${n(cy-cr*.42)}" r="${n(cr*.2)}"/><circle cx="${n(-cr*.05)}" cy="${n(cy-cr*.55)}" r="${n(cr*.14)}"/></g>`;
 can+=`<g stroke="#5d9d6b" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".55">${[[.3,.1],[-.25,.3],[.5,-.25],[-.55,-.05],[.05,-.3]].map(p=>`<path d="M${n(p[0]*cr-5)} ${n(cy+p[1]*cr)}q5 -5 10 0"/>`).join('')}</g>`;
 if(i>=6){const cnt=9+(i-6)*4;for(let k=0;k<cnt;k++){const a=rnd()*6.2832,d=Math.sqrt(rnd())*cr*.92,x=Math.cos(a)*d,y=cy+Math.sin(a)*d*.8;
  can+=(i>=7&&k%2)?`<circle cx="${n(x)}" cy="${n(y)}" r="${n(3.3+g)}" fill="#ef9366"/><circle cx="${n(x-1.2)}" cy="${n(y-1.3)}" r="1.1" fill="#fff" opacity=".7"/>`:`<circle cx="${n(x)}" cy="${n(y)}" r="${n(2.6+g)}" fill="#f9c6d0"/><circle cx="${n(x)}" cy="${n(y)}" r="1" fill="#fff6c9"/>`}}
 o+=`<g class="h3-sway">${can}</g>`;o=pre+h3Cut(o,6,1.4);
 if(i>=8)o+=`<g fill="#fff6c9">${[[-.95,-.5],[.9,-.75],[1.05,.2],[-.75,.55],[.1,-1.2]].map((p,k)=>`<path class="h3-tw" style="animation-delay:${k*.7}s" d="M${n(p[0]*cr)} ${n(cy+p[1]*cr-5)}q1 4 5 5q-4 1 -5 5q-1 -4 -5 -5q4 -1 5 -5z"/>`).join('')}</g>`;
 return o}
