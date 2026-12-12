// Virtual guests. World +Y is up, the unrotated figure faces +Z. Dimensions in metres.
// Face and articulated hands use the offline CC0 data described in assets/people_CX/LICENSE_CX.md.
import * as THREE from 'three';
import { anatomyCX } from '../assets/people_CX/anatomy_CX.js?v=1';

const X=[1,0,0], Y=[0,1,0], Z=[0,0,1], PI=Math.PI;
const add=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]];
const diff=(a,b)=>add(a,b,-1);
const mul=(v,s)=>[v[0]*s,v[1]*s,v[2]*s];
const unit=v=>mul(v,1/(Math.hypot(...v)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(a,b,f)=>add(a,diff(b,a),f);
const lin=Array.from({length:256},(_,i)=>Math.round(255*new THREE.Color().setRGB(i/255,0,0,THREE.SRGBColorSpace).r));
const rgb=c=>Array.isArray(c)?c:[c>>16,(c>>8)&255,c&255];
const shade=(c,f)=>mul(rgb(c),f);
const details={};
function unpack(name) {
  if(details[name])return details[name];
  const [n,s]=anatomyCX[name], bin=Uint8Array.from(atob(s),v=>v.charCodeAt(0));
  const p=new Int16Array(bin.buffer,0,n*3), c=bin.subarray(n*6,n*9), tri=[];
  for(let i=n*9;i<bin.length;i+=2)tri.push(bin[i]+256*bin[i+1]);
  return details[name]={n,p,c,tri};
}
class Garment {
  constructor(far=false){this.far=far;this.coords=[];this.colors=[];this.faces=[];}
  point(p,c) {
    this.coords.push(...p);
    const q=rgb(c);
    for(let k=0;k<3;k++)this.colors.push(lin[Math.max(0,Math.min(255,Math.round(q[k])))]);
    return this.coords.length/3-1;
  }
  detail(name,fn,flip=false) {
    const d=unpack(name), b=this.coords.length/3;
    for(let i=0;i<d.n*3;i+=3){
      const p=fn(d.p[i]/4e4,d.p[i+1]/4e4,d.p[i+2]/4e4,d.c[i],d.c[i+1],d.c[i+2]);
      this.point(p[0],p[1]);
    }
    for(let i=0;i<d.tri.length;i+=3)this.faces.push(b+d.tri[i],b+d.tri[i+(flip?2:1)],b+d.tri[i+(flip?1:2)]);
  }
  loft(rows,c,n=12,u=X,w=Z) {
    if(this.far){
      n=Math.max(4,Math.ceil(n*.56));
      if(rows.length>=8)rows=rows.filter((_,j)=>!j||j%2||j===rows.length-1);
    }
    const start=this.coords.length/3;
    for(let k=0;k<rows.length;k++){
      const [o,a,b,col=c]=rows[k];
      for(let i=0;i<n;i++){
        const t=i*PI*2/n;
        const v=this.point(add(add(o,u,a*Math.cos(t)),w,b*Math.sin(t)),col);
        if(k){const j=(i+1)%n-i;this.faces.push(v-n,v,v-n+j, v-n+j,v,v+j);}
      }
    }
    const end=start+n*(rows.length-1);
    for(let i=1;i<n-1;i++)this.faces.push(start,start+i,start+i+1,end,end+i+1,end+i);
  }
  pipe(a,b,c,rows,n=9){
    const dir=unit(diff(b,a)), w=unit(cross(Math.abs(dir[0])<.92?X:Z,dir)),u=cross(dir,w);
    this.loft(rows.map(([t,r,q=r,k=c])=>[mix(a,b,t),r,q,k]),c,n,u,w);
  }
  line(a,b,r,c,r2=r,n=6){this.pipe(a,b,c,[[0,r],[1,r2]],n);}
  blob(o,a,b,d,c,n=10,m=6){
    if(this.far)m=Math.min(m,4);
    const rows=[];
    for(let i=0;i<=m;i++){
      const t=(i/m-.5)*3.04;
      rows.push([add(o,Y,b*Math.sin(t)),a*Math.cos(t),d*Math.cos(t)]);
    }
    this.loft(rows,c,n);
  }
  panel(p,c){
    const a=p.map(v=>this.point(v,c));
    for(let i=1;i<a.length-1;i++)this.faces.push(a[0],a[i],a[i+1]);
  }
  mesh(mat,name){
    const g=new THREE.BufferGeometry();
    g.setIndex(this.faces);
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.coords,3));
    g.setAttribute('color',new THREE.Uint8BufferAttribute(this.colors,3,true));
    g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    const mesh=new THREE.Mesh(g,mat);
    mesh.name=name;mesh.receiveShadow=true;
    return mesh;
  }
}
const skinTones=[0xe6ad8e,0xdfa681,0xbb7b59,0xf3c3a1,0xbf8868,0xa46544,0xeab193,0xe6b294];
const wool=[0x344457,0x1f3045,0x736959,0x5d3b4c,0xb4a089,0x354753,0x985444,0x424c43];
const shirt=0xeeeae1, ink=0x252834, belt=0x322b29, gold=0xd8b27c, coal=0x201f25;
const roles={
  // body heading, posture, tailoring, colour, height, head counter-turn
  'MagCover_01':[-.92,'sport','athlete',2,1.68,-.30],
  'Lobby_Host_01':[-1.50,'greet','host',3,1.69,.08],
  'Lobby_Host_02':[-1.70,'tablet','host',1,1.66,-.14],
  'Lobby_Guest_01':[.85,'walk','suit',4,1.79,.18],
  'Lobby_Guest_02':[2.82,'phone','blazer',0,1.70,-.18],
  'Foyer_Bartender':[1.16,'serve','staff',1,1.76,-.08],
  'Foyer_F3Greet_L':[.34,'greet','host',0,1.70,.25],
  'Foyer_F3Greet_R':[-.72,'invite','host',3,1.71,-.17],
  'Foyer_IZ1_Viewer_01':[-2.49,'phone','day',6,1.70,.15],
  'Foyer_VIP_Stroll':[1.39,'walk','suit',5,1.74,-.16],
  'Beni_01':[.27,'phone','day',0,1.72,.09],
  'Beni_02':[-.64,'relax','blazer',7,1.66,-.08],
  'SM_FOH_Tech_Audio':[-2.76,'board','crew',0,1.71,-.12],
  'SM_FOH_Tech_Lighting':[-2.77,'board','crew',1,1.75,.03],
  'SM_B1_Human_Bartender_00':[1.46,'serve','staff',6,1.74,.16],
  'SM_B1_Human_Guest_00':[.51,'glass','suit',0,1.75,-.47],
  'SM_B1_Human_Guest_01':[-2.69,'chat','blazer',4,1.66,-.31],
  'SM_B1_Human_Guest_02':[-1.31,'chat','suit',2,1.76,-.17],
  'SM_B1_Human_Guest_03':[1.45,'glass','host',6,1.67,-.19],
  'SM_B1_Human_Guest_04':[1.31,'glass','suit',1,1.78,.32],
  'SM_B1_Human_Guest_05':[-1.43,'chat','blazer',3,1.68,-.15],
  'SM_B1_Human_Guest_06':[1.77,'walk','suit',7,1.74,-.28],
  'Stage_Keynote_Speaker':[1.56,'speak','suit',1,1.79,.14],
  'Stage_1v1_Guest_0':[1.89,'mic','suit',0,1.77,.33],
  'Stage_1v1_Guest_1':[1.23,'sit','blazer',4,1.71,-.34],
  'Stage_1v3_Guest_0':[1.81,'sit','suit',2,1.76,.39],
  'Stage_1v3_Guest_1':[1.65,'mic','blazer',4,1.71,.18],
  'Stage_1v3_Guest_2':[1.48,'sit','suit',1,1.78,-.39],
  'Stage_1v3_Guest_3':[1.33,'sit','suit',7,1.75,-.48],
};
function makeHead(g,{woman,skin,style,idx,athlete,mode}){
  const hc=[0x262124,0x211e20,0x3c2e2a,0x342626,0x292325,0x21191b,0x47302b,0x413a36][idx];
  const s=rgb(skin);
  if(g.far){
    // At 12 m the face is about 15 px high. Preserve its relief and outline.
    g.loft([[[0,.005,.034],.039,.055],[[0,.06,.026],.067,.082],[[0,.107,.016],.083,.093],[[0,.156,.01],.082,.089],[[0,.204,.003],.049,.052]],skin,16);
    g.blob([0,.161,-.008],.094,.077,.109,hc,14,5);
    g.blob([0,.108,-.059],.088,.091,.055,hc,12,4);
    if(woman)g.blob([0,.043,-.067],.106,.104,.068,hc);
    for(const f of [-1,1])g.line([f*.018,.112,.108],[f*.057,.11,.088],.0065,hc,.0045,5);
    return;
  }
  for(const k of ['face','eye','brow'])g.detail(k,(x,y,z,r,v,b)=>{
    const jaw=Math.max(0,Math.min(1,(.1-y)/.072));
    
    const jawWidth=woman?.136:.024*(idx%4);
    x*=.96-jaw*jawWidth;
    // Tuck the open neck ring below the collar, keeping the chin untouched.
    if(y<.032 && z<.063) {
      const r=Math.hypot(x,z+.005), a=(.032-y)/.083;
      const k=Math.min(1,(.055-.032*a)/Math.max(.001,r));
      x*=k; z=(z+.005)*k-.005;
    }
    if(woman) {
      if(k==='brow') {
        y=.118+(y-.116)*.66+.004*Math.sin(Math.abs(x)*40);
        z+=.002;
      }
      if(y>.055 && y<.092 && z>.104)z-=(z-.104)*.38*Math.sin((y-.055)*PI/.037);
      if(y<.100 && z>.053)y+=.015*jaw;
      if(k==='face' && y<.07 && z>.066){
        const d=Math.abs(x);
        y+=.005*Math.min(1,d/.026)*Math.exp(-((y-.052)**2/.0003));
        x*=.98;
      }
    }
    let col=k==='brow'?shade(hc,.87):k==='eye'?(v<166||v-b>32?[54,38,29]:[222,212,199]):[
      r*s[0]/208,v*s[1]/173,b*s[2]/148];
    if(k==='face'&&z>.094&&Math.abs(x)<.030){
      const lip=Math.abs((woman?.049:.036)-y);
      if(lip<.007)col=woman?shade(0xb9524c,1-lip*15):shade(col,.78);
    }
    if(k==='face'&&z>.065&&y<.043&&woman)col=mix(col,s,.48);
    if(k==='face'&&z>.065&&y<.047&&!woman)col=shade(col,idx%2?.90:.97);
    return [[x,y*(woman?.977:1),z*(woman?.91:1)],col];
  });
  const bob=woman&&(idx%2===0||mode==='invite'), afro=athlete;
  const xw=woman?.090:.094;
  g.blob([0,.134,-.032],xw,.091,.084,hc,14);
  g.blob([0,.181,.012],xw,.050,.100,shade(hc,1.04),16);
  if(afro){
    // Tight curls, individually offset along the hairline.
    for(let n=0;n<3;n++)for(let i=0;i<14-n*3;i++){
      const t=2*PI*(i+.4*n)/(14-3*n), r=.072-.021*n;
      g.blob([Math.cos(t)*r,.179+n*.023+.006*Math.sin(4*t),Math.sin(t)*(r+.014)],.026,.026,.026,shade(hc, .90+.18*Math.sin(3*t)),7,4);
    }
  }else{
    const side=idx%2?1:-1;
    if(woman) {
      // Swept part and temple curls, layered over the ears.
      for(const f of [-1,1]){
        const d=side*f, dy=d>0?0:.02;
        g.loft([
          [[f*.082,.048+dy,.011],.011,.025],
          [[f*.085,.066+dy,.021],.014,.032],
          [[f*.077,.111+dy,.043],.019,.048],
          [[f*.065,.14+dy,.055],.022,.045],
          [[f*.043,.159+dy,.081],.033,.035],
          [[.019*side-.006*d,.183-.008*d,.072+.005*d],.033,.04],
          [[.018*side-.009*d,.203-.006*d,.054+.004*d],.025,.039]
        ],shade(hc,f>0?1.14:1.05),9);
      }
    }else if(idx%3===1){
      g.loft([[[0,.152,.074],.064,.036],[[0,.174,.061],.075,.058],[[.009,.21,.048],.055,.054],[[.021,.223,.029],.029,.028]],hc,12);
    }else{
      g.loft([[[0,.146,.062],.067,.042],[[-.015,.168,.066],.066,.049],[[.006,.195,.060],.062,.05],[[.027,.219,.028],.052,.053],[[.034,.223,.016],.035,.04]],shade(hc,1.1),12);
    }
  }
  for(const f of [-1,1]){
    g.blob([f*.073,.138,-.009],.018,.049,.064,hc,9,5);
    if(woman){
      g.blob([f*.073,.072,.025],.005,.006,.006,gold,7,4);
      if(bob)g.loft([
        [[f*.084,-.072,-.05],.020,.031],
        [[f*.083,-.052,-.054],.028,.06],
        [[f*.083,.027,-.039],.029,.085],
        [[f*.080,.111,-.032],.028,.091],
        [[f*.064,.175,-.018],.023,.075]
      ],shade(hc,.95),10);
    }
  }
  if(woman){
    if(bob)g.loft([[[0,-.079,-.092],.082,.032],[[0,-.056,-.089],.102,.047],[[0,.057,-.075],.11,.063],[[0,.142,-.052],.098,.069],[[0,.194,-.05],.072,.047]],hc,14);
    else g.blob([0,.17,-.103],.056,.057,.046,hc);
  }
  if(mode==='board'||(!woman&&idx===7)){
    for(const q of [-1,1]){
      g.line([0,.112,.111],[.063*q,.110,.100],.0028,coal);
      g.line([.063*q,.110,.100],[.076*q,.102,.002],.0025,coal);
      g.line([.063*q,.110,.100],[.056*q,.087,.100],.0023,coal);
      g.line([.056*q,.087,.100],[.014*q,.089,.107],.0023,coal);
      g.line([.014*q,.089,.107],[.008*q,.111,.111],.0022,coal);
    }
  }
}
function hand(g,p,wrist,to,s,clench){
  const dir=unit(diff(to,wrist));
  const up=Math.abs(dir[1])>.72?Z:Y;
  const side=mul(unit(cross(up,dir)),s), thumb=unit(cross(dir,mul(side,s)));
  // Local +X follows wrist to fingertips. Curl around a grip, not around the wrist.
  if(g.far){
    g.line(wrist,add(wrist,dir,clench?.113:.147),.036,p.skin,.029,8);
    return;
  }
  g.detail('hand',(x,y,z,r)=>{
    const t=Math.max(0,x-.094), f=clench?16.2:5.6;
    const a=x-t+Math.sin(t*f)/f,b=z-(1-Math.cos(t*f))/f;
    const scale=p.woman?.75:.84;
    return [add(wrist,add(add(mul(dir,a),thumb,y),side,b),scale),shade(p.skin,Math.min(1.04,r/211))];
  },s<0);
}
const vermilion=0xe54d28, cobalt=0x183461, cloud=0xeee8da;
function basketball(g,c) {
  g.blob(c,.121,.121,.121,0xc05c28,26,17);
  for(let i=0;i<4;i++){
    let prev;
    for(let j=0;j<=28;j++){
      const t=j*PI/14, a=i<2?i*PI/2:1.57+(i===2?-1:1)*(.76+.31*Math.cos(2*t));
      const local=new THREE.Vector3(Math.cos(t)*Math.cos(a),Math.cos(t)*Math.sin(a),Math.sin(t));
      local.applyEuler(new THREE.Euler(.2,.51,-.45));
      const q=add(c,local.toArray(),.121);
      if(prev)g.line(prev,q,.0023,coal,.0023,4);prev=q;
    }
  }
}
function buildLegs(g,p) {
  const {athlete,woman,sit,mode,pants,sports}=p;
  const legW=woman?.90:1;
  for(const f of [-1,1]) {
    const hip=[f*(woman?.096:.093),sit?.536:.957,sit?-.184:0];
    const ankle=[f*(sit?.126:athlete?(f>0?.184:.123):mode==='walk'?.105:.124),.093,sit?.176+.036*f:mode==='walk'?.168*f:athlete?-.079*f:.035*f];
    const knee=[f*(sit?.119:athlete?(f>0?.164:.106):.110),sit?.518:.527,sit?.212:ankle[2]*.58+.025];
    const sizes=[[0,.092,.113],[.08,.1,.118],[.24,.101,.109],[.57,.091,.095],[.87,.075,.077],[1.016,.072,.073]];
    if(sit){
      g.pipe(hip,knee,pants,sizes.map(([t,a,b])=>[t,a*legW,b*legW]),10);
      g.pipe(knee,ankle,pants,[[-.07,.070*legW,.077*legW],[.12,.071*legW,.076*legW],[.64,.059*legW,.060*legW],[.87,.056*legW,.060*legW],[1.06,.053*legW,.056*legW]],10);
      g.blob(knee,.073*legW,.075*legW,.076*legW,pants,9,5);
    }else{
      const foot=[[-.026,.050,.055],[.025,.054,.057],[.1,.050,.056],[.13,.055,.058],[.32,.058,.061],[.66,.069,.072],[.875,.067,.071],[.94,.069,.075],[1,.070,.075]];
      const thigh=[[.14,.072,.079],[.45,.084,.089],[.74,.089,.093],[.92,.089,.096],[1.03,.081,.086]];
      g.loft(foot.map(([t,a,b])=>[mix(ankle,knee,t),a*legW,b*legW])
        .concat(thigh.map(([t,a,b])=>[mix(knee,hip,t),a*legW,b*legW])),pants,12);
    }
    if(athlete){
      const a=add(hip,X,f*.086), b=add(knee,X,f*.071), c=add(ankle,X,f*.051);
      g.line(a,b,.009,cloud,.006);g.line(b,c,.006,cloud,.004);
      g.line(add(a,Z,.018),add(mix(a,b,.72),Z,.018),.008,vermilion,.006);
    }
    const shoe=sports?cloud:belt;
    const shoeRows=[[0,.045,.052,.117,coal],[.017,.047,.057,.133,sports?0xf4efe3:0x392e2c],
      [.028,.044,.058,.133,sports?shirt:0x433831],[.038,.043,.056,.132,shoe],
      [.055,.040,.052,.13,shoe],[.074,.029,.05,.10,shoe],[.098,-.004,.047,.067,shoe],[.117,-.007,.043,.054,shoe]];
    g.loft(shoeRows.map(([y,z,w,d,c])=>[[ankle[0]+f*z*.16,y,ankle[2]+z],w*legW,d*legW,c]),shoe,14);
    if(sports) {
      for(let i=0;i<4;i++)g.line(add(ankle,[-.027,-.001-i*.006,.042+i*.015]),add(ankle,[.029,-.001-i*.006,.041+i*.015]),.003,0xb8b3aa);
      g.line(add(ankle,[f*.048,-.055,.005]),add(ankle,[f*.049,-.028,.072]),.011,athlete?vermilion:cobalt,.005);
    }
  }
}
function buildJacket(g,p) {
  const {athlete,woman,sit,top,staff,style,sports,pants}=p;
  const w=woman?.90:1;
  const at=([x,y,z])=>[x*w,y+(sit?-.426:0),z+(sit?-.18:0)];
  const hem=athlete?1.007:staff?.999:sit?.949:.874;
  const a=athlete?1.045:1;
  g.loft([[.860,.054,.042],[.89,.119,.078],[.934,.179,.103],[.972,.184,.115],[1.047,.161,.099]].map(([y,r,d])=>[at([0,y,0]),r*w,d]),pants,13);
  const shape=[[hem,.207,.150],[hem+.018,.208,.149],[1.046,athlete?.211:.192,.141],[1.084,athlete?.204:.184,.130],[1.146,woman?.159:.179,.114],[1.236,.187,.122],[1.329,.209,woman?.140:.13],[1.401,.224,.125],[1.460,.237,.112],[1.482,.215,.105],[1.509,.136,.086],[1.534,.072,.068]];
  g.loft(shape.map(([y,b,d],i)=>[at([0,y,0]),b*w*a,d,athlete&&i<2?cobalt:top]),top,20);
  g.loft([[[0,1.478,0],.071,.070],[[0,1.574,0],.053,.054],[[0,1.609,.006],.044,.044]].map(([o,b,d])=>[at(o),b*w,d]),p.skin,13);
  if(sports||style==='crew'){
    const trim=athlete?vermilion:ink;
    g.loft([[at([0,1.49,0]),.098*w,.086],[at([0,1.534,0]),.086*w,.078],[at([0,1.55,0]),.084*w,.077]],trim,14);
    for(let i=1;i<shape.length;i++){
      const [y0,,r0]=shape[i-1],[y1,,r1]=shape[i];
      g.line(at([0,y0,Math.max(r0+.002,y0<1.38?.137:.081)]),at([0,y1,Math.max(r1+.002,y1<1.38?.137:.081)]),.0045,ink);
    }
    if(athlete){
      for(const s of [-1,1]) {
        for(const [y,b,col] of [[1.247,.062,cobalt],[1.223,.014,vermilion]]) {
          const steps=[[0,0,.134],[.070,.032,.131],[.144,.063,.110],[.201,.112,.080],[.235,.153,.036]];
          for(let i=1;i<steps.length;i++){
            const [x,h,z]=steps[i-1],[xx,hh,zz]=steps[i];
            const panel=[[x*s,y+h,z],[xx*s,y+hh,zz],[xx*s,y+hh+b,zz],[x*s,y+h+b,z]].map(at);
            g.panel(s>0?panel:panel.reverse(),col);
          }
        }
      }
      for(const x of [.074,.092])g.line(at([x,1.383,.122]),at([x+.005,1.423,.117]),.006,vermilion,.006);
    }
  } else {
    const tie=!woman&&!staff;
    const base=staff?ink:shirt;
    const chest=woman?.146:.136;
    for(const s of [-1,1]){
      const patch=(pts,col)=>{const pp=pts.map(([x,y,z])=>at([x*s,y,z]));g.panel(s>0?pp:pp.reverse(),col);};
      if(!staff){
        patch([[0,woman?1.28:1.176,.134],[.064,1.381,chest+.001],[.078,1.505,.09],[0,1.52,.107]],shirt);
        if(woman)patch([[0,1.406,.152],[.053,1.477,.127],[.048,1.522,.098],[0,1.53,.112]],p.skin);
        patch([[0,1.175,.132],[.142,1.377,.108],[.111,1.420,.12],[.144,1.433,.094],[.075,1.518,.099],[.064,1.382,chest+.004]],shade(top,1.20));
        patch([[.008,1.48,.121],[.054,1.415,.137],[.079,1.497,.11],[.06,1.523,.077]],shirt);
      }else{
        patch([[0,1.04,.142],[.187,1.047,.077],[.139,1.328,.105],[0,1.343,.136]],base);
        g.line(at([s*.134,1.316,.101]),at([s*.059,1.494,.095]),.010,ink);
      }
    }
    if(tie)g.panel([[0,1.19,.137],[.025,1.227,.137],[.013,1.45,.139],[.023,1.48,.125],[-.023,1.48,.125],[-.013,1.45,.139],[-.025,1.227,.137]].map(at),0x763b38);
    if(woman){
      g.line(at([-.057,1.493,.112]),at([.047,1.467,.13]),.012,0xaf5033);
      g.line(at([.057,1.493,.112]),at([.032,1.467,.13]),.011,0xd5714e);
      g.line(at([.036,1.467,.13]),at([.054,1.369,.155]),.011,0xaf5033,.017);
    }
    if(!staff){
      for(const [y,z] of [[1.137,.118],[1.053,.133]])g.blob(at([.008,y,z]),.008,.008,.006,woman?gold:ink,7,4);
      g.line(at([.096,1.331,chest-.014]),at([.152,1.339,.097]),.007,woman?gold:shirt);
    }
  }
  if((!sit&&!sports&&!woman&&p.idx%2===0)||style==='crew'){
    for(const s of [-1,1])g.line(at([s*.082,1.496,.092]),at([0,1.205,.143]),.006,0x9e4936);
    g.panel([[-.044,1.088,.14],[.044,1.088,.14],[.044,1.201,.15],[-.044,1.201,.15]].map(at),shirt);
    g.line(at([-.044,1.179,.153]),at([.044,1.179,.153]),.011,vermilion);
  }
}
function buildArms(g,p) {
  const {mode,top,woman,athlete,sit,staff,sports}=p;
  const r=woman?.87:1;
  const up=v=>add(v,[0,-.426,-.18],sit?1:0);
  
  for(const s of [-1,1]){
    const shoulder=up([s*(woman?.192:.213),1.445,0]);
    let elbow=[s*.244,1.164,-.015], end=[s*.245,.905,.060], dir=[s*-.12,-1,.15], grip=false;
    const right=s===-1;
    let mic=false,glass=false;
    if(mode==='walk'){
      elbow=[s*.239,1.16,-s*.092];end=[s*.222,.945,-s*.189+.068];dir=[0,-1,.5];
    }else if(athlete){
      if(right){elbow=[-.29,1.162,-.018];end=[-.378,1.054,.206];dir=[.86,-.12,.38];}
      else{elbow=[.259,1.154,-.043];end=[.228,.897,.061];dir=[-.08,-1,.16];}
    }else if((mode==='mic'||mode==='speak')&&right){
      elbow=[-.236,1.17,.074];end=[-.125,1.38,.219];dir=[.85,.45,-.28];grip=mic=true;
    }else if(sit){
      elbow=[s*.227,1.173,.052];end=[s*.143,1.061,.266];dir=[s*-.38,-.18,1];
    }else if(mode==='greet'||(mode==='invite'&&right)){
      elbow=[s*.221,1.163,.004];end=[s*.063,1.074+(right?.021:0),.155];dir=[-s,-.31,right?.28:.05];grip=true;
    }else if(mode==='invite'||mode==='speak'||(mode==='chat'&&right)) {
      elbow=[s*.254,1.157,.012];end=[s*(mode==='chat'?.210:.344),mode==='speak'?1.23:1.156,.249];dir=[s*.22,.5,1];
    }else if(mode==='tablet'||mode==='phone'||mode==='serve'||mode==='board'){
      const tab=mode==='tablet',phone=mode==='phone',work=mode==='board';
      elbow=[s*(tab?.224:.214),1.169,.038];
      end=[s*(work?.154:phone?.088:tab?.134:.113),phone?1.261+s*.013:work?.966:1.096,.235+(phone?.007*s:0)];
      dir=[s*(work?-.26:-.74),phone?.45:work?-.4:.23,1];grip=!work;
    }else if(right&&mode==='glass'){
      elbow=[-.211,1.17,.022];end=[-.16,1.165,.272];dir=[.94,.24,.23];grip=glass=true;
    }
    const e=up(elbow), w=up(end);
    g.pipe(shoulder,e,top,[[-.139,.038*r],[-.066,.067*r],[.06,.074*r],[.28,.073*r],[.76,.061*r],[.97,.063*r],[1.065,.053*r]],11);
    g.pipe(e,w,top,[[-.10,.055*r],[.068,.067*r],[.19,.064*r],[.35,.060*r],[.85,.047*r],[.945,.049*r],[.985,.045*r]],10);
    if(athlete){
      g.pipe(shoulder,e,cobalt,[[.263,.076],[.53,.071]],11);
      g.pipe(shoulder,e,vermilion,[[.573,.069],[.64,.067]],11);
    }
    g.pipe(e,w,staff?shirt:p.sports?cobalt:shirt,[[.95,.047*r],[1.027,.042*r]],10);
    hand(g,p,w,add(w,dir),s,grip);

    if(mic){
      const h=add(w,[.065,.041,-.04]),tip=add(h,[-.009,.118,-.022]);
      g.line(add(h,[.015,-.117,.032]),tip,.017,ink,.021,10);
      g.blob(tip,.030,.037,.03,coal);
    }else if(glass){
      const m=add(w,[.086,.024,.019]);
      g.line(add(m,Y,-.058),add(m,Y,.077),.0036,0xe1ceab);
      g.pipe(m,add(m,Y,.157),0xc4ac81,[[.34,.012],[.58,.035],[.98,.031],[1,.033, .033,shirt]],10);
      g.blob(add(m,Y,-.056),.030,.003,.030,0xdec6a5,9,4);
    }
  }
  if(athlete)basketball(g,[-.286,1.16,.203]);
  if(mode==='tablet'||mode==='phone'){
    const x=mode==='tablet'?.117:.044,y=mode==='tablet'?1.135:1.302;
    g.loft([[[0,y-.075,.277],x,.012],[[0,y+.070,.339],x,.012]],ink,10);
  }
}
// Retain caller-owned pivots for room culling, staged variants, ambient occlusion and picking.
// Two draws per visible guest. Head turns and gaze are decoupled from the grounded feet.
export function installPeopleCX({animatedHumans,pickableMeshes}){
  const begin=performance.now(), report={count:0,triangles:0,farTriangles:0,draws:0,unknown:[],roles:{}};
  const material=new THREE.MeshStandardMaterial({
    name:'CX_Tailoring',vertexColors:true,roughness:.71,metalness:0,envMapIntensity:.47,
    emissive:new THREE.Color(0x080604),emissiveIntensity:.32
  });
  const previous=new Set();
  for(const h of animatedHumans){
    const key=h.key.replace(/^SM_ScaleHuman_/,'');
    const spec=roles[key];
    if(!spec){report.unknown.push(h.key);continue;}
    const [yaw,mode,style,idx,height,counter]=spec;
    const sit=h.isSeated, woman=style==='host'||style==='blazer';
    const athlete=style==='athlete',staff=style==='staff', sports=athlete||style==='day';
    const skin=skinTones[idx];
    const top=staff?shirt:athlete?cloud:style==='crew'?ink:wool[idx];
    const pants=athlete?0x283654:staff?ink:style==='suit'?wool[idx]:0x333641;
    const profile={idx,skin,top,pants,mode,style,woman,sit,athlete,staff,sports};
    const face=new Garment(), garment=new Garment();
    makeHead(face,profile);
    buildLegs(garment,profile);buildJacket(garment,profile);buildArms(garment,profile);
    const base=garment.mesh(material,h.key+'_TailoredBody_CX');
    const head=face.mesh(material,h.key+'_Head_CX');
    const actor=new THREE.LOD();
    const near=new THREE.Group();
    near.add(base,head);
    actor.addLevel(near,0);
    let farHead;
    // Keep a full-detail cover model in both magazine views.
    if(!athlete){
      const farFace=new Garment(true),farSuit=new Garment(true);
      makeHead(farFace,profile);
      buildLegs(farSuit,profile);buildJacket(farSuit,profile);buildArms(farSuit,profile);
      const low=new THREE.Group(),farBody=farSuit.mesh(material,h.key+'_BodyFar_CX');
      farHead=farFace.mesh(material,h.key+'_HeadFar_CX');
      low.add(farBody,farHead);
      low.visible=false;
      if(h.isStage)farBody.castShadow=farHead.castShadow=true;
      actor.addLevel(low,12,.10);
      report.farTriangles+=(farHead.geometry.index.count+farBody.geometry.index.count)/3;
    }
    actor.name=h.key+'_Actor_CX';

    head.position.set(0,(sit?1.168:1.594)-(woman?.022:.009),sit?-.167:.011);
    farHead?.position.copy(head.position);
    const scale=height/(head.position.y+head.geometry.boundingBox.max.y+(sit?.426:0));
    actor.rotation.y=yaw;
    actor.scale.setScalar(scale);
    if(h.isStage){head.castShadow=true;base.castShadow=true;}
    for(const obj of [...h.pivot.children]){
      if(!obj.name||!obj.isMesh)continue;
      previous.add(obj);
      h.pivot.remove(obj);
    }
    h.pivot.add(actor);
    pickableMeshes.push(base,head);
    const {phase}=h, still=athlete?.27:1;
    const tilt=key==='Beni_02'?.40:mode==='phone'?.42:mode==='tablet'?.25:mode==='board'?.25:mode==='sport'?-.047:0;
    h.poseCX=(elapsed,greetYaw=0,greetNod=0)=>{
      h.pivot.rotation.set(0,0,0);
      h.pivot.scale.set(1,1,1);
      const inhale=Math.sin(elapsed*1.43+phase);
      actor.scale.y=scale*(1+.0014*inhale);
      head.rotation.set(tilt+.023*still*Math.sin(elapsed*.94+phase)+greetNod,
        counter+.081*still*Math.sin(elapsed*.68+phase)+greetYaw,
        .021*still*Math.sin(elapsed*.43+phase*.83),'YXZ');
      if(farHead)farHead.quaternion.copy(head.quaternion);
    };
    h.poseCX(0);
    const tris=(head.geometry.index.count+base.geometry.index.count)/3;
    report.roles[key]={height,mode,tris};
    if(athlete)report.farTriangles+=tris;
    report.count++;report.triangles+=tris;report.draws+=2;
  }
  for(let i=pickableMeshes.length-1;i>=0;i--)if(previous.has(pickableMeshes[i]))pickableMeshes.splice(i,1);
  report.removed=previous.size;
  report.milliseconds=performance.now()-begin;
  return report;
}
