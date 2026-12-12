import * as T from 'three';
export const spotsCX=[[3.96831, 7.08677], [3.33462, 6.27599], [2.7805, 5.40889], [2.31092, 4.49324], [1.9301, 3.53727], [1.64145, 2.54954], [1.44757, 1.53894], [1.35019, 0.51452], [1.35019, -0.51452], [1.44757, -1.53894], [1.64145, -2.54954], [1.9301, -3.53727], [2.31092, -4.49324], [2.7805, -5.40889], [3.33462, -6.27599], [3.96831, -7.08677]];
// Fixture centres surveyed from the 16 optical faces in v11b_pure_master_CX.blend.
// X/Y are the stage plane in metres. A mirrored pair shares one lighting channel.
export const programs={
 relay:{title:'极限接力',color:'#ff4828',other:'#ff9d52',bg:'#25090e'},
 tide:{title:'深水回声',color:'#12d4cf',other:'#2487fb',bg:'#001f2b'},
 flight:{title:'滞空一刻',color:'#966afa',other:'#e3fb54',bg:'#170b38'},
};
export function productionTheme(base,program,cue) {
 const p=programs[program];
 if(cue==='forum'||cue==='day')return {...base,sideGraze:'#ffc996',washL:'#ffd59d',washR:'#ffe8cd',stepLed:'#ffcf98',beam1:'#ffcf9e',beam2:'#ffd8a8',hemiSky:'#ecd8d4'};
 if(!p)return base;
 return {...base,sideGraze:p.color,sideHalo:p.other,washL:p.color,washR:p.other,beam1:p.color,beam2:p.other,stepLed:p.color,haloC:p.color,haloSide:p.other,bg:p.bg,fog:p.bg,hemiSky:new T.Color(p.color).lerp(new T.Color('#95a6c8'),.8)};
}
export function mountStage(parent,merge) {
 const rig=new T.Group();rig.name='StageRoundCX';parent.add(rig);
 const matrix=new T.Matrix4(),z=new T.Vector3(0,0,1),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),c=new T.Color();
 function batch(name,g,m) {
  const im=new T.InstancedMesh(g,m,16);im.name=name;im.frustumCulled=false;
  if(m.isShaderMaterial)im.setColorAt(0,new T.Color(0));
  im.instanceMatrix.setUsage(T.DynamicDrawUsage);rig.add(im);return im;
 }
 const put=(im,i,at,axis,x=1,y=1,zv=1)=>im.setMatrixAt(i,matrix.compose(at,axis,s.set(x,y,zv)));
 const metal=new T.MeshStandardMaterial({color:0x252936,roughness:.3,metalness:.62});
 const house=batch('Profile_300',merge([
    new T.CylinderGeometry(.15,.126,.224,32).rotateX(Math.PI/2),
    new T.TorusGeometry(.137,.014,8,32).translate(0,0,.109),
    ...[.052,.019,-.014,-.047,-.080].map(t=>new T.TorusGeometry(.143+t*.08,.007,5,28).translate(0,0,t)),
    new T.BoxGeometry(.073,.19,.078).translate(0,-.10,-.026)
 ].map(a=>a.toNonIndexed()),false),metal);
 const lens=batch('Lens_240',new T.CircleGeometry(.12,36).translate(0,0,.121),new T.MeshBasicMaterial({toneMapped:false}));
 const diodes=batch('LED_Fresnel_7',merge(Array.from({length:7},(_,i)=>new T.CircleGeometry(.033,16).translate(i?.076*Math.cos(i*Math.PI/3):0,i?.076*Math.sin(i*Math.PI/3):0,.124)),false),new T.MeshBasicMaterial({toneMapped:false}));
 const flare=new T.CanvasTexture((()=>{
    const el=document.createElement('canvas');el.width=el.height=256;
    const g=el.getContext('2d'),r=g.createRadialGradient(128,128,0,128,128,128);
    for(const [x,a] of [[0,1],[.055,.97],[.12,.55],[.24,.2],[.48,.061],[.75,.019],[1,0]])r.addColorStop(x,'rgba(255,255,255,'+a+')');
    g.fillStyle=r;g.fillRect(0,0,256,256);return el;
 })());
 const additive=()=>new T.MeshBasicMaterial({toneMapped:false,map:flare,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const glow=batch('Diffusion',new T.PlaneGeometry(1,1),additive());glow.renderOrder=5;
 const spots=batch('Deck pools',new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),additive());
 const rays=batch('Atmosphere',new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`varying vec2 st;varying vec3 rgb;
    void main(){st=uv;rgb=instanceColor;
     vec3 a=(modelMatrix*instanceMatrix[3]).xyz;
     vec3 d=mat3(modelMatrix)*instanceMatrix[2].xyz;
     vec3 side=normalize(cross(d,cameraPosition-a));
     float spread=length(instanceMatrix[0].xyz);
     vec3 v=a+d*uv.y+side*(uv.x-.5)*2.*(.118+uv.y*spread);
     gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
    }`,
    fragmentShader:`varying vec2 st;varying vec3 rgb;
    void main(){float r=abs(2.*st.x-1.);float v=st.y;
      float a=(.55*exp(-4.*r*r)+.45*exp(-14.*r*r))*(1.-smoothstep(.68,1.,r))*pow(1.-v,1.38)/(1.+4.6*v);
      gl_FragColor=vec4(rgb,a);
    }`
 }));rays.renderOrder=3;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const centers=spotsCX.map(([x,y])=>new T.Vector3(x,5.79,-y)),dir=new T.Vector3(),endpoint=new T.Vector3(),v=new T.Vector3();
 const identity=new T.Quaternion(),gain=new T.Color();
 const state={cue:'opening',theme:null,still:false};
 const phases={dark:[.23,.08,.13],opening:[1.04,1.18,.49],forum:[.38,.04,.18],transition:[1.12,1.43,.58],day:[.19,.015,.07],keynote:[.53,.11,.34]};
 function render(t,camera){
   if(!rig.parent.visible||!state.theme)return;
   const {cue,theme}=state; if(reduced.matches)t=1;
   if(state.still)t=state.lastTime??1;else state.lastTime=t;
   const [power,density,floor]=phases[cue]||phases.opening;
   for(let i=0;i<16;i++){
     const a=centers[i],n=Math.min(i,15-i),isRGB=n%2===0,side=Math.sign(a.z),sweep=cue==='transition'||cue==='opening',isShow=cue==='transition';
     const pulse=sweep?.88+.12*Math.sin(t*(isShow?1.55:.68)+n*.86):1;
     const aim=cue==='keynote'?.26:cue==='forum'?.50:.83;
     const fan=sweep?Math.sin(t*(isShow?.6:.24)+n*.41)*(isShow?4.3:1.8):0;
     endpoint.set(sweep?12.5+(n%3)*2.4:5.6, .5, a.z*aim+side*fan);
     dir.subVectors(endpoint,a);const len=dir.length();dir.normalize();q.setFromUnitVectors(z,dir);
     put(house,i,a,q);put(lens,i,a,q);put(diodes,i,a,q);
     c.set(isRGB?(n%4===0?theme.beam1:theme.beam2):cue==='forum'?'#ffe3ba':'#f4f8ff');
     lens.setColorAt(i,gain.copy(c).multiplyScalar((isRGB?.48:2.4)*power*pulse));
     diodes.setColorAt(i,gain.copy(c).multiplyScalar((isRGB?3:2.4)*power*pulse));
     const size=(isRGB?1.8:1.45)*(.82+power*.23);
     put(glow,i,p.copy(a).addScaledVector(dir,.17),camera.quaternion,size,size);glow.setColorAt(i,gain.copy(c).multiplyScalar(power*pulse*.98));
     put(rays,i,p,q,isRGB?1.36:.79,1,len-.17);rays.setColorAt(i,gain.copy(c).multiplyScalar(density*pulse*(isRGB?.92:.42)));
     v.set(5.53+(n%2===0?.4:0),.509,a.z*.74);
     put(spots,i,v,identity,4.3,1,2.9);spots.setColorAt(i,c.multiplyScalar(floor*pulse*(isRGB?.59:.19)));
   }
   for(const im of rig.children){im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true}
 }
 return {state,render,rig};
}
