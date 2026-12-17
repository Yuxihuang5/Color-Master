/* Browser-local persistence for the standalone site. */
var safeStore=(function(){
 var x=null;
 var nativeMode=!!x, cache=Object.create(null), loaded=false, dirty=Object.create(null);
 var keys=['seasonmix.cards','seasonmix.sound','seasonmix.personalBest'];
 function saveNative(key,value){
   if(!x || typeof x.setStorage!=='function')return;
   x.setStorage({key:key,data:JSON.stringify(value)}).catch(function(err){console.warn('小工具存档未确认保存',err&&err.errCode);});
 }
 var store={
  getItem:function(key){if(nativeMode)return Object.prototype.hasOwnProperty.call(cache,key)?cache[key]:null;try{return window.localStorage.getItem(key);}catch(e){return Object.prototype.hasOwnProperty.call(cache,key)?cache[key]:null;}},
  setItem:function(key,value){value=String(value);if(nativeMode){cache[key]=value;if(!loaded)dirty[key]=true;else saveNative(key,value);return;}try{window.localStorage.setItem(key,value);}catch(e){cache[key]=value;}}
 };
 store.hydrate=function(){
   if(!nativeMode || typeof x.getStorage!=='function'){loaded=true;return Promise.resolve(false);}
   return Promise.all(keys.map(function(key){return x.getStorage({key:key}).then(function(res){
     if(!dirty[key] && res && res.data!=null && res.data!==''){
       var value=JSON.parse(res.data);if(typeof value==='string')cache[key]=value;
     }
   }).catch(function(err){console.warn('小工具存档读取失败',key,err&&err.errCode);});})).then(function(){
     loaded=true;Object.keys(dirty).forEach(function(key){saveNative(key,cache[key]);});dirty=Object.create(null);return true;
   });
 };
 return store;
})();
/* Minimal compatibility for older Android WebViews. */
if(!Array.prototype.flatMap){Array.prototype.flatMap=function(fn,ctx){return this.reduce(function(a,v,i){return a.concat(fn.call(ctx,v,i,this));},[]);};}
if(!Element.prototype.replaceChildren){Element.prototype.replaceChildren=function(){while(this.firstChild)this.removeChild(this.firstChild);for(var i=0;i<arguments.length;i++){this.appendChild(typeof arguments[i]==='string'?document.createTextNode(arguments[i]):arguments[i]);}};}

const $=id=>document.getElementById(id);const solar={春:[['立春','嫩芽绿','#B9D5A1'],['雨水','烟雨青','#9CC9BC'],['惊蛰','春雷紫','#A79BCF'],['春分','新柳黄','#C8D684'],['清明','天青色','#8ABBB6'],['谷雨','牡丹粉','#E5A9B1']],夏:[['立夏','荷叶青','#60AC8C'],['小满','麦穗黄','#E4C36C'],['芒种','青梅绿','#9AB95F'],['夏至','晴空蓝','#74B4DB'],['小暑','石榴红','#DF7777'],['大暑','荷花粉','#EE9EA5']],秋:[['立秋','枫叶橘','#ED934C'],['处暑','杏仁黄','#E8B977'],['白露','秋雾蓝','#A6BDCA'],['秋分','桂花黄','#D7B55A'],['寒露','霜叶红','#C46F66'],['霜降','暮山褐','#997965']],冬:[['立冬','松烟绿','#81968B'],['小雪','月白色','#CDDBDD'],['大雪','冰川蓝','#AABDCF'],['冬至','梅影紫','#ABA0BA'],['小寒','雾凇灰','#BAC4C4'],['大寒','冬夜蓝','#788DA7']]};const seasons=Object.keys(solar);let season='春',term=0,free=false,medium='oil',best=0,strokes=[],painting=false,prev=null,selected=0,latestColor=null;const base=[['钛白','#F7F8F2'],['柠檬黄','#FFE500'],['湖蓝','#2CCFC1'],['草绿','#4DD32B'],['珊瑚红','#F77E75'],['蔚蓝','#219AF0'],['玫红','#E9447D'],['赭石','#A47C42'],['紫罗兰','#9950EA']];let paintColors=[...base];let blobs=[];const canvas=$('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});let cw=0,ch=0,dpr=1;const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const hx=c=>'#'+c.map(x=>Math.round(clamp(x,0,255)).toString(16).padStart(2,'0')).join('').toUpperCase();const mix=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);const colorName=()=>free?'自选颜色':solar[season][term][0]+' · '+solar[season][term][1];const target=()=>free?$('customColor').value:solar[season][term][2];function readCards(){try{return JSON.parse(safeStore.getItem('seasonmix.cards')||'[]')}catch{return []}}
function cardKey(t,m){return t.toUpperCase()}
function uniqueCards(){let m=new Map();for(let c of readCards()){if(!c.target)continue;let key=cardKey(c.target,c.medium||'oil');if(!m.has(key)||Number(c.score)>Number(m.get(key).score))m.set(key,c)}return [...m.values()].sort((a,b)=>new Date(b.date||0)-new Date(a.date||0))}
function persistCards(items){safeStore.setItem('seasonmix.cards',JSON.stringify(items.slice(0,80)))}
function getPersonalBest(){
 const cardsBest=uniqueCards().reduce((n,c)=>Math.max(n,Number(c.score)||0),0);
 const stored=Number(safeStore.getItem('seasonmix.personalBest'))||0;
 return Math.max(0,Math.min(100,Math.max(cardsBest,stored)));
}
function rememberPersonalBest(n){
 const old=getPersonalBest();
 const top=Math.max(n,old);
 if(top>Number(safeStore.getItem('seasonmix.personalBest')||0))safeStore.setItem('seasonmix.personalBest',String(top));
 return top;
}

function refreshBest(){let c=uniqueCards().find(c=>cardKey(c.target,c.medium||'oil')===cardKey(target(),medium));best=c?Number(c.score):0;/* keep best score in stored records, do not show it in the target card */}
function chooseRandomChallenge(avoid){resetPaintAdvice();const opts=seasons.flatMap(s=>solar[s].map((c,i)=>({s,i,hex:c[2]}))).filter(o=>o.hex.toUpperCase()!==avoid?.toUpperCase());const next=opts[Math.floor(Math.random()*opts.length)];season=next.s;term=next.i;free=false;renderTerms();setTarget();$('customPanel').hidden=true;if(field){field.fill(0);history=[];latestColor=null;redraw();updateColor()}return next}
// Subtle seasonal atmosphere: target hue determines the surrounding page tint, not the paint canvas.
function applySeasonAtmosphere(hex){
 const [r,g,b]=rgb(hex);
 const tone=(base,amount)=>`rgb(${[r,g,b].map((v,i)=>Math.round(base[i]*(1-amount)+v*amount)).join(' ')})`;
 document.documentElement.style.setProperty('--wash-a',tone([255,250,238],.15));
 document.documentElement.style.setProperty('--wash-b',tone([249,247,241],.19));
 document.documentElement.style.setProperty('--wash-c',tone([255,253,249],.105));
 document.documentElement.style.setProperty('--accent-color',hex);
}
function setTarget(){matchAlertArmed=true;let hex=target();applySeasonAtmosphere(hex);$('targetSwatch').style.background=hex;$('targetHex').textContent=hex.toUpperCase();$('targetName').textContent=colorName();$('termBtnLabel').textContent='颜色';refreshBest();if(field)updateColor();else syncFinishButton()}
function renderTerms(){let menu=$('termMenu');menu.innerHTML='<div class="season-tabs">'+seasons.map(a=>`<button class="season-tab ${season===a?'active':''}" data-season="${a}">${a}</button>`).join('')+'</div><div class="term-grid">'+solar[season].map((e,i)=>`<button class="term-option ${i===term&&!free?'active':''}" data-term="${i}"><i style="background:${e[2]}"></i>${e[0]}<small>${e[1]}</small></button>`).join('')+'<button class="term-option" id="freeTarget"><i style="background:conic-gradient(#e76e79,#f0cb42,#75ba79,#7fa9ee,#e76e79)"></i>自选颜色</button></div>';menu.querySelectorAll('[data-season]').forEach(b=>b.onclick=()=>{season=b.dataset.season;term=0;free=false;renderTerms();setTarget()});menu.querySelectorAll('[data-term]').forEach(b=>b.onclick=()=>{term=+b.dataset.term;free=false;setTarget();renderTerms();menu.hidden=true;$('termBtn').setAttribute('aria-expanded','false');$('customPanel').hidden=true});$('freeTarget').onclick=()=>{free=true;setTarget();renderTerms();menu.hidden=true;$('termBtn').setAttribute('aria-expanded','false');$('customPanel').hidden=false;document.querySelector('#customPanel label').textContent='自定义目标色'}};
$('refreshTarget').onclick=()=>{const old=target();$('termMenu').hidden=true;$('termBtn').setAttribute('aria-expanded','false');chooseRandomChallenge(old)};
$('termBtn').onclick=()=>{const menu=$('termMenu');menu.hidden=!menu.hidden;$('termBtn').setAttribute('aria-expanded',String(!menu.hidden))};document.addEventListener('pointerdown',e=>{if(!e.target.closest('.selector-wrap')){$('termMenu').hidden=true;$('termBtn').setAttribute('aria-expanded','false')}});
function setMedium(next){if(next===medium)return;medium=next;for(let [id,value] of [['oilMode','oil'],['waterMode','water']]){let active=value===medium;$(id).classList.toggle('active',active);$(id).setAttribute('aria-pressed',String(active))}$('canvas').parentElement.classList.toggle('watercolor',medium==='water');if(field){checkpoint();field.fill(0);latestColor=null;redraw();updateColor();refreshBest()}updateBrushMode()}
// Single pigment-mixing mode; watercolor temporarily disabled.
// Unified visual color selector: hue strip and saturation/value plane, without a visible HEX input.
let customHue=215,customSat=.24,customVal=.91, customTouched=false;
function hsvToRgb(h,s,v){let c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c,channels=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return channels.map(q=>Math.round((q+m)*255))}
function updateCustomPicker(){const shade=$('shadePad'),swatch=$('customSwatch'),hex=hx(hsvToRgb(customHue,customSat,customVal));shade.style.setProperty('--hue-color',`hsl(${customHue} 100% 50%)`);$('shadePointer').style.left=(customSat*100)+'%';$('shadePointer').style.top=((1-customVal)*100)+'%';$('customColor').value=hex;swatch.style.background=hex;const add=$('addCustom');add.style.background=customTouched?hex:'#fff';add.style.borderColor=customTouched?hex:'#e6e3df';const [r,g,b]=rgb(hex);add.style.color=customTouched&&(.2126*r+.7152*g+.0722*b)<145?'#fff':'#302c29';if(free)setTarget()}
function setShadeFromPointer(e){const r=$('shadePad').getBoundingClientRect();customSat=clamp((e.clientX-r.left)/r.width);customVal=1-clamp((e.clientY-r.top)/r.height);customTouched=true;updateCustomPicker()}
$('shadePad').addEventListener('pointerdown',e=>{e.preventDefault();$('shadePad').setPointerCapture(e.pointerId);setShadeFromPointer(e)});
$('shadePad').addEventListener('pointermove',e=>{if(e.buttons||e.pressure)setShadeFromPointer(e)});
$('shadePad').addEventListener('keydown',e=>{let step=e.shiftKey?.1:.035;if(e.key==='ArrowLeft')customSat=clamp(customSat-step);else if(e.key==='ArrowRight')customSat=clamp(customSat+step);else if(e.key==='ArrowUp')customVal=clamp(customVal+step);else if(e.key==='ArrowDown')customVal=clamp(customVal-step);else return;e.preventDefault();customTouched=true;updateCustomPicker()});
$('hueSlider').oninput=e=>{customHue=+e.target.value;customTouched=true;updateCustomPicker()};
$('closeCustom').onclick=()=>{$('customPanel').hidden=true};
$('addCustom').addEventListener('pointerdown',()=>sound('add'),{passive:true});$('addCustom').onclick=()=>{const entry=['自选',$('customColor').value];paintColors.push(entry);paintColors.sort((a,b)=>paintLuminance(b[1])-paintLuminance(a[1]));selected=paintColors.indexOf(entry);renderPigments();$('customPanel').hidden=true;deposit(nextPaintX(),nextPaintY(),selected);customTouched=false;updateCustomPicker()};
updateCustomPicker();
function paintLuminance(hex){const v=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));return .2126*v[0]+.7152*v[1]+.0722*v[2]}
function renderPigments(){
 const wrap=$('pigments');wrap.innerHTML='';wrap.style.setProperty('--cols',Math.ceil((paintColors.length+1)/2));wrap.style.setProperty('--wells',paintColors.length+1);wrap.setAttribute('role','group');wrap.setAttribute('aria-label','俯视颜料盘');
 paintColors.forEach(([name,color],i)=>{
  let button=document.createElement('button');button.type='button';button.className='paint-dot'+(i<Math.ceil((paintColors.length+1)/2)?' top-pigment':'');button.title=name+' '+color;button.setAttribute('aria-label','添加'+name+'颜料');
  const main=rgb(color),dark=hx(mix(main,[31,31,30],.33)),light=hx(mix(main,[255,255,255],.42));
  button.innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="well${i}" cx=".36" cy=".28" r=".82"><stop stop-color="#fff"/><stop offset=".70" stop-color="#eeeeeb"/><stop offset="1" stop-color="#c8c9c4"/></radialGradient><filter id="glow${i}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5.5"/></filter><linearGradient id="rim${i}" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".46" stop-color="#f7f7f5"/><stop offset=".78" stop-color="#e8e8e5"/><stop offset="1" stop-color="#d8d8d4"/></linearGradient><radialGradient id="pig${i}" cx=".34" cy=".22" r=".87"><stop stop-color="${light}"/><stop offset=".20" stop-color="${light}"/><stop offset=".44" stop-color="${color}"/><stop offset=".70" stop-color="${color}"/><stop offset=".95" stop-color="${dark}"/><stop offset="1" stop-color="${dark}"/></radialGradient></defs><circle cx="50" cy="50" r="47" fill="url(#rim${i})" stroke="#e1e0dd" stroke-width="1"/><circle cx="50" cy="50" r="42" fill="none" stroke="#bfc0bc" stroke-opacity=".35" stroke-width="1.7"/><ellipse cx="51" cy="57" rx="36" ry="35" fill="#38312b" opacity=".15" filter="url(#glow${i})"/><circle cx="50" cy="47" r="39" fill="url(#pig${i})"/><ellipse cx="31" cy="25" rx="23" ry="12" fill="white" opacity=".75" filter="url(#glow${i})" transform="rotate(-29 31 25)"/><ellipse cx="30" cy="24" rx="12" ry="5" fill="white" opacity=".53" filter="url(#glow${i})" transform="rotate(-28 30 24)"/><ellipse cx="69" cy="68" rx="25" ry="12" fill="${dark}" opacity=".34" filter="url(#glow${i})" transform="rotate(-24 69 68)"/><ellipse cx="72" cy="36" rx="5" ry="16" fill="white" opacity=".22" filter="url(#glow${i})" transform="rotate(-18 72 36)"/><circle cx="50" cy="47" r="39" fill="none" stroke="#ffffff" stroke-opacity=".10" stroke-width=".5"/></svg>`;
  button.addEventListener('pointerdown',()=>sound('add'),{passive:true});button.onclick=()=>{selected=i;deposit(nextPaintX(),nextPaintY(),i)};wrap.append(button)
 });
 let more=document.createElement('button');more.type='button';more.className='paint-dot more-paint';more.title='自定义颜料';more.setAttribute('aria-label','自定义颜料');more.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="41" fill="#dddcd8" opacity=".5"/><circle cx="50" cy="48" r="39" fill="#fff" stroke="#e3e1dd" stroke-width="2"/><path d="M50 35v26 M37 48h26" stroke="#92918c" stroke-width="3" stroke-linecap="round"/></svg>';more.onclick=()=>{$('customPanel').hidden=!$('customPanel').hidden};wrap.append(more)
}
// Pigment is stored as a continuous paint field (RGB + paint volume per cell).
// Dragging transports paint locally and blends the transported color by volume.
let W=0,H=0,field=null,buffer=null,workCanvas=document.createElement('canvas'),workCtx=workCanvas.getContext('2d');
let history=[],dragDistance=0,changed=false;
function alloc(){W=Math.max(180,Math.min(1500,Math.round(cw*1.65)));H=Math.max(130,Math.round(W*ch/cw));field=new Float32Array(W*H*4);buffer=new Float32Array(W*H*4);history=[];workCanvas.width=W;workCanvas.height=H}
function resize(){let r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;let old=field,ow=W,oh=H;dpr=Math.min(devicePixelRatio||1,2);cw=r.width;ch=r.height;canvas.width=Math.round(cw*dpr);canvas.height=Math.round(ch*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);alloc();if(old&&ow){for(let y=0;y<H;y++)for(let x=0;x<W;x++){let q=4*(Math.min(oh-1,Math.floor(y*oh/H))*ow+Math.min(ow-1,Math.floor(x*ow/W))),i=4*(y*W+x);for(let k=0;k<4;k++)field[i+k]=old[q+k]}}redraw()}
new ResizeObserver(resize).observe(canvas);
const grid=(x,y)=>[x*W/cw,y*H/ch];
function checkpoint(){history.push(field.slice());if(history.length>12)history.shift()}
function put(x,y,c,amount){let i=4*(y*W+x),old=field[i+3],next=Math.min(5,old+amount);if(next<.002)return;let actual=next-old;if(actual<=0)return;for(let k=0;k<3;k++)field[i+k]=(field[i+k]*old+c[k]*actual)/next;field[i+3]=next}
let paintSide=0;function nextPaintX(){paintSide++;return cw*(paintSide%2?.29:.71)+(Math.random()-.5)*cw*.055}function nextPaintY(){return ch*(.27+(Math.random()-.5)*.055)}
function deposit(x,y,which){
 if(!W)return;
 const scoreBefore=score();checkpoint();
 const [cx,cy]=grid(x,y),pigment=rgb(paintColors[which][1]);
 const oil=medium==='oil',unit=Math.min(W,H);
 // Fresh paint is deposited as one round, raised impasto dollop.
 // Work in the isotropic simulation grid: equal radii are essential for a circle.
 // Unlike a stamped gradient, the volume is retained for real brush transport.
 const r=unit*(oil?.145:.13), rx=r, ry=r;
 const seed=Math.random()*Math.PI*2;
 const span=Math.ceil(r*1.10);
 for(let yy=Math.max(0,Math.floor(cy-span));yy<Math.min(H,Math.ceil(cy+span));yy++){
  for(let xx=Math.max(0,Math.floor(cx-span));xx<Math.min(W,Math.ceil(cx+span));xx++){
   const u=(xx-cx)/rx,v=(yy-cy)/ry;
   const angle=Math.atan2(v,u), distance=Math.hypot(u,v);
   // Keep the outer profile round: only tiny organic variation at the edge.
   // A perfectly smooth circular silhouette, without sinusoidal gear-like teeth.
   // Smooth fractional coverage over a 2px band removes hard grid stair-steps.
   const d=distance;
   const signedEdge=(1-d)*r;
   if(signedEdge < -1.2)continue;
   const aa=clamp((signedEdge+1.2)/2.4);
   const coverage=aa*aa*(3-2*aa);
   // Soft vertical dome, gently lifted rim and broad wet folded center.
   // Each term smoothly fades before the edge to avoid visible rings or lines.
   const dome=1.13*Math.pow(Math.max(0,1-d*d),.54);
   const rim=.17*Math.exp(-Math.pow((d-.79)/.17,2))*Math.pow(Math.max(0,1-d*d),.18);
   const topFold=.27*Math.exp(-((u+.16)**2/.18+(v+.16)**2/.17));
   const lowerFold=.14*Math.exp(-((u-.26)**2/.22+(v-.12)**2/.24));
   const shallowSwirl=.07*Math.sin((u*.6+v)*5+seed)*Math.pow(Math.max(0,1-d*d),1.2);
   // Fractional coverage at the boundary gives naturally antialiased edges.
   const volume=Math.max(0,dome+rim+topFold+lowerFold+shallowSwirl)*coverage*(oil?3.6:.48);
   put(xx,yy,pigment,volume);
  }
 }
 redraw();updateColor();paintEdits++;assessMixProgress(scoreBefore);maybeSuggestHalf();
}
function interp(arr,x,y,k){x=clamp(x,0,W-1.001);y=clamp(y,0,H-1.001);let a=Math.floor(x),b=Math.floor(y),fx=x-a,fy=y-b;let i=(b*W+a)*4+k,j=i+4,m=i+W*4,n=m+4;return (arr[i]*(1-fx)+arr[j]*fx)*(1-fy)+(arr[m]*(1-fx)+arr[n]*fx)*fy}
function brushStep(x0,y0,x1,y1){let [ax,ay]=grid(x0,y0),[bx,by]=grid(x1,y1),vx=bx-ax,vy=by-ay,len=Math.hypot(vx,vy);if(len<.025)return;let ux=vx/len,uy=vy/len,nx=-uy,ny=ux,rad=Math.max(7,Math.min(W,H)*(medium==='oil'?.148:.155));
// One directional advection pass: move existing wet paint along brush travel.
buffer.set(field);let minx=Math.max(1,Math.floor(Math.min(ax,bx)-rad-3)),maxx=Math.min(W-2,Math.ceil(Math.max(ax,bx)+rad+3)),miny=Math.max(1,Math.floor(Math.min(ay,by)-rad-3)),maxy=Math.min(H-2,Math.ceil(Math.max(ay,by)+rad+3));
for(let y=miny;y<=maxy;y++)for(let x=minx;x<=maxx;x++){let tx=x-bx,ty=y-by,along=tx*ux+ty*uy,cross=tx*nx+ty*ny;if(Math.abs(cross)>rad||along< -rad*.5||along>len+rad*.5)continue;let p=clamp((along+rad*.5)/(len+rad));let transverse=Math.abs(cross)/rad;let bristle=.992+.008*Math.sin(cross*.33);let strength=Math.pow(Math.max(0,1-transverse*transverse),.7)*bristle*(.4+.6*Math.sin(Math.PI*p));let shift=Math.min(len,rad*.6)*strength*(medium==='oil'?1.9:1.25);let sx=x-ux*shift,sy=y-uy*shift;let i=(y*W+x)*4;let source=interp(buffer,sx,sy,3),old=buffer[i+3],t=(medium==='oil'?.90:.62)*strength;
let amount=old*(1-t)+source*t;field[i+3]=Math.max(0,amount);if(amount>.002){for(let k=0;k<3;k++){let transported=interp(buffer,sx,sy,k);field[i+k]=clamp((buffer[i+k]*old*(1-t)+transported*source*t)/Math.max(.0001,amount),0,255)}}}
// Strong wet-on-wet mixing: color diffusion only under brush pressure, preserving pigment volume.
// Two broad passes are enough to visibly merge adjacent piles without erasing the paint silhouette.
for(let pass=0;pass<2;pass++){
 buffer.set(field);
 for(let y=miny+1;y<maxy;y++)for(let x=minx+1;x<maxx;x++){
  let dx=x-bx,dy=y-by,near=Math.hypot(dx,dy);if(near>rad*1.22)continue;
  let i=(y*W+x)*4,h=buffer[i+3];if(h<.025)continue;
  let ids=[i-4,i+4,i-W*4,i+W*4],sum=h*1.8,rr=[buffer[i]*h*1.8,buffer[i+1]*h*1.8,buffer[i+2]*h*1.8];
  for(let j of ids){let weight=buffer[j+3];if(weight<.02)continue;sum+=weight;for(let k=0;k<3;k++)rr[k]+=buffer[j+k]*weight}
  let blend=(medium==='oil'?.8:.56)*Math.max(0,1-near/(rad*1.22));for(let k=0;k<3;k++)field[i+k]=buffer[i+k]*(1-blend)+rr[k]/sum*blend;
 }
}
// The brush gathers material at its forward lip and leaves faint broad folds.
// Keep folds extremely low-frequency so the paint does not become a comb of lines.
if(medium==='oil'){
 for(let j=-5;j<=5;j++){
  const across=j*rad/6, px=bx+nx*across, py=by+ny*across;
  for(let q=0;q<6;q++){
   const xx=Math.round(px-ux*q*1.4),yy=Math.round(py-uy*q*1.4);
   if(xx<1||yy<1||xx>=W-1||yy>=H-1)continue;
   const i=(yy*W+xx)*4,edge=1-Math.abs(j)/6;
   if(field[i+3]>.08)field[i+3]=Math.min(5,field[i+3]+.045*edge*Math.sin(Math.PI*q/6));
  }
 }
}
}
function applyDrag(a,b){let dist=Math.hypot(b.x-a.x,b.y-a.y),steps=Math.max(1,Math.ceil(dist/7));for(let j=1;j<=steps;j++){let t0=(j-1)/steps,t1=j/steps;brushStep(a.x+(b.x-a.x)*t0,a.y+(b.y-a.y)*t0,a.x+(b.x-a.x)*t1,a.y+(b.y-a.y)*t1)}redraw()}
const paperTexture=new Image();paperTexture.src='data:image/webp;base64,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';paperTexture.onload=()=>redraw();
function redraw(){
 if(!W)return;
 const img=workCtx.createImageData(W,H),data=img.data,oil=medium==='oil';
 const heightAt=(x,y)=>field[(Math.max(0,Math.min(H-1,y))*W+Math.max(0,Math.min(W-1,x)))*4+3];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4,h=field[i+3],o=i;
  if(h<.0008){data[o]=data[o+1]=data[o+2]=0;data[o+3]=0;continue}
  // Sample at two scales: micro-normal creates glossy folds, broad normal
  // creates continuous soft light rather than stark individual white streaks.
  const gx=(heightAt(x+1,y)-heightAt(x-1,y))*.5;
  const gy=(heightAt(x,y+1)-heightAt(x,y-1))*.5;
  const bgx=(heightAt(x+3,y)-heightAt(x-3,y))/6;
  const bgy=(heightAt(x,y+3)-heightAt(x,y-3))/6;
  let nx=-(gx*.68+bgx*.32)*(oil?2.05:.6);
  let ny=-(gy*.68+bgy*.32)*(oil?2.05:.6);
  let nz=1,inv=1/Math.hypot(nx,ny,nz);nx*=inv;ny*=inv;nz*=inv;
  // Key light top-left, broad rectangular softbox with a bright small catchlight.
  const diffuse=Math.max(0,nx*(-.39)+ny*(-.50)+nz*.77);
  const broad=Math.pow(Math.max(0,nx*(-.33)+ny*(-.48)+nz*.81),6);
  const pinpoint=Math.pow(Math.max(0,nx*(-.38)+ny*(-.56)+nz*.73),34);
  const sideShade=Math.max(0,nx*.36+ny*.58)*.26;
  const contact=Math.exp(-h*2.3)*.20;
  const body=oil?.54+.43*diffuse:.92+.1*diffuse;
  const shiny=oil?(broad*.24+pinpoint*.55):.015*broad;
  const depth=oil?Math.min(1,h/2.8):Math.min(.78,h*1.3);
  const alpha=oil?Math.round(Math.min(1,h*4.4)*255):Math.round(depth*215);
  // Highlights are tone-aware so saturated pigments remain rich, not chalky.
  for(let k=0;k<3;k++){
   const pigment=field[i+k];
   const gloss=255*shiny*(.70+.30*pigment/255);
   const shaded=pigment*(body-sideShade-contact) + gloss;
   data[o+k]=Math.round(clamp(shaded,0,255));
  }
  data[o+3]=alpha;
 }
 workCtx.putImageData(img,0,0);
 ctx.clearRect(0,0,cw,ch);
 if(!oil&&paperTexture.complete&&paperTexture.naturalWidth){ctx.globalAlpha=.45;ctx.drawImage(paperTexture,0,0,cw,ch);ctx.globalAlpha=1}
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 if(oil){
  // Under-paint ambient occlusion: lifted wet paint casts a diffuse contact shadow.
  ctx.save();ctx.shadowColor='rgba(46,31,29,.32)';ctx.shadowBlur=12;ctx.shadowOffsetX=1;ctx.shadowOffsetY=5;
  ctx.drawImage(workCanvas,0,0,cw,ch);ctx.restore();
 }else{
  ctx.drawImage(workCanvas,0,0,cw,ch);
  if(paperTexture.complete&&paperTexture.naturalWidth){ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.09;ctx.drawImage(paperTexture,0,0,cw,ch);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
 }
}
function availableColor(){if(!field)return null;let sum=[0,0,0],mass=0;for(let i=0;i<field.length;i+=4){let w=field[i+3];if(w<.06)continue;mass+=w;for(let k=0;k<3;k++)sum[k]+=field[i+k]*w}return mass>.001?sum.map(v=>v/mass):null}
let paintEdits=0,adviceAfter=10,adviceShown=false,paintBest=0,paintRecent=[];
function resetPaintAdvice(){paintEdits=0;adviceAfter=10;adviceShown=false;paintBest=0;paintRecent=[];$('paintAdvice').hidden=true;resetMixHint()}
function syncFinishButton(){const btn=$('done');const c=latestColor||target();const [r,g,b]=rgb(c);const luminance=.2126*r+.7152*g+.0722*b;btn.style.setProperty('--finish-color',c);btn.style.setProperty('--finish-text',luminance<140?'#FFFFFF':'#302C29');const advice=$('paintAdvice');advice.style.setProperty('--finish-color',c);advice.style.setProperty('--finish-text',luminance<140?'#FFFFFF':'#302C29')}
let mixAttempts=0,mixPeak=0,mixHintLast=-99,mixHintTimer=null,consecutiveDrops=0;
function resetMixHint(){mixAttempts=0;mixPeak=0;mixHintLast=-99;consecutiveDrops=0;if(mixHintTimer)clearTimeout(mixHintTimer);const hint=$('mixHint');if(hint)hint.hidden=true}
function recommendPigment(){
 const now=availableColor();if(!now)return null;
 const aim=rgb(target());const dist=a=>Math.sqrt(a.reduce((sum,v,k)=>sum+(v-aim[k])**2,0));
 let baseline=dist(now),best=null;
 for(const [name,hex] of paintColors){
  if(name==='自选')continue;
  for(const amount of [.10,.18,.28,.38]){
   let result=mix(now,rgb(hex),amount),gain=baseline-dist(result);
   if(!best||gain>best.gain)best={name,amount,gain};
  }
 }
 return best&&best.gain>=3?best:null;
}
function showMixHint(reason){
 const hint=$('mixHint'),line=$('mixHintText'),rec=recommendPigment();
 const prefix=reason==='drop'?'刚才的吻合度下降了。': '调了好一会儿，试试换个方向～';
 line.textContent=rec?`${prefix}试试少量加入「${rec.name}」，再刷匀看看。`:`${prefix}可以先继续刷匀，或撤销上一笔再试试。`;
 if(!$('paintAdvice').hidden)return;hint.hidden=false;clearTimeout(mixHintTimer);mixHintTimer=setTimeout(()=>{hint.hidden=true},8500);
}
$('dismissHint').onclick=()=>{$('mixHint').hidden=true;clearTimeout(mixHintTimer)};
function assessMixProgress(before){
 const after=score();if(after<=0)return;
 mixAttempts++;mixPeak=Math.max(mixPeak,before,after);
 if(after>=96){$('mixHint').hidden=true;return}
 // Wait for three consecutive downward results before suggesting correction.
 const dropped=before>=35&&after<=before-2;
 consecutiveDrops=dropped?consecutiveDrops+1:0;
 const stalled=mixAttempts>=9&&after<83&&after<=mixPeak-3;
 if(((consecutiveDrops>=3)||stalled)&&(mixAttempts-mixHintLast>=4)){
   showMixHint(consecutiveDrops>=3?'drop':'stall');mixHintLast=mixAttempts;consecutiveDrops=0;
 }
}
function maybeSuggestHalf(){
 if(!field||painting||adviceShown)return;
 const current=score();paintBest=Math.max(paintBest,current);
 paintRecent.push(current);if(paintRecent.length>5)paintRecent.shift();
 if(paintEdits<adviceAfter||current>=88)return;
 // Suggest only when the user has mixed repeatedly without meaningful progress.
 const progress=paintRecent.length>=5?current-paintRecent[0]:100;
 const struggling=(progress<3&&current<82)||(paintBest-current>=8&&current<82);
 if(!struggling)return;
 let occupied=0,mass=0;
 for(let i=3;i<field.length;i+=4){const amount=field[i];if(amount>.12)occupied++;mass+=amount}
 if(occupied<field.length/4*.09&&mass<field.length/4*.20)return;
 adviceShown=true;$('mixHint').hidden=true;clearTimeout(mixHintTimer);
 $('paintAdvice').hidden=false;
}
function updateColor(){let c=availableColor();latestColor=c?hx(c):null;syncFinishButton();if(!c){$('liveValue').textContent='—';$('paintAdvice').hidden=true;return}let a=rgb(target()),dist=Math.sqrt(c.reduce((s,v,i)=>s+(v-a[i])**2,0));let current=Math.round(clamp(1-dist/290)*100);$('liveValue').textContent=current+'%'}
// The brush is the pointer itself, not a stationary decoration.
const brushFollower=$('cursorBrush');
const brushDefs=`<defs><linearGradient id="metal" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#6b6964"/><stop offset=".18" stop-color="#f7f8f6"/><stop offset=".38" stop-color="#9f9d9a"/><stop offset=".73" stop-color="#e1e1df"/><stop offset="1" stop-color="#777570"/></linearGradient><linearGradient id="shaft" x1="0" x2="1"><stop stop-color="#111111"/><stop offset=".4" stop-color="#353330"/><stop offset=".8" stop-color="#080808"/><stop offset="1" stop-color="#252421"/></linearGradient><linearGradient id="hair" x1="0" x2="1"><stop stop-color="#211b17"/><stop offset=".48" stop-color="#40352b"/><stop offset="1" stop-color="#100d0c"/></linearGradient></defs>`;
const oilBrushSvg=`<svg viewBox="0 0 68 270" xmlns="http://www.w3.org/2000/svg">${brushDefs}<path d="M19 1 Q32 -1 51 6 L51 42 L17 46 Z" fill="url(#hair)"/><path d="M17 39 L51 37 L49 113 Q35 123 19 111 Z" fill="url(#metal)" stroke="#74716e" stroke-width=".7"/><path d="M23 112 L45 112 L42 258 Q34 269 27 258 Z" fill="url(#shaft)"/><path d="M21 42 L49 41 M21 106 L48 106" stroke="#eee" stroke-width="1" opacity=".65"/><path d="M30 123 L29 250" stroke="#9b9893" stroke-width=".7" opacity=".3"/></svg>`;
const waterBrushSvg=`<svg viewBox="0 0 68 270" xmlns="http://www.w3.org/2000/svg">${brushDefs}<path d="M34 0 Q47 26 42 57 L26 57 Q20 25 34 0 Z" fill="url(#hair)"/><path d="M25 50 L43 50 L44 111 Q34 121 24 111 Z" fill="url(#metal)" stroke="#888580" stroke-width=".7"/><path d="M26 112 L42 112 L40 257 Q34 268 28 257 Z" fill="url(#shaft)"/><path d="M26 56 L42 56 M27 104 L41 104" stroke="#f4f4f2" stroke-width="1" opacity=".7"/></svg>`;
function updateBrushMode(){brushFollower.innerHTML=medium==='oil'?oilBrushSvg:waterBrushSvg;brushFollower.classList.toggle('pointed',medium==='water')}
function followBrush(e){const r=canvas.getBoundingClientRect();brushFollower.style.left=(e.clientX-r.left)+'px';brushFollower.style.top=(e.clientY-r.top)+'px';brushFollower.style.opacity='1'}
canvas.addEventListener('pointerenter',followBrush);
canvas.addEventListener('pointerleave',()=>{if(!painting)brushFollower.style.opacity='0'});
updateBrushMode();
let soundEnabled=safeStore.getItem('seasonmix.sound')!=='off';
// Short paint contact = creator's original 1.12s sound; sustained mixing = creator's new 3.13s recording.
const shortPaintAudio=new Audio('paint-select.mp3');
shortPaintAudio.preload='auto';shortPaintAudio.volume=.82;shortPaintAudio.load();
let clickSoundBuffer=null,clickSoundContext=null;
try{
 const AC=window.AudioContext||window.webkitAudioContext;
 if(AC){
  clickSoundContext=new AC();
  fetch('paint-select.mp3').then(r=>r.arrayBuffer()).then(b=>clickSoundContext.decodeAudioData(b)).then(b=>{clickSoundBuffer=b}).catch(()=>{});
 }
}catch(e){}
const matchAudio=new Audio('match-80.mp3');
matchAudio.preload='auto';matchAudio.volume=.78;
// Completion sound must never fire during live color mixing.
function playResultSound(match){
 if(!soundEnabled||match<80)return;
 try{matchAudio.pause();matchAudio.currentTime=0;matchAudio.play().catch(()=>{});}catch(e){}
}

let brushSoundActive=false, longAudioContext=null, longAudioBuffer=null, longAudioLoad=null;
let scheduledMix=[],mixTimer=null,mixNextStart=0,mixSession=0;
const CROSSFADE=.13;
async function loadLongAudio(){
 if(longAudioBuffer)return longAudioBuffer;
 if(!longAudioLoad)longAudioLoad=(async()=>{
  const Ctx=window.AudioContext||window.webkitAudioContext;
  if(!Ctx)throw new Error('Web Audio unavailable');
  longAudioContext=longAudioContext||new Ctx();
  const resp=await fetch('paint-mix-long.mp3');
  if(!resp.ok)throw new Error('Long mixing sound unavailable');
  longAudioBuffer=await longAudioContext.decodeAudioData(await resp.arrayBuffer());
  return longAudioBuffer;
 })().catch(e=>{longAudioLoad=null;throw e});
 return longAudioLoad;
}
function scheduleMixLoop(){
 if(!brushSoundActive||!soundEnabled||!longAudioBuffer||!longAudioContext)return;
 const ac=longAudioContext;
 const duration=longAudioBuffer.duration;
 // Consecutive clips overlap with a gain crossfade to avoid MP3 loop-boundary gaps.
 const step=Math.max(.2,duration-CROSSFADE);
 while(mixNextStart<ac.currentTime+duration+0.25){
  const startAt=Math.max(mixNextStart,ac.currentTime+.008);
  const source=ac.createBufferSource();source.buffer=longAudioBuffer;
  const gain=ac.createGain();source.connect(gain);gain.connect(ac.destination);
  gain.gain.setValueAtTime(.0001,startAt);
  gain.gain.linearRampToValueAtTime(.38,startAt+CROSSFADE);
  gain.gain.setValueAtTime(.38,startAt+duration-CROSSFADE);
  gain.gain.linearRampToValueAtTime(.0001,startAt+duration);
  source.start(startAt);source.stop(startAt+duration+.015);
  source.onended=()=>{try{source.disconnect();gain.disconnect()}catch(e){}};
  scheduledMix.push({source,gain});
  mixNextStart=startAt+step;
 }
}
function startBrushAudio(){
 if(!soundEnabled||brushSoundActive)return;
 brushSoundActive=true;
 const session=++mixSession;
 // Start the preloaded sample synchronously during pointerdown, avoiding silence
 // while the Web Audio buffer is loading on the first interaction.
 try{fallbackLongAudio.loop=true;fallbackLongAudio.currentTime=0;fallbackLongAudio.play().catch(()=>{});}catch(e){}
 // AudioContext is created/resumed during a user gesture to satisfy mobile playback restrictions.
 const Ctx=window.AudioContext||window.webkitAudioContext;
 if(Ctx){
  try{longAudioContext=longAudioContext||new Ctx();longAudioContext.resume().catch(()=>{});}catch(e){}
 }
 loadLongAudio().then(()=>{
  if(session!==mixSession||!brushSoundActive||!soundEnabled)return;
  mixNextStart=longAudioContext.currentTime+.015;
  scheduleMixLoop();
  // Hand off to the gapless Web Audio loop after the first decoded sample is ready.
  if(!fallbackLongAudio.paused){fallbackLongAudio.pause();fallbackLongAudio.currentTime=0;}
  mixTimer=setInterval(scheduleMixLoop,420);
 }).catch(()=>{
  // Fall back to the longer file through a standard audio element if Web Audio is unavailable.
  if(session!==mixSession||!brushSoundActive)return;
  fallbackLongAudio.loop=true;
  if(fallbackLongAudio.paused)fallbackLongAudio.play().catch(()=>{});
 });
}
const fallbackLongAudio=new Audio('paint-mix-long.mp3');
fallbackLongAudio.preload='auto';fallbackLongAudio.volume=.42;
function stopBrushAudio(){
 brushSoundActive=false;mixSession++;
 if(mixTimer){clearInterval(mixTimer);mixTimer=null;}
 fallbackLongAudio.pause();
 const ac=longAudioContext;
 if(ac){
  const now=ac.currentTime;
  for(const {source,gain} of scheduledMix){
   try{gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(.0001,now,.035);source.stop(now+.17);}catch(e){}
  }
 }
 scheduledMix=[];
}
function sound(kind='brush'){
 if(!soundEnabled)return;
 if(kind==='brush'){startBrushAudio();return;}
 if(clickSoundBuffer&&clickSoundContext){
  const ctx=clickSoundContext;
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  source.buffer=clickSoundBuffer;gain.gain.value=.86;source.connect(gain);gain.connect(ctx.destination);source.start(0);
 }else{
  shortPaintAudio.pause();shortPaintAudio.currentTime=0;shortPaintAudio.play().catch(()=>{});
 }
}
function pointer(e){let r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
let brushScoreBefore=0;canvas.onpointerdown=e=>{brushScoreBefore=score();followBrush(e);e.preventDefault();canvas.setPointerCapture(e.pointerId);painting=true;dragDistance=0;prev=pointer(e);startBrushAudio();checkpoint()};
canvas.onpointermove=e=>{followBrush(e);if(!painting)return;let p=pointer(e);dragDistance+=Math.hypot(p.x-prev.x,p.y-prev.y);applyDrag(prev,p);prev=p};
function up(e){if(!painting)return;painting=false;stopBrushAudio();if(dragDistance<3){let p=pointer(e);deposit(p.x,p.y,selected)}else {updateColor();paintEdits++;assessMixProgress(brushScoreBefore);maybeSuggestHalf()}if(e.pointerType!=='mouse')brushFollower.style.opacity='0'}canvas.onpointerup=up;canvas.onpointercancel=up;
$('clear').onclick=()=>{checkpoint();field.fill(0);best=0;resetPaintAdvice();redraw();updateColor()};
$('undo').onclick=()=>{if(history.length){field=history.pop();redraw();updateColor();$('mixHint').hidden=true}};
let halfSide='left';function discardHalf(){if(!field)return;let masses=new Float64Array(W),total=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){let mass=field[(y*W+x)*4+3];masses[x]+=mass;total+=mass}if(total<.01)return;checkpoint();let cut=0,running=0;for(let x=0;x<W;x++){running+=masses[x];if(running>=total/2){cut=x;break}}for(let y=0;y<H;y++)for(let x=0;x<W;x++){if((halfSide==='left'&&x<=cut)||(halfSide==='right'&&x>=cut)){let i=(y*W+x)*4;field[i]=0;field[i+1]=0;field[i+2]=0;field[i+3]=0}}halfSide=halfSide==='left'?'right':'left';redraw();updateColor();$('paintAdvice').hidden=true;$('mixHint').hidden=true;adviceShown=false;paintEdits=0;adviceAfter=10;paintBest=0;paintRecent=[]};
$('half').onclick=()=>{$('paintAdvice').hidden=false};$('adviceHalf').onclick=discardHalf;$('adviceKeep').onclick=()=>{$('paintAdvice').hidden=true;adviceShown=false;adviceAfter=paintEdits+8};
function modal(content){stopCelebration();$('modalContent').innerHTML=content;$('confettiStage').replaceChildren();$('overlay').hidden=false}
$('closeModal').onclick=()=>{stopCelebration();$('overlay').hidden=true};$('overlay').onclick=e=>{if(e.target===$('overlay')){stopCelebration();$('overlay').hidden=true}};function score(){let a=availableColor();if(!a)return 0;let b=rgb(target());return Math.round(clamp(1-Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0))/290)*100)}
function storeBestCard(match,actual){
 let cards=uniqueCards();let key=cardKey(target(),medium),existing=cards.findIndex(c=>cardKey(c.target,c.medium||'oil')===key);
 const item={name:colorName(),target:target().toUpperCase(),actual:actual.toUpperCase(),score:match,medium,date:new Date().toISOString()};
 if(existing<0)cards.unshift(item);else if(match>Number(cards[existing].score)){cards.splice(existing,1);cards.unshift(item)}
 persistCards(cards);refreshBest()
}
const SCORE_ROLES=[
 {from:0,title:'色盲预备役',message:'色彩好像跟你走散啦，再多练练！'},
 {from:50,title:'找色困难户',message:'差一点点抓到颜色，继续加油～'},
 {from:60,title:'勉强认色',message:'勉强在线！对颜色有一点点感觉了'},
 {from:70,title:'眼光在线',message:'眼光不错，颜色拿捏得还行！'},
 {from:80,title:'调色好手',message:'很会调色，色感相当不错👍'},
 {from:90,title:'色彩大佬',message:'厉害！对色彩的感知超敏锐'},
 {from:95,title:'色感之王',message:'封神！天生的色彩感知高手'}
];
function scoreRole(n){return [...SCORE_ROLES].reverse().find(r=>n>=r.from)||SCORE_ROLES[0]}
$('done').onclick=()=>{
 let actual=latestColor||'#FFFFFF',t=target(),match=score(),previousPersonalBest=getPersonalBest();storeBestCard(match,actual);let personalBest=rememberPersonalBest(match);
 const role=scoreRole(match);
 modal(`<h2>色卡对比</h2><div class="compare"><div style="background:${t}"></div><div style="background:${actual}"></div><div class="celebration-badge" id="roleCelebration" aria-hidden="true">${role.title} ✨</div></div><div class="compare-label"><span>${t.toUpperCase()}　目标色</span><span>${actual.toUpperCase()}　调和色</span></div><div class="score">吻合度<div class="score-result-line"><span class="score-number"><strong id="animatedScore">0</strong><span class="score-percent">%</span></span></div><p class="score-message">${role.message}</p></div><div class="personal-best" aria-live="polite"><span>个人历史最高成绩</span><strong>${personalBest}%</strong>${match>previousPersonalBest?'<em>新纪录 ✨</em>':''}</div><div class="modal-buttons"><button class="save" id="saveCard">保存色卡图片</button><button class="next-color" id="nextColor">下一个颜色 →</button></div>`);
 const saveBtn=$('saveCard'),saveColor=rgb(t),saveBrightness=.2126*saveColor[0]+.7152*saveColor[1]+.0722*saveColor[2];saveBtn.style.background=t;saveBtn.style.color=saveBrightness<142?'#fff':'#302c29';$('saveCard').onclick=saveCard;$('nextColor').onclick=()=>{const old=target();stopCelebration();$('overlay').hidden=true;chooseRandomChallenge(old)};playResultSound(match);animateScore(match)
};
function stopCelebration(){
 if(confettiStopTimer){clearTimeout(confettiStopTimer);confettiStopTimer=null;}
 $('confettiStage').replaceChildren();
 const badge=$('roleCelebration');if(badge)badge.classList.remove('show');
}
function animateScore(goal){
 const el=$('animatedScore');if(!el)return;
 const duration=850,start=performance.now();
 // The celebration starts together with the first frame of score counting.
 const badge=$('roleCelebration');
 if(badge)badge.classList.add('show');
 if(goal>=85)launchConfetti();
 function frame(now){if(!$('animatedScore')||$('overlay').hidden)return;
  let t=clamp((now-start)/duration),value=Math.min(goal,Math.floor(goal*(1-Math.pow(1-t,3))+0.00001));
  el.textContent=String(t>=1?goal:value);
  el.style.transform=`scale(${1+.045*Math.sin(t*Math.PI)})`;
  if(t<1)requestAnimationFrame(frame);else el.style.transform='scale(1)';
 }
 requestAnimationFrame(frame)
}
let confettiStopTimer=null;
function launchConfetti(){
 const stage=$('confettiStage');if(!stage||$('overlay').hidden)return;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 stage.replaceChildren();
 if(!reduced){
  const colors=['#f3be54','#ff7b85','#8ac4ef','#8bd5a9','#bd9fec','#f5a36d','#e6d85f'];
  for(let i=0;i<94;i++){
   let paper=document.createElement('i');paper.className='confetti-piece';
   let offset=(Math.random()-.5)*520,drift=(Math.random()-.5)*225;
   paper.style.cssText=`--dx:${drift}px;--fall:${600+Math.random()*600}px;--turn:${240+Math.random()*700}deg;left:calc(50% + ${offset}px);top:${-25-Math.random()*110}px;background:${colors[i%colors.length]};animation-delay:${Math.random()*.32}s;animation-duration:${2.4+Math.random()*.6}s;width:${5+Math.random()*5}px;height:${9+Math.random()*10}px`;
   stage.appendChild(paper);
  }
 }
 confettiStopTimer=setTimeout(()=>{stage.replaceChildren();confettiStopTimer=null;},3200);
}
function saveCard(){let c=document.createElement('canvas');c.width=900;c.height=530;let x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,900,530);x.fillStyle='#302e2c';x.font='bold 29px sans-serif';x.fillText('色感大王 · '+colorName(),40,58);x.fillStyle=target();x.fillRect(40,95,410,310);x.fillStyle=latestColor||'#fff';x.fillRect(450,95,410,310);x.fillStyle='#49433f';x.font='22px sans-serif';x.fillText('目标  '+target().toUpperCase(),40,450);x.fillText('调和  '+(latestColor||'#FFFFFF'),450,450);x.fillText('吻合度 '+score()+'% · '+scoreRole(score()).title,40,490);let picture=c.toDataURL('image/png');let a=document.createElement('a');a.download='色感大王-'+colorName()+'.png';a.href=picture;a.click()};function showBook(){let cards=uniqueCards();modal(`<h2>我的色卡本</h2><div class="menu-list">${cards.length?cards.slice(0,30).map(i=>`<div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #eee;padding:10px 3px;gap:10px"><div style="display:flex;gap:4px"><span style="display:block;width:34px;height:34px;border-radius:6px;background:${i.target}"></span><span style="display:block;width:34px;height:34px;border-radius:6px;background:${i.actual}"></span></div><b>${i.name}</b><span>${i.score}%</span></div>`).join(''):'还没有色卡，调和完成后会自动收藏。'}</div>`)}
$('menuBtn').onclick=()=>{modal(`<h2>设置</h2><div class="menu-list"><button id="openBook" type="button">📖　色卡本 <span style="float:right;color:#aaa">›</span></button><label class="settings-row" for="soundToggle"><span>调和音效</span><input type="checkbox" id="soundToggle" ${soundEnabled?'checked':''}></label></div><p class="caption">拖动油画笔调色，点击「完成」可查看色卡对比。</p>`);$('openBook').onclick=showBook;$('soundToggle').onchange=e=>{soundEnabled=e.target.checked;safeStore.setItem('seasonmix.sound',soundEnabled?'on':'off');if(!soundEnabled){stopBrushAudio();matchAudio.pause();shortPaintAudio.pause()}}};
renderTerms();renderPigments();chooseRandomChallenge();safeStore.hydrate();

