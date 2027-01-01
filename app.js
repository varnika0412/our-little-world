const $=id=>document.getElementById(id), T=THREE;
const LOC=[['Our Beginning',0,24],['Little Moments',-22,12],['Date Diaries',-25,-12],['Special Days',0,-28],['Our Little Home',23,-14],['Love Tree',20,11],['Treasure of Us',-9,-7]];
const NAME={mommy:'Mommy',sonny:'Sonnyyy'};
let db,me,other,mems=[],chan,online=false,low=localStorage.getItem('low')=='1';
const el=(tag,text,props={})=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return Object.assign(e,props)};
let toastT;function toast(t){const e=$('toast');e.textContent=t;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>e.style.opacity=0,3500)}

/* login */
$('enter').onclick=async()=>{sound.start();if(!window.SUPABASE_URL){$('login').hidden=false;$('err').textContent='Setup needed: fill in config.js (see README).';return}
 db=db||supabase.createClient(SUPABASE_URL,SUPABASE_KEY);const {data}=await db.auth.getSession();$('enter').hidden=true;data.session?begin():$('login').hidden=false};
$('login').onsubmit=async e=>{e.preventDefault();if(!db)return;const {error}=await db.auth.signInWithPassword({email:$('email').value,password:$('pw').value});error?$('err').textContent=error.message:begin()};
async function begin(){const {data,error}=await db.from('members').select('role').maybeSingle();
 if(!data){$('login').hidden=false;$('err').textContent=error?error.message:'This account is not invited to this world.';return}
 me=data.role;other=me=='mommy'?'sonny':'mommy';$('welcome').hidden=$('top').hidden=$('bar').hidden=$('joy').hidden=false;$('welcome').hidden=true;
 world();ui();await load();connect();}

/* media */
async function load(){const {data,error}=await db.from('memories').select('*').order('sort').order('date');if(error)return toast('Could not load memories: '+error.message);
 const paths=data.filter(m=>m.path).map(m=>m.path);if(paths.length){const r=await db.storage.from('memories').createSignedUrls(paths,21600);(r.data||[]).forEach(s=>data.find(m=>m.path==s.path).url=s.signedUrl)}
 mems=data;frames()}
function media(m,full){if(m.type=='note')return el('p',m.caption);
 if(m.type=='video')return el('video',null,{src:m.url+'#t=0.1',controls:!!full,playsInline:true,preload:'metadata',autoplay:!!full,onerror:()=>toast('This video could not play: '+(m.title||m.path))});
 return el('img',null,{src:m.url,loading:'lazy',alt:m.title||'Our memory'})}
const info=m=>[m.date,m.place].filter(Boolean).join(', ');
function view(list,i){const v=$('view'),m=list[i];v.hidden=false;v.replaceChildren(el('h2',m.title||''),media(m,true),el('p',m.type=='note'?'':m.caption||''),el('small',info(m)));
 const row=el('div');[['Previous',()=>view(list,(i+list.length-1)%list.length)],['Close',()=>{v.hidden=true;v.replaceChildren()}],['Next',()=>view(list,(i+1)%list.length)]].forEach(([t,f])=>row.append(el('button',t,{onclick:f}),' '));v.append(row)}
function panel(title){const p=$('panel');p.hidden=false;p.replaceChildren(el('button','Close',{onclick:()=>p.hidden=true}),el('h2',title));return p}
function gallery(k){const p=panel(LOC[k][0]),list=mems.filter(m=>m.loc==k),g=el('div',null,{className:'grid'});
 if(k==6)p.append(el('p','My Sonnyyy, every little thing in this world is here because of you. I love you. Love, Mommy ♡'));
 if(!list.length)p.append(el('p',me=='mommy'?'Nothing here yet. Open "My memories" to add some.':'Mommy is still decorating this corner ♡'));
 list.forEach((m,i)=>{const c=el('div',null,{className:'card',onclick:()=>view(list,i)});c.append(media(m),el('b',m.title||''),el('p',info(m)));g.append(c)});p.append(g)}

/* admin */
function dateOf(n){const a=n.match(/(20\d\d)(\d\d)(\d\d)/);return a&&+a[2]<13&&+a[3]<32?`${a[1]}-${a[2]}-${a[3]}`:null}
function select(v){const s=el('select');LOC.forEach((l,i)=>s.add(new Option(l[0],i)));s.value=v;return s}
function admin(){const p=panel('My memories'),f=el('form'),file=el('input',null,{type:'file',multiple:true,accept:'image/*,video/*'}),pre=el('div',null,{className:'grid'}),
 title=el('input',null,{placeholder:'Title'}),cap=el('textarea',null,{placeholder:'Caption, or a love letter if you pick no files'}),date=el('input',null,{type:'date'}),place=el('input',null,{placeholder:'Place'}),loc=select(1),btn=el('button','Add memory',{className:'main'});
 file.onchange=()=>pre.replaceChildren(...[...file.files].map(x=>media({type:x.type.startsWith('video')?'video':'photo',url:URL.createObjectURL(x)})));
 f.append(file,pre,title,cap,date,place,loc,btn);p.append(f);
 f.onsubmit=async e=>{e.preventDefault();btn.disabled=true;const files=[...file.files],failed=[];
  const base=x=>({title:title.value,caption:cap.value,place:place.value,loc:+loc.value,date:date.value||(x?dateOf(x.name):null),sort:Date.now()});
  if(!files.length){if(cap.value){const r=await db.from('memories').insert({...base(),type:'note'});if(r.error)failed.push(r.error.message)}}
  for(const [i,x] of files.entries()){btn.textContent=`Uploading ${i+1} of ${files.length}`;
   const path=crypto.randomUUID()+'.'+x.name.split('.').pop().toLowerCase();const u=await db.storage.from('memories').upload(path,x,{contentType:x.type});
   if(u.error){failed.push(x.name+': '+u.error.message);continue}
   const r=await db.from('memories').insert({...base(x),path,type:x.type.startsWith('video')?'video':'photo'});if(r.error)failed.push(x.name+': '+r.error.message)}
  await load();changed();admin();if(failed.length)alert('These did not upload:\n'+failed.join('\n'));else toast('Added to our world ♡')};
 const g=el('div',null,{className:'grid'});p.append(g);
 mems.forEach((m,i)=>{const c=el('div',null,{className:'card'}),t=el('input',null,{value:m.title||'',placeholder:'Title'}),cp=el('textarea',null,{value:m.caption||'',placeholder:'Caption'}),d=el('input',null,{type:'date',value:m.date||''}),pl=el('input',null,{value:m.place||'',placeholder:'Place'}),s=select(m.loc);
  [t,cp,d,pl,s].forEach(x=>x.style.width='100%');
  const done=async r=>{if(r.error)return alert(r.error.message);await load();changed();admin()};
  const up=(patch,id=m.id)=>db.from('memories').update(patch).eq('id',id);
  c.append(media(m),t,cp,d,pl,s,el('button','Save',{onclick:async()=>done(await up({title:t.value,caption:cp.value,date:d.value||null,place:pl.value,loc:+s.value}))}),
  el('button','Move earlier',{disabled:!i,onclick:async()=>{const o=mems[i-1],a=mems.map(x=>x.id);a[i]=o.id;a[i-1]=m.id;for(const [n,id] of a.entries())await up({sort:n},id);done({})}}),
  el('button','Delete',{onclick:async()=>{if(c.dataset.sure){if(m.path)await db.storage.from('memories').remove([m.path]);done(await db.from('memories').delete().eq('id',m.id))}else{c.dataset.sure=1;toast('Tap Delete again to remove it forever')}}}));g.append(c)})}

/* sound: generated in the browser, no downloaded music */
const sound={on:true,start(){if(this.c)return;const c=this.c=new (window.AudioContext||window.webkitAudioContext)();this.g=c.createGain();this.g.connect(c.destination);
  const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const s=c.createBufferSource(),f=c.createBiquadFilter(),w=c.createGain();s.buffer=n;s.loop=true;f.frequency.value=350;w.gain.value=.025;s.connect(f).connect(w).connect(this.g);s.start();
  let k=0;const ch=[[262,330,392],[220,262,330],[175,220,262],[196,247,294]];
  setInterval(()=>{const a=ch[(k>>3)%4];this.note(a[k%3]*(k%8>3?2:1),1.8,.06);if(k%23==11)[2100,2600,2300].forEach((q,i)=>this.note(q,.12,.025,i*.13));k++},500)},
 note(f,len,vol,at=0){if(!this.c)return;const c=this.c,o=c.createOscillator(),g=c.createGain(),t=c.currentTime+at;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.05);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(this.g);o.start(t);o.stop(t+len)},
 toggle(){this.on=!this.on;this.g.gain.value=this.on?1:0}};
addEventListener('click',e=>{if(e.target.tagName=='BUTTON')sound.note(880,.2,.05)});

/* world */
let R,scene,cam,P={},clickable=[],frameG,solids=[],parts=[],keys={},joy={x:0,y:0},yaw=0,vy=0,lid,petals,met=false,lastZone=-1,holding=false,handLeader=null,handBtn=null,retryTimer=null,connecting=false,lastRemoteMoveAt=0,handEpoch=0,presenceTimer=null,offlineTimer=null;
const mat={},M=(c,o)=>o?new T.MeshLambertMaterial({color:c,...o}):(mat[c]=mat[c]||new T.MeshLambertMaterial({color:c}));
function add(geo,c,x,y,z,parent=scene,o){const m=new T.Mesh(geo,M(c,o));m.position.set(x,y,z);parent.add(m);return m}
const box=(w,h,d,c,x,y,z,p,o)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,p,o), ball=(r,c,x,y,z,p,o)=>add(new T.SphereGeometry(r,10,8),c,x,y,z,p,o), cyl=(a,b,h,c,x,y,z,p)=>add(new T.CylinderGeometry(a,b,h,10),c,x,y,z,p);
function label(text,x,y,z){const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.fillStyle='#fff6ee';g.fillRect(0,0,512,96);g.fillStyle='#4b3556';g.font='44px Fraunces,serif';g.textAlign='center';g.fillText(text,256,62);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}));s.scale.set(4,.75,1);s.position.set(x,y,z);scene.add(s);return s}
function avatar(k){const g=new T.Group(),m=k=='mommy',skin=0xd9a07c,hair=0x231a22,top=m?0xb99ad8:0xf4ead2,leg=m?0x5c4a72:0x3c3a48;
 const limb=(x,y,c,w)=>{const p=new T.Group();p.position.set(x,y,0);box(w,.7,w,c,0,-.35,0,p);g.add(p);return p};
 g.legs=[limb(-.2,.75,leg,.3),limb(.2,.75,leg,.3)];g.arms=[limb(-.55,1.5,top,.24),limb(.55,1.5,top,.24)];g.arms.forEach(a=>ball(.14,skin,0,-.75,0,a));
 box(.8,.8,.45,top,0,1.15,0,g);if(m)cyl(.4,.6,.4,0xf0a9bd,0,.8,0,g);box(.75,.7,.65,skin,0,1.92,0,g);
 [-.17,.17].forEach(x=>box(.09,.13,.02,hair,x,1.95,.33,g));box(.22,.05,.02,0xb45a6a,0,1.73,.33,g);
 box(.85,.25,.75,hair,0,2.35,0,g);box(.85,m?1.1:.45,.2,hair,0,m?1.75:2.1,-.38,g);if(m){ball(.12,0xf0a9bd,.35,2.45,.3,g);[-.44,.44].forEach(x=>box(.12,.9,.6,hair,x,1.85,-.05,g))}else box(.6,.22,.4,hair,.05,2.52,.15,g);
 label(NAME[k],0,3,0).removeFromParent;const n=scene.children[scene.children.length-1];n.scale.set(2,.38,1);g.add(n);g.act='';g.until=0;scene.add(g);return g}
function world(){R=new T.WebGLRenderer({antialias:!low});R.setPixelRatio(low?1:Math.min(devicePixelRatio,2));R.setSize(innerWidth,innerHeight);document.body.prepend(R.domElement);
 scene=new T.Scene();scene.background=new T.Color(0xf3bfc4);scene.fog=new T.Fog(0xf3bfc4,45,110);cam=new T.PerspectiveCamera(55,innerWidth/innerHeight,.1,300);
 scene.add(new T.HemisphereLight(0xd9c6f0,0x8fbf8a,.8));const sun=new T.DirectionalLight(0xffc890,.7);sun.position.set(-20,25,10);scene.add(sun);
 ball(5,0xffb38a,-50,14,-80,scene,{emissive:0xff9a70,fog:false});
 cyl(36,32,3,0x9ccf95,0,-1.5,0).geometry=new T.CylinderGeometry(36,30,3,48);
 for(let i=0;i<12;i++){const a=i/12*6.28;ball(6,0x8fc58c,Math.cos(a)*37,-3,Math.sin(a)*37).scale.y=.7}
 LOC.forEach(([n,x,z],k)=>{const len=Math.hypot(x,z),p=box(1.8,.05,len,0xf6e0c4,x/2,.03+k*.002,z/2);p.rotation.y=Math.atan2(x,z);
  const s=label(n,x,4.2,z);s.userData.open=()=>gallery(k);clickable.push(s)});
 add(new T.CircleGeometry(7,40),0x9fc4e8,10,.06,25,scene,{emissive:0x553355}).rotation.x=-1.57;
 for(let i=-4;i<=4;i++){box(1,.2,3,0xb98a72,10+i,.9-i*i*.05,25);if(i%2==0)[-1.4,1.4].forEach(d=>box(.15,1,.15,0xfff0e0,10+i,1.3-i*i*.05,25+d))}
 for(let i=0;i<(low?90:260);i++){const a=Math.random()*6.28,r=5+Math.random()*29,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.hypot(x-10,z-25)<8)continue;ball(.14,[0xffb7c9,0xfff0d8,0xc9a7e0,0xffc59e][i%4],x,.18,z)}
 const tree=(x,z,s,c)=>{cyl(.3*s,.5*s,3*s,0x8a6058,x,1.5*s,z);[[0,3.6,0],[1,3,0],[-1,3.1,.4],[0,3,-1]].forEach(([a,b,d])=>ball(1.3*s,c,x+a*s,b*s,z+d*s));solids.push([x,z,.6*s])};
 for(let i=0;i<22;i++){const a=i/22*6.28+.12;tree(Math.cos(a)*33,Math.sin(a)*33,.8,i%2?0xffc2d1:0x8fc79a)}
 for(let i=0;i<12;i++){const a=i/12*6.28+.26;cyl(.07,.07,2,0x7a6070,Math.cos(a)*12,1,Math.sin(a)*12);ball(.25,0xffe2a8,Math.cos(a)*12,2.1,Math.sin(a)*12,scene,{emissive:0xffc870})}
 // beginning: arch and memory book
 [-2.5,2.5].forEach(x=>cyl(.25,.25,4,0xfff0e6,x,2,27));for(let i=0;i<=12;i++){const a=i/12*3.14;ball(.4,i%2?0xffb7c9:0xc9a7e0,Math.cos(a)*2.5,4+Math.sin(a)*1.4,27)}
 cyl(.5,.7,1,0xfff0e6,3,.5,22);const book=box(1.4,.25,1,0xc96f8c,3,1.15,22);box(1.3,.1,.9,0xfff8ee,0,.15,0,book);book.userData.open=()=>gallery(0);clickable.push(book);
 // cafe and beach
 add(new T.CircleGeometry(6,24),0xf7dcae,-27,.08,-14).rotation.x=-1.57;[[-27,-11],[-23,-15]].forEach(([x,z])=>{cyl(.9,.9,.15,0xfff3e8,x,1,z);cyl(.1,.1,3,0xffffff,x,1.5,z);add(new T.ConeGeometry(1.7,.8,12),0xf0a9bd,x,3.2,z);solids.push([x,z,1])});
 // celebration
 cyl(1.6,1.6,.9,0xffd9e1,3,.5,-30);cyl(1,1,.8,0xfff3e8,3,1.35,-30);cyl(.5,.5,.6,0xc9a7e0,3,2,-30);ball(.18,0xffd070,3,2.5,-30,scene,{emissive:0xffa040});solids.push([3,-30,1.7]);
 for(let i=0;i<10;i++){const x=-7+i*1.5,y=3.5+(i%3);ball(.55,[0xffb7c9,0xc9a7e0,0xffc59e][i%3],x,y,-32).scale.y=1.25;box(.03,y-.5,.03,0xffffff,x,(y-.5)/2,-32)}
 // home: open front, walk in and sit
 const wall=(w,d,x,z)=>{box(w,4,d,0xffe6d5,x,2,z);for(let t=-.5;t<=.5;t+=1/Math.ceil(Math.max(w,d)))solids.push([x+(w>d?t*w:0),z+(d>w?t*d:0),.35])};
 wall(10,.4,24,-22);wall(.4,8,29,-18);wall(.4,8,19,-18);box(11,.4,5,0xc98aa0,24,4.3,-20);box(9.6,.06,7.6,0xe8c3a8,24,.09,-18);
 box(3.4,.6,1.2,0xc9a7e0,22,.4,-20.8);box(3.4,1,.3,0xb592d4,22,1,-21.5);box(2.4,.6,3,0xfff3e8,27,.4,-20);box(2.4,.3,1,0xf0a9bd,27,.8,-21);[21,26].forEach(x=>box(1.8,1.4,.1,0xffd3a8,x,2.6,-21.75));
 const tv=box(2.4,1.4,.3,0x4b3556,22,1.2,-15.5);tv.userData.open=()=>gallery(4);clickable.push(tv);for(let i=0;i<20;i++)ball(.08,0xffe2a8,19.3+i*.5,3.8-Math.abs(Math.sin(i))*.3,-14.2,scene,{emissive:0xffc870});
 // love tree
 tree(20,11,2.3,0xffb3cb);
 // treasure
 cyl(3.5,3.8,.4,0xcbb6e8,-9,.2,-7);box(2,1,1.3,0x9a6a55,-9,.9,-7);lid=new T.Group();lid.position.set(-9,1.4,-7.65);scene.add(lid);box(2.1,.4,1.4,0xe0b468,0,.2,.65,lid);
 const chest=box(2.2,1.6,1.5,0xffffff,-9,1.1,-7,scene,{transparent:true,opacity:0,depthWrite:false});chest.userData.open=()=>{lid.rotation.x=-1.9;burst(-9,2,-7,30);setTimeout(()=>gallery(6),900)};clickable.push(chest);solids.push([-9,-7,1.3]);
 petals=[];for(let i=0;i<(low?30:140);i++){const p=box(.14,.03,.1,i%3?0xffc2d1:0xfff0f3,0,0,0);p.position.set((Math.random()-.5)*60,Math.random()*12,(Math.random()-.5)*60);petals.push(p)}
 frameG=new T.Group();scene.add(frameG);
 for(const k of ['mommy','sonny']){P[k]=avatar(k);P[k].position.set(k=='mommy'?-1.2:1.2,0,k==me?20:17)}
 P[other].target={x:P[other].position.x,y:0,z:17,r:0};controls();requestAnimationFrame(loop)}
const texCache={},loader=new T.TextureLoader();loader.setCrossOrigin('anonymous');
function frames(){frameG.clear();clickable=clickable.filter(c=>!c.userData.frame);
 LOC.forEach(([,x,z],k)=>{const list=mems.filter(m=>m.loc==k);list.slice(0,low?6:12).forEach((m,i)=>{
  let o;const a=i/Math.min(list.length,12)*6.28;
  if(k==5)o=ball(.4,0xff8fb0,x+Math.cos(a)*3.2,5+i%3*1.5,z+Math.sin(a)*3.2,frameG,{emissive:0x883355});
  else{o=new T.Mesh(new T.PlaneGeometry(1.6,1.6),new T.MeshBasicMaterial({color:m.type=='video'?0x8c6aa8:0xfff3e8,side:T.DoubleSide}));o.position.set(x+Math.cos(a)*4.5,2+i%2*.7,z+Math.sin(a)*4.5);o.lookAt(x,o.position.y,z);frameG.add(o);
   if(m.type=='photo'&&m.url){const use=t=>{const r=t.image.width/t.image.height;o.scale.set(r>1?1:r,r>1?1/r:1,1);o.material.map=t;o.material.color.set(0xffffff);o.material.needsUpdate=true};
    texCache[m.path]?use(texCache[m.path]):loader.load(m.url,t=>{const c=document.createElement('canvas'),s=512/Math.max(t.image.width,t.image.height);c.width=t.image.width*s;c.height=t.image.height*s;c.getContext('2d').drawImage(t.image,0,0,c.width,c.height);use(texCache[m.path]=new T.CanvasTexture(c))})}}
  o.userData={frame:1,open:()=>view(list,i)};clickable.push(o)})})}
function burst(x,y,z,n,c=0xfff2b0,heart){for(let i=0;i<(low?n/2:n);i++){const p=heart?new T.Group():ball(.09,c,x,y,z,scene,{emissive:c});if(heart){ball(.13,0xff86a8,-.09,0,0,p);ball(.13,0xff86a8,.09,0,0,p);box(.2,.2,.15,0xff86a8,0,-.09,0,p).rotation.z=.785;p.position.set(x,y,z);scene.add(p)}
  p.v=new T.Vector3((Math.random()-.5)*(heart?1:5),heart?1+Math.random():Math.random()*4,(Math.random()-.5)*(heart?1:5));p.life=2;parts.push(p)}}
function controls(){addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();R.setSize(innerWidth,innerHeight)});
 const typing=e=>/INPUT|TEXTAREA|SELECT/.test(e.target.tagName);addEventListener('keydown',e=>{if(!typing(e)){keys[e.code]=true;if(e.code=='Space')jump()}});addEventListener('keyup',e=>keys[e.code]=false);
 const j=$('joy'),set=e=>{const r=j.getBoundingClientRect();let x=(e.clientX-r.x-52)/40,y=(e.clientY-r.y-52)/40;const l=Math.max(1,Math.hypot(x,y));joy={x:x/l,y:y/l};$('knob').style.transform=`translate(${joy.x*30}px,${joy.y*30}px)`};
 j.onpointerdown=e=>{j.setPointerCapture(e.pointerId);set(e)};j.onpointermove=e=>j.hasPointerCapture(e.pointerId)&&set(e);j.onpointerup=j.onpointercancel=()=>{joy={x:0,y:0};$('knob').style.transform=''};
 let sx,lx;const el_=R.domElement;el_.onpointerdown=e=>{sx=lx=e.clientX;el_.setPointerCapture(e.pointerId)};el_.onpointermove=e=>{if(el_.hasPointerCapture(e.pointerId)){yaw-=(e.clientX-lx)*.006;lx=e.clientX}};
 el_.onpointerup=e=>{if(Math.abs(e.clientX-sx)>8)return;const rc=new T.Raycaster();rc.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);const h=rc.intersectObjects(clickable)[0];
  if(h)h.object.userData.open();else{const p=rc.ray.at(14,new T.Vector3());burst(p.x,p.y,p.z,14);sound.note(1568,.6,.06)}}}
function jump(){if(P[me].position.y<=.01)vy=6}
function act(k,a){const g=P[k];g.act=a;g.until=a=='sit'||a=='hands'?1e12:Date.now()+(a=='dance'?8000:3000);if(a=='heart'){burst(g.position.x,3,g.position.z,8,0,true);sound.note(1319,.8,.08)}}
const near=()=>online&&P[me].position.distanceTo(P[other].position)<3;
function handState(on,notify=true,leader=me,epoch=Date.now()){holding=!!on;handLeader=holding?leader:null;handEpoch=epoch;lastRemoteMoveAt=0;act(me,holding?'hands':'');act(other,holding?'hands':'');if(handBtn)handBtn.textContent=holding?'🤝 Release hands':'🤝 Hold hands';if(notify)send('emote',{a:'hands',holding,leader:handLeader,epoch:handEpoch})}
function releaseHands(){if(holding)handState(false,true)}
function doAct(a){if((a=='hug'||a=='hands')&&!near())return toast(`Walk close to ${NAME[other]} first`);
 if(a=='hands'){handState(!holding,true);toast(holding?'Holding hands ♡':'Hands released ♡');return}
 if(a=='hug'){const o=P[other].position,p=P[me].position;P[me].rotation.y=Math.atan2(o.x-p.x,o.z-p.z)}
 releaseHands();act(me,a);send('emote',{a})}
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-(loop.t||t))/1000);loop.t=t;const g=P[me],p=g.position;
 let ix=joy.x+((keys.KeyD||keys.ArrowRight)?1:0)-((keys.KeyA||keys.ArrowLeft)?1:0),iz=joy.y+((keys.KeyS||keys.ArrowDown)?1:0)-((keys.KeyW||keys.ArrowUp)?1:0),len=Math.hypot(ix,iz),moving=len>.1;
 if(!$('panel').hidden||!$('view').hidden)moving=false;
 if(moving&&!(holding&&handLeader!==me)){const sp=(keys.ShiftLeft||Math.hypot(joy.x,joy.y)>.95)?9:5,k=sp*dt/Math.max(1,len),dx=(ix*Math.cos(yaw)+iz*Math.sin(yaw))*k,dz=(iz*Math.cos(yaw)-ix*Math.sin(yaw))*k;
  const ok=(x,z)=>Math.hypot(x,z)<34.5&&(Math.hypot(x-10,z-25)>7||(Math.abs(z-25)<1.4&&Math.abs(x-10)<8))&&!solids.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.35);
  if(ok(p.x+dx,p.z))p.x+=dx;if(ok(p.x,p.z+dz))p.z+=dz;g.rotation.y=Math.atan2(dx,dz);g.act=holding?'hands':'';g.run=sp>5}
 const o=P[other],tg=o.target;
 // Smooth remote snapshots with frame-rate-independent exponential interpolation.
 const remoteAlpha=1-Math.exp(-dt*9);
 o.position.lerp(new T.Vector3(tg.x,tg.y,tg.z),remoteAlpha);o.rotation.y+=(tg.r-o.rotation.y)*remoteAlpha;
 if(holding&&handLeader===me){const r=g.rotation.y;o.position.set(p.x+Math.cos(r)*1.1,p.y,p.z-Math.sin(r)*1.1);o.rotation.y=r;o.moving=moving}else if(holding&&handLeader===other){const r=o.rotation.y,fx=o.position.x+Math.cos(r)*1.1,fz=o.position.z-Math.sin(r)*1.1;
  // The remote leader is already interpolated above. Apply the hand offset directly
  // so the follower does not get a second layer of smoothing and fall behind.
  g.position.set(fx,o.position.y,fz);g.rotation.y=r;g.moving=!!o.moving;
  // The follower must not run a second gravity/jump simulation while attached.
  p.y=o.position.y;vy=0}
 
 vy-=16*dt;p.y+=vy*dt;const floor=Math.abs(p.z-25)<1.5&&Math.abs(p.x-10)<5?Math.max(0,1-(p.x-10)**2*.05):0;if(p.y<floor){p.y=floor;vy=0}
 // Keep both avatars on the same gait cycle while hand-holding. The follower must
 // inherit the leader's actual movement state, not its own joystick input.
 if(holding){if(handLeader===me){g.moving=moving;o.moving=moving;o.run=!!g.run}else{g.moving=!!o.moving;g.run=!!o.run}}
 else g.moving=moving;
 const gaitMoving=holding?(handLeader===me?moving:!!o.moving):moving;
 loop.gaitPhase=(loop.gaitPhase||0)+(gaitMoving?dt*(g.run?10:6):0);
 const gait=Math.sin(loop.gaitPhase)*.62;
 for(const k in P){const a=P[k],s=a.moving?gait:0;if(Date.now()>a.until)a.act='';
  a.legs.forEach((l,i)=>{l.rotation.x=a.act=='sit'?-1.5:(i?-s:s)});a.arms.forEach((l,i)=>{l.rotation.set(i?s:-s,0,0);
   if(a.act=='wave'&&i)l.rotation.z=2.5+Math.sin(t*.01)*.4;if(a.act=='hug')l.rotation.x=-1.4;if(a.act=='dance')l.rotation.z=(i?1:-1)*(2+Math.sin(t*.008+i*3));if(a.act=='hands')l.rotation.z=(i?1:-1)*.5});
  a.children[a.children.length-1].position.y=3+(a.act=='dance'?Math.abs(Math.sin(t*.008))*.3:0);if(a.act=='dance'&&k==me)a.rotation.y+=dt*2}
 const both=online&&p.distanceTo(o.position)<3;if(both&&!met){toast('Mommy and Sonnyyy found each other ♡');burst(p.x,3,p.z,6,0,true)}met=both;
 const z=LOC.findIndex(([,x,zz])=>Math.hypot(p.x-x,p.z-zz)<6);if(z!=lastZone&&z>=0){toast(z==4?'Welcome home. The lights are warm for you ♡':LOC[z][0]+': tap the sign or a frame');if(z==4)burst(p.x,2,p.z,20)}lastZone=z;
 petals.forEach((q,i)=>{q.position.y-=dt*(.8+i%3*.3);q.position.x+=Math.sin(t*.001+i)*dt;q.rotation.x+=dt;if(q.position.y<0){const tree=z==5||i%2;q.position.set((tree?20:p.x)+(Math.random()-.5)*(tree?9:30),9,(tree?11:p.z)+(Math.random()-.5)*(tree?9:30))}});
 if(z==3&&Math.random()<dt*1.5)burst((Math.random()-.5)*14,8,-34,24,[0xffb7c9,0xd8b8ff,0xffd9a0][t%3|0]);
 for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.position.addScaledVector(q.v,dt);if((q.life-=dt)<0){scene.remove(q);parts.splice(i,1)}}
 const want=new T.Vector3(p.x+Math.sin(yaw)*9,p.y+5.5,p.z+Math.cos(yaw)*9);cam.position.lerp(want,Math.min(1,dt*6));cam.lookAt(p.x,p.y+1.5,p.z);
 if(t-(loop.sent||0)>50&&!(holding&&handLeader!==me)){const s={x:+p.x.toFixed(2),y:+p.y.toFixed(2),z:+p.z.toFixed(2),r:+g.rotation.y.toFixed(2),run:!!g.run,moving:!!g.moving,ts:Date.now(),handEpoch};const j=JSON.stringify(s);if(j!=loop.last||t-loop.sent>2000){send('move',s);loop.last=j;loop.sent=t}}
 R.render(scene,cam)}

/* realtime */
function send(event,payload){
 if(!chan||chan.state!=='joined')return;
 chan.send({type:'broadcast',event,payload}).then(result=>{
  if(result!=='ok')console.warn('OUR LITTLE WORLD broadcast not acknowledged:',event,result);
 }).catch(error=>console.error('OUR LITTLE WORLD broadcast failed:',event,error));
}
const changed=()=>send('changed',{});
function updatePresence(){
 // Supabase can emit a short join/leave sequence while presence is syncing.
 // Wait for the state to settle before changing the visible online status.
 clearTimeout(presenceTimer);
 presenceTimer=setTimeout(()=>{
  const state=chan?.presenceState?.()||{},list=state[other];
  const now=Array.isArray(list)?list.length>0:!!list;
  clearTimeout(offlineTimer);offlineTimer=null;
  if(now!==online){
   online=now;
   if(!online&&holding)handState(false,false);
   toast(NAME[other]+(now?' is here ♡':' went offline'));
   status();
  }
 },800);
}
async function connect(){
 if(connecting)return;connecting=true;
 try{
  const {data:{session},error}=await db.auth.getSession();
  if(error||!session){toast('Please sign in again to enter the live world.');return}
  await db.realtime.setAuth(session.access_token);
  chan=db.channel('world',{config:{private:true,presence:{key:me}}});
  chan.on('presence',{event:'sync'},updatePresence)
   .on('presence',{event:'join'},updatePresence)
   .on('presence',{event:'leave'},updatePresence)
   .on('broadcast',{event:'move'},({payload:s})=>{if(!s||typeof s.x!=='number'||typeof s.z!=='number')return;const stamp=Number(s.ts)||0;if(stamp<=lastRemoteMoveAt||stamp<handEpoch)return;lastRemoteMoveAt=stamp;const o=P[other];o.target=s;o.run=!!s.run;o.moving=!!s.moving;if(holding&&handLeader===other){const r=typeof s.r==='number'?s.r:0;P[me].target={x:s.x+Math.cos(r)*1.1,y:s.y||0,z:s.z-Math.sin(r)*1.1,r};P[me].rotation.y=r}if(o.act&&o.act!=='hands'&&Math.hypot(s.x-o.position.x,s.z-o.position.z)>.5)o.act=''})
   .on('broadcast',{event:'emote'},({payload})=>{if(!payload)return;const {a}=payload;if(a=='hands'){handState(!!payload.holding,false,payload.leader||other,Number(payload.epoch)||Date.now());toast(payload.holding?NAME[other]+' is holding your hand ♡':'Hands released ♡');return}act(other,a);if(a=='hug'&&near()){act(me,'hug');burst(P[me].position.x,3,P[me].position.z,8,0,true)}toast(NAME[other]+': '+(a=='heart'?'sent you a heart':a))})
   .on('broadcast',{event:'changed'},load)
   .subscribe(async(s,err)=>{
    if(s=='SUBSCRIBED'){
     clearTimeout(offlineTimer);offlineTimer=null;
     try{const tracked=await chan.track({at:Date.now(),role:me});if(tracked!=='ok')throw new Error(String(tracked));updatePresence();console.info('OUR LITTLE WORLD live world connected as',me)}
     catch(e){console.error('OUR LITTLE WORLD presence tracking failed:',e);toast('Online status could not connect. Please refresh if it stays offline.')}
    }else if(s=='CHANNEL_ERROR'||s=='TIMED_OUT'||s=='CLOSED'){
     console.error('OUR LITTLE WORLD Realtime connection:',s,err);
     toast('Live connection interrupted. Reconnecting…');
     // Keep the last known status during brief network hiccups. Only mark offline
     // after a grace period, so reconnecting does not flash online/offline.
     if(!offlineTimer)offlineTimer=setTimeout(()=>{
      offlineTimer=null;
      if(chan&&chan.state!=='joined'&&online){online=false;if(holding)handState(false,false);status()}
     },6000);
     if(!retryTimer)retryTimer=setTimeout(async()=>{retryTimer=null;const old=chan;chan=null;if(old)await db.removeChannel(old);connecting=false;connect()},2500);
    }
   });
 }catch(e){console.error('OUR LITTLE WORLD connection failed:',e);toast('Live connection failed. Please refresh.')}
 finally{connecting=false}
}
let statusEl;function status(){statusEl.textContent=`${NAME[me]} (you) ♡ ${NAME[other]} ${online?'online':'offline'}`}
function ui(){statusEl=el('button');status();const top=$('top');top.replaceChildren(statusEl);
 LOC.forEach(([n,x,z],k)=>top.append(el('button',n,{onclick:()=>{releaseHands();const d=Math.hypot(x,z);P[me].position.set(x*(1-5/d),0,z*(1-5/d));yaw=Math.atan2(-x,-z)}})));
 top.append(el('button','Music on / off',{onclick:()=>sound.toggle()}),el('button',low?'Graphics: light':'Graphics: pretty',{onclick:()=>{localStorage.setItem('low',low?0:1);location.reload()}}),el('button','Exit',{onclick:async()=>{await db.auth.signOut();location.reload()}}));
 const bar=$('bar');[['Jump',jump],['👋 Wave',()=>doAct('wave')],['💗 Heart',()=>doAct('heart')],['🤗 Hug',()=>doAct('hug')]].forEach(([n,f])=>bar.append(el('button',n,{onclick:f})));handBtn=el('button','🤝 Hold hands',{onclick:()=>doAct('hands')});bar.append(handBtn);[['💃 Dance',()=>doAct('dance')],['🪑 Sit',()=>doAct('sit')]].forEach(([n,f])=>bar.append(el('button',n,{onclick:f})));
 if(me=='mommy')bar.prepend(el('button','My memories',{className:'main',onclick:admin}))}
