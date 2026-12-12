// The 22 physical cameras stay fixed. Three extra stops are light, seating and artwork changes at 07A.
export function installPath(a, stages, show, canvas){
 const one=s=>document.querySelector(s), number=n=>String(n).padStart(2,'0');
 const thumb=k=>{const path='assets/stops_CX/'+k+'.webp';return window.__assetCX?window.__assetCX(path):'./'+path+'?v='+a.getStats().version};
 const pairs={relay:['opening','keynote','短跑 · 开场'],tide:['forum','1v3','蝶泳 · 圆桌'],flight:['transition','1v1','篮球 · 换场']};
 const names={'01A':'酒店街景','01B':'正门落客','01C':'街区鸟瞰','02A':'大堂全景','02B':'签到台','03A':'互动 A · 独立屏','03B':'互动 B · 热词墙','04A':'Beni 赛道','04B':'跟拍小车','05A':'沿窗长廊','05B':'立牌近景','06A':'年度封面','06B':'落地标识','07A':'主会场八翼','07B':'舞台侧面','07C':'回望 370 席','08A':'侧墙跑马灯','09A':'酒会大厅','09B':'酒会签到','09C':'旋转楼梯','09D':'酒会舞台','10A':'全馆地图'};
 const path=[];
 for(const room of a.AREAS)for(const i of room.slideIds){
   const code=a.SLIDES[i].code;
   path.push({i,code,title:names[code]||a.SLIDES[i].short});
   if(code==='07A')for(const art of Object.keys(pairs))path.push({i,code,art,title:stages[art].title});
 }
 const where=s=>path.findIndex(p=>p.i===s.slideIdx&&(p.code!=='07A'||(p.art||'')===s.stageArt));
 const tray=one('#forum-choices'),list=one('#all-stops'),open=one('#open-stops'),mode=one('#wheel-mode'),back=one('#btn-prev-slide'),ahead=one('#btn-next-slide');
 const menu=one('#stop-cards'), all=[{art:'',title:'大会原版'},...Object.entries(stages).map(([art,v])=>({art,title:v.title}))];
 const app=s=>s.slideCode.startsWith('07')||s.slideCode==='08A';
 const picture=(el,k)=>{if(el.dataset.src!==k){el.src=thumb(k);el.dataset.src=k}};
 tray.innerHTML='<div class="forum-caption">论坛主视觉<small>点击换场</small></div>'+all.map(({art,title})=>'<button data-scene="'+art+'" type="button"><img alt=""><span>'+title+'<small>'+(art?pairs[art][2]:'全馆主题')+'</small></span></button>').join('');
 function sync(){
   const s=a.getStats(),j=where(s);
   if(j<0)return;
   tray.hidden=!app(s);
   if(app(s))for(const el of tray.querySelectorAll('button')){
      el.setAttribute('aria-pressed',String(el.dataset.scene===s.stageArt));
      picture(el.firstElementChild,el.dataset.scene||(s.kv==='vortex'?'vortex':'07A'))
   }
   const step=number(j+1)+' / '+path.length;
   one('#path-count').textContent=step;
   one('#shot-title b').textContent=step;
   if(s.slideCode==='07A'&&s.stageArt){one('#shot-title span').textContent=stages[s.stageArt].title;one('#shot-title p').textContent='主会场八翼   /   '+pairs[s.stageArt][2]}
   else if(s.slideCode==='07A'){one('#shot-title span').textContent=a.SLIDES[s.slideIdx].heading;one('#shot-title p').textContent=a.SLIDES[s.slideIdx].caption}
   const current=path[j].title;one('#slide-counter').textContent=step+' · '+current;
   for(const [el,dir] of [[back,-1],[ahead,1]]){
     const t=path[(j+dir+path.length)%path.length].title;
     el.title=(dir<0?'上一景 · ':'下一景 · ')+t;
     el.setAttribute('aria-label',el.title);
   }
   one('#stop-live').textContent=step+'   '+current;
   if(list.open)for(const b of menu.children)b.setAttribute('aria-current',String(+b.dataset.pos===j));
   document.body.classList.toggle('in-forum',app(s))
 }
 function pick(art,wide=false){
   const s=a.getStats();
   show.close();a.setDrawerOpen(false);a.toggleInfoCard(false);
   if(s.walkerActive)a.exitWalkerMode(true);
   if(s.dimensionsVisible)a.setDimensionsVisible(false);
   if(wide||!app(s)||s.slideCode==='07C')a.goToSlide(10,true);
   const [light,chair]=pairs[art]||['opening','1v3'];
   a.setStageArt(art);a.applyLightingCue(light);a.setSeating(chair);sync()
 }
 function goto(j,fromDirectory=false){
   const target=path[(j+path.length)%path.length];
   show.close();a.toggleInfoCard(false);a.setDrawerOpen(false);
   const s=a.getStats();
   if(fromDirectory){
     if(s.dimensionsVisible)a.setDimensionsVisible(false);
     if(s.wallLessMode)a.setWallLess(false);
     if(s.walkerActive)a.exitWalkerMode(true)
   }
   if(target.code==='07A'&&!a.getStats().dimensionsVisible)pick(target.art||'',true);
   else a.goToSlide(target.i);
 }
 function step(dir){
   if(list.open||document.body.classList.contains('cover-active'))return;
   if(!one('#show-story').hidden){
     if(one('#play-visit').textContent==='暂停')one('#play-visit').click();
     one(dir===1?'#next-visit':'#prev-visit').click();return
   }
   const s=a.getStats();
   let j=where(s);
   if(s.dimensionsVisible||s.walkerActive){
     do{j=(j+dir+path.length)%path.length}while(path[j].art);
     a.goToSlide(path[j].i);return
   }
   goto(j+dir)
 }
 tray.addEventListener('click',e=>{const b=e.target.closest('button');if(b)pick(b.dataset.scene)});
 const close=()=>{list.close();open.setAttribute('aria-expanded','false')};
 list.addEventListener('close',()=>open.setAttribute('aria-expanded','false'));
 list.addEventListener('click',e=>{if(e.target===list||e.target.closest('#close-stops'))close()});
 list.addEventListener('keydown',e=>e.stopPropagation());
 open.onclick=()=>{
   if(list.open){close();return}
   a.setDrawerOpen(false);show.close();a.toggleInfoCard(false);
   if(!menu.childElementCount)path.forEach((p,j)=>{
     const el=document.createElement('button');
     el.dataset.pos=j;
     el.innerHTML='<img alt=""><span><b>'+number(j+1)+'</b>'+p.title+'</span>';
     el.onclick=()=>{close();goto(j,true)};
     menu.appendChild(el)
   });
   path.forEach((p,j)=>picture(menu.children[j].firstElementChild,p.art||(p.code==='07A'&&a.getStats().kv==='vortex'?'vortex':p.code)));
   list.showModal();open.setAttribute('aria-expanded','true');sync();
   const b=menu.querySelector('[aria-current=true]');b?.scrollIntoView({block:'nearest'});b?.focus({preventScroll:true})
 };
 let scrollViews=true,amount=0,prev=0,sign=0,lastStep=0;
 mode.onclick=()=>{scrollViews=!scrollViews;mode.setAttribute('aria-pressed',String(scrollViews));mode.textContent=scrollViews?'滚轮换景':'滚轮远近';amount=0};
 // Capture before OrbitControls. A trackpad flick has many decreasing deltas.
 window.addEventListener('wheel',e=>{
   if(!scrollViews||e.ctrlKey||e.metaKey||e.altKey||list.open||a.getStats().walkerActive||
      document.body.classList.contains('cover-active')||e.target.closest('#ctrl-drawer,#dim-drawer,#show-pane,#zone-card,#overview-legend,select,input'))return;
   if(Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY)return;
   e.preventDefault();e.stopImmediatePropagation();
   one('#welcome-toast').classList.add('hide');
   const now=performance.now(),delta=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?innerHeight:1),direction=Math.sign(delta),gap=now-prev;
   if(gap>175||sign!==direction)amount=0;
   const reversed=sign!==direction;sign=direction;prev=now;
   if(!reversed&&lastStep&&(now-lastStep<230||(gap<80&&Math.abs(delta)<60&&now-lastStep<610)))return;
   amount+=delta;
   if(Math.abs(amount)<36)return;
   amount=0;lastStep=now;step(direction)
 },{capture:true,passive:false});
 const resize=()=>{const b=one('.presenter-stack');document.body.style.setProperty('--cx-controls',Math.ceil(b.offsetHeight+parseFloat(getComputedStyle(b).bottom))+'px')};
 new ResizeObserver(resize).observe(one('.presenter-stack'));resize();
 return {sync,step,pick}
}
