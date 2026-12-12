// Guest journey and show caller. All images of the participant stay in this browser.
const journey=[
 ['01A','上海外滩茂悦','沿黄浦路到酒店门前。今天要回答的问题是，AI 越来越会预测，人还能带来什么？'],
 ['02A','大堂签到','先看二层横屏，再看 4 米签到屏。抬头认出活动，低头找到领取证件的位置。'],
 ['03A','第一种开场','4 米宽的屏幕留给一个运动瞬间。嘉宾从 F1 进场，观众沿窗继续向前。'],
 ['03B','同一位置的第二种选择','从 14 个年度热词里选一个，和同行聊聊自己的判断。这里与上一站二选一。'],
 ['04A','Beni 的十五秒','看小车沿直道加速、绕过尾球、翻过一道坡，最后把球推进球门。进球才亮灯。',16],
 ['05A','沿窗读完十一个问题','十一座双面立牌沿弧线排开，约每走 2.60 米，就遇到下一道议题。'],
 ['06A','轮到你上封面','站进金色圆环，左侧是懒熊落地标识，身后是「我将成为不可替代」。可以制作自己的封面。'],
 ['07A','开场 · 极限接力','真人与数字跑者同时起跑，轨迹从主屏铺到两侧八翼。看灯光怎样把视线引向舞台。',9,'relay','opening','keynote'],
 ['07B','演讲 · 深水回声','收起扫动光束，白光留给台上讲述者。算法描出水流，运动员决定何时换气。',8,'tide','keynote','keynote'],
 ['07A','圆桌 · 同场对话','四人围坐后，面光铺宽，墙面转暖。台下最后一排仍然能读到主标题。',7,'tide','forum','1v3'],
 ['07C','从舞台看观众','全场共 370 席。观众从 F3 入场，F2 留给控台，嘉宾从 F1 走向前排。'],
 ['08A','换场 · 滞空一刻','十二条侧屏接力。上轨保留大会主题，下轨把运动的方向带到后排。',8,'flight','transition','1v1'],
 ['07A','合影 · 全场亮灯','回到大会主视觉。打开酒店灯，让观众、嘉宾和屏幕一起进入合影。',6,'','day','keynote'],
 ['09C','沿旋梯到 B1','离场后回大堂下楼，进入第二段交流。'],
 ['09B','先签到，再入席','东侧只办理签到，沿导视从西侧进入酒会厅。'],
 ['09A','酒会的三个会面点','看主屏、到环柱岛台取饮品，也可以在十四张高脚桌旁继续刚才的话题。'],
 ['10A','再看一次全馆','点击地图上的区域名称可返回现场。选「舞台」可以逐一比较主屏、八翼和灯光。']
];
const cues={dark:'入场',opening:'开场',keynote:'演讲',forum:'圆桌',transition:'换场',day:'合影'};
const notes={dark:'降低观众席亮度，保留走道与座次辨识。',opening:'两侧色光向外展开，中央白色面光照亮主持人。',keynote:'白光收窄，彩色光束退后，留出单人讲述区。',forum:'暖白面光拉宽，照顾四人对话时的侧脸。',transition:'两组灯扇形交错扫动，配合上下双轨换场。',day:'打开酒店灯，让前排与后排一起入镜。'};
const $=s=>document.querySelector(s),node=(id,content,tag='section')=>{let el=document.createElement(tag);el.id=id;el.hidden=true;el.className='hud';el.innerHTML=content;document.body.appendChild(el);return el};
export function installShow(a,programs){
 const panel=node('show-pane','<div class="cx-head"><strong>主会场 · 舞台预演</strong><button class="cx-close" aria-label="收起舞台">×</button></div><div class="cx-label">主屏 / 八翼 / 侧墙双轨</div><div class="cx-grid">'+Object.entries({'':{title:'全馆主题'},...programs}).map(([k,v])=>'<button data-art="'+k+'"><i></i>'+v.title+'</button>').join('')+'</div><div class="cx-label">灯光环节</div><div class="cx-grid" style="grid-template-columns:repeat(3,1fr)">'+Object.entries(cues).map(([k,v])=>'<button data-light="'+k+'">'+v+'</button>').join('')+'</div><div class="cx-note"></div><div class="cx-row"><button data-goto="07A">全景</button><button data-goto="07B">近看</button><button data-goto="08A">侧墙</button><button id="pause-rig">定光</button></div>');
 const story=node('show-story','<div style="flex:1"><strong></strong><div class="cx-desc" aria-live="polite"></div></div><div class="cx-row"><button id="prev-visit" aria-label="上一段">‹</button><button id="play-visit">暂停</button><button id="next-visit" aria-label="下一段">›</button><button class="cx-close" aria-label="关闭导览">×</button></div>');
 const cover=node('show-cover','我的封面 ↗','button');
 const stats=()=>a.getStats(),go=code=>a.goToSlide(a.SLIDES.findIndex(s=>s.code===code),true);
 const stopStory=()=>{clearTimeout(timer);story.hidden=true;$('#show-tour').classList.remove('on');$('#show-tour').textContent='导览'};
 let timer,index=0,paused=false,inStep=false;
 function close(){panel.hidden=true;$('#show-menu').setAttribute('aria-expanded','false');stopStory();cover.hidden=!stats().slideCode.startsWith('06')||stats().dimensionsVisible}
 function sync(){
   const s=stats();
   if(!inStep&&!story.hidden&&journey[index][0]!==s.slideCode)stopStory();
   if(!panel.hidden&&!['07A','07B','07C','08A'].includes(s.slideCode))close();
   cover.hidden=!s.slideCode.startsWith('06')||s.dimensionsVisible||!story.hidden;
   if(panel.hidden)return;
   panel.querySelectorAll('[data-art]').forEach(el=>{const k=el.dataset.art;el.setAttribute('aria-pressed',String(k===s.stageArt));el.firstElementChild.style.backgroundImage='url(./chapters/kv_'+(k||s.kv)+'_main.webp?v='+s.version+')'});
   panel.querySelectorAll('[data-light]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.light===s.cue)));
   panel.querySelector('.cx-note').textContent=notes[s.cue]+'  '+(programs[s.stageArt]?.title||(s.kv==='prismatic'?'破浪炽峰':'潮流现场'))+' · 8 白 / 8 彩';
 }
 function setup(){a.setDrawerOpen(false);a.toggleInfoCard(false);if(stats().dimensionsVisible)a.setDimensionsVisible(false);if(stats().walkerActive)a.exitWalkerMode(true);if(stats().wallLessMode)a.setWallLess(false)}
 $('#show-menu').onclick=()=>{let open=panel.hidden;close();if(!open)return;setup();if(stats().zone!=='ballroom'||stats().slideCode==='07C')go('07A');panel.hidden=false;$('#show-menu').setAttribute('aria-expanded','true');sync()};
 panel.onclick=async e=>{
  let b=e.target.closest('button');if(!b)return;
  if(b.classList.contains('cx-close'))return close();
  const {art,light,goto}=b.dataset;
  if(art!==undefined){if(stats().slideCode==='07C')go('07A');await a.setStageArt(art)}
  if(light){a.applyLightingCue(light);if(light==='keynote'||light==='day')a.setSeating('keynote');if(light==='forum')a.setSeating('1v3')}
  if(goto)go(goto);
  if(b.id==='pause-rig'){let st=window.__viewerDebug.stageRig.state;st.still=!st.still;b.textContent=st.still?'动光':'定光'}
  if(matchMedia('(max-width:1099px),(max-height:679px)').matches)close();else sync()
 };
 function schedule(){
  clearTimeout(timer);
  $('#play-visit').textContent=index===journey.length-1?'重播':paused?'继续':'暂停';
  if(!paused&&index<journey.length-1)timer=setTimeout(()=>step(index+1),(journey[index][3]||7)*1000);
 }
 function step(i){
   index=i;let [code,title,desc,dur,art,cue,seat]=journey[i];inStep=true;go(code);
   if(art!==undefined)a.setStageArt(art);if(cue)a.applyLightingCue(cue);if(seat)a.setSeating(seat);
   inStep=false;story.querySelector('strong').textContent=String(i+1).padStart(2,'0')+' / '+journey.length+'　'+title;
   story.querySelector('.cx-desc').textContent=desc;$('#prev-visit').disabled=i===0;$('#next-visit').disabled=i===journey.length-1;schedule();sync()
 }
 $('#show-tour').onclick=()=>{const start=story.hidden;close();if(!start)return;setup();a.applyLightingCue('opening');story.hidden=false;$('#show-tour').textContent='退出';$('#show-tour').classList.add('on');paused=false;step(0)};
 $('#prev-visit').onclick=()=>step(Math.max(0,index-1));$('#next-visit').onclick=()=>step(Math.min(journey.length-1,index+1));
 $('#play-visit').onclick=()=>{if(index===journey.length-1){paused=false;step(0)}else{paused=!paused;schedule()}};
 story.querySelector('.cx-close').onclick=close;panel.onpointerdown=e=>e.stopPropagation();
 document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!e.target.closest('#show-pane,#show-menu,#top-kv-switcher'))close();if(!story.hidden&&e.target.closest('.doll-dock-btn,#btn-clean,#btn-drawer,#btn-ctx-dim,#dock'))close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'||(!story.hidden&&['h','w','d','c'].includes(e.key.toLowerCase())))close()});
 cover.onclick=()=>{close();makeCover(stats().kv)};
 return {sync,close}
}

function makeCover(kv){
 const modal=node('cover-view','<div class="cx-head"><strong>我的年度封面</strong><button aria-label="关闭封面" class="cx-close">×</button></div><canvas width="1440" height="1800"></canvas><input type="text" maxlength="12" placeholder="输入封面人物姓名" aria-label="封面人物姓名"><p>照片只在本机处理。拖动可构图，滑动调节大小。</p><div class="cx-row"><button id="cover-file">选照片</button><input type="file" hidden accept="image/jpeg,image/png,image/webp"><input type="range" aria-label="照片缩放" min="100" max="270" value="100"><button id="cover-save">保存封面</button></div>');
 const shield=document.createElement('div');shield.id='cover-shield';document.body.insertBefore(shield,modal);
 const inactive=[...document.body.children].filter(x=>x!==modal&&x!==shield&&!x.inert);inactive.forEach(x=>x.inert=true);
 document.body.classList.add('cover-active');modal.hidden=false;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');
 const input=modal.querySelector('[type=text]'),file=modal.querySelector('[type=file]'),zoom=modal.querySelector('[type=range]'),cv=modal.querySelector('canvas'),ctx=cv.getContext('2d');
 let image,x=0,y=0,drag=null;
 const mark=new Image();mark.onload=()=>{if(modal.isConnected)draw()};mark.src=window.__assetCX?window.__assetCX('assets/stops_CX/brand.png'):'./assets/stops_CX/brand.png';
 function draw(){
   let accent=kv==='prismatic'?'#ff8231':'#caff3f';
   ctx.fillStyle='#0a1832';ctx.fillRect(0,0,1440,1800);
   if(image){
    const s=Math.max(1440/image.width,1800/image.height)*zoom.value/100,w=image.width*s,h=image.height*s;
    x=Math.max((1440-w)/2,Math.min((w-1440)/2,x));y=Math.max((1800-h)/2,Math.min((h-1800)/2,y));
    ctx.drawImage(image,(1440-w)/2+x,(1800-h)/2+y,w,h)
   }else{
    ctx.strokeStyle=accent;ctx.lineWidth=4;
    for(let k=0;k<27;k++){ctx.beginPath();ctx.ellipse(690,900,450+19*k,330+16*k,-.73,.6,5.28);ctx.stroke()}
   }
   let shade=ctx.createLinearGradient(0,0,0,1800);shade.addColorStop(0,'#01091aad');shade.addColorStop(.28,'#01091a00');shade.addColorStop(.6,'#01091a00');shade.addColorStop(1,'#020913ec');ctx.fillStyle=shade;ctx.fillRect(0,0,1440,1800);
   function tx(t,px,py,s,color='#fff',max=1280){ctx.font='900 '+s+'px Arial, PingFang SC, sans-serif';ctx.fillStyle=color;ctx.fillText(t,px,py,max)}
   tx('第十一届体育产业嘉年华',68,85,39);tx('NO. 11',1198,85,43,accent);
   ctx.fillStyle='#ffffffa0';ctx.fillRect(68,114,1304,2);
   tx('我 将',66,205,50,accent);
   tx('成为不可替代',60,365,150);
   ctx.fillStyle='#ffffffc0';ctx.fillRect(68,1490,1304,2);
   if(mark.complete&&mark.naturalWidth)ctx.drawImage(mark,68,1554,453,122);
   ctx.textAlign='right';tx(input.value.trim()||'年度人物',1372,1645,86,'#fff',740);
   tx('S H A N G H A I    /    S I C    X I',1372,1722,32,accent);ctx.textAlign='left';
 }
 function finish(){shield.remove();inactive.forEach(x=>x.inert=false);document.querySelector('body').classList.remove('cover-active');window.removeEventListener('keydown',guard,true);modal.remove();image?.close();$('#show-cover')?.focus()}
 function guard(e){e.stopPropagation();if(e.key==='Escape')finish();if(e.key==='Tab'){let z=[...modal.querySelectorAll('button,input:not([hidden])')],i=z.indexOf(document.activeElement);e.preventDefault();z[(i+(e.shiftKey?-1:1)+z.length)%z.length].focus()}}
 window.addEventListener('keydown',guard,true);modal.querySelector('.cx-close').onclick=finish;
 modal.onclick=e=>e.stopPropagation();modal.onpointerdown=e=>e.stopPropagation();input.oninput=zoom.oninput=draw;
 $('#cover-file').onclick=()=>file.click();file.onchange=async()=>{if(!file.files[0])return;try{let next=await createImageBitmap(file.files[0]);if(!modal.isConnected){next.close();return}image?.close();image=next;modal.querySelector('p').textContent='照片只在本机处理。拖动可构图，滑动调节大小。';zoom.value=100;x=y=0;draw()}catch{modal.querySelector('p').textContent='请选用有效的 JPG、PNG 或 WebP 图片。'}};
 cv.onpointerdown=e=>{drag=[e.clientX,e.clientY,x,y];cv.setPointerCapture(e.pointerId)};
 cv.onpointermove=e=>{if(!drag)return;const f=1440/cv.clientWidth;x=drag[2]+(e.clientX-drag[0])*f;y=drag[3]+(e.clientY-drag[1])*f;draw()};cv.onpointercancel=cv.onpointerup=()=>drag=null;
 $('#cover-save').onclick=()=>{const a=document.createElement('a');a.download='成为不可替代_我的封面.png';a.href=cv.toDataURL();a.click()};draw();modal.querySelector('button').focus()
}
