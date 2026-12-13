import {T,group,shape,ball,box,branch,flower,plant,seed,batch} from './clay.js';

const leaves=['#526d45','#769155','#668448','#899e60','#97ad70'];
const petals=['#e7b343','#d88369','#eee4bd','#a293b1','#dda995'];
function tree(p,x,z,s,r,fruit=false){
  const g=group(p,x,0,z);g.scale.setScalar(s);
  branch(g,'#8b694c',[0,0,0],[.06,1.98,0],.18);
  for(let i=0;i<5;i++){
    const a=i*2.4,dx=Math.cos(a)*.57,dz=Math.sin(a)*.57;
    branch(g,'#8d6d4c',[.03,1.01,0],[dx,2.14,dz],.092);
    ball(g,leaves[i],dx,2.17+r()*.23,dz,.74,.87,.71);
  }
  ball(g,'#7e9859',0,2.87,0,.79,.75,.74);
  for(let i=0;i<78;i++){
    const a=r()*6.28,h=r()*2-1,rad=Math.sqrt(1-h*h);
    const leaf=ball(g,leaves[i%5],rad*Math.cos(a)*1.13,2.45+h*.94,rad*Math.sin(a)*1.1,.12+r()*.08,.081,.064,0,-a,-.48+r());
    if(fruit&&i%5===0)ball(g,'#ce7851',leaf.position.x,leaf.position.y-.12,leaf.position.z,.14,.15,.14);
  }
}
function fir(p,x,z,s,c){
  const g=group(p,x,0,z);g.scale.setScalar(s);
  shape(g,'rod','#866b49',0,.33,0,.12,.66,.12);
  for(let i=0;i<3;i++){
    const w=.67-i*.13;
    shape(g,'cone',c,0,1.0+i*.48,0,w,1.33-i*.12,w,0,i,0);
  }
}
function windowBox(p,x,y,z){
  ball(p,'#775f46',x,y,z,.29,.32,.08);
  ball(p,'#a9c5b4',x,y,z+.056,.23,.26,.055);
  box(p,'#f4deaf',x,y,z+.12,.036,.51,.026);
  box(p,'#f4deaf',x,y,z+.12,.45,.034,.026);
  box(p,'#996343',x,y-.30,z+.12,.66,.13,.24);
  for(let j=-1;j<=1;j++)flower(p,x+j*.16,y-.23,z+.13,.34,petals[j+1],j*.44);
}
function cottage(p,x,z,s){
  const g=group(p,x,.02,z);g.scale.setScalar(s);g.rotation.y=.19;
  const profile=[[0,.01],[1.01,.01],[1.08,.2],[1,1.03],[.89,1.68],[.84,1.85],[0,1.86]];
  function turn(points,c){
    const geom=new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),48);
    const mesh=new T.Mesh(geom,new T.MeshStandardMaterial({color:c,roughness:1}));
    mesh.receiveShadow=mesh.castShadow=true;g.add(mesh);
  }
  turn(profile,'#efdbb7');
  turn([[0,1.69],[1.32,1.66],[1.5,1.76],[1.58,1.88],[1.43,2.08],[1.1,2.39],[.72,2.76],[.35,3.0],[.06,3.06],[0,3.05]],'#be6346');
  // Overlapping thumb-pressed shingles follow the sloping mushroom cap.
  for(let row=0;row<4;row++){
    const count=26-row*5,radius=1.41-row*.28;
    for(let j=0;j<count;j++){
      const a=(j+row*.5)*Math.PI*2/count, tile=group(g,Math.cos(a)*radius,1.94+row*.25,Math.sin(a)*radius);
      tile.rotation.y=Math.PI/2-a;
      ball(tile,['#b86348','#c77858','#c17150','#ae624b'][(j+row)%4],0,0,0,Math.PI*radius/count*1.13,.076,.246,.64);
    }
  }
  for(let i=0;i<31;i++){
    const a=i*2.4,h=(i%5)/5;
    const radius=1.45-h*1.20;
    const dot=ball(g,i%3?'#e5bb91':'#f4d2a8',Math.cos(a)*radius,1.97+h*1.15,Math.sin(a)*radius,.082+(i%3)*.034,.036,.11);
    dot.rotation.z=-Math.cos(a)*.7;dot.rotation.x=Math.sin(a)*.7;
  }
  shape(g,'rod','#b48769',-.57,2.72,-.12,.165,.80,.165,0,0,-.11);
  shape(g,'rod','#b47654',-.61,3.12,-.12,.21,.12,.21);
  const door=group(g,0,0,1.015);
  ball(door,'#9a7653',0,.69,0,.41,.68,.102);
  box(door,'#9a7653',0,.36,0,.82,.7,.13);
  ball(door,'#728c72',0,.68,.08,.336,.57,.082);
  box(door,'#728c72',0,.32,.09,.666,.63,.095);
  for(let i=-2;i<=2;i++)box(door,'#687e62',i*.116,.45,.146,.012,.77,.018);
  ball(door,'#d8b66b',.205,.58,.178,.057,.057,.045);
  for(let j=0;j<11;j++){const a=j*Math.PI/10;box(door,'#d0b994',Math.cos(a)*.45,.61+Math.sin(a)*.71,.062,.135,.17,.12,0,0,a-.4);}
  for(const side of [-1,1]){
    const face=group(g,0,0,0);face.rotation.y=side*.97;windowBox(face,0,1.06,.94);
  }
  for(let i=0;i<3;i++)ball(g,'#c5ad86',0,.13-i*.045,1.17+i*.25,.61+i*.04,.1,.26);
  const vine=group(g,-.68,0,.77);
  for(let i=0;i<13;i++)ball(vine,leaves[i%5],Math.sin(i*.55)*.12,.2+i*.115,0,.14,.07,.06,0,0,Math.sin(i)*.66);
}
function greenhouse(p,x,z,s){
  const g=group(p,x,.08,z);g.scale.setScalar(s);g.rotation.y=-.13;
  const frame='#e9dbb7',glass='#a2c3b4';
  box(g,'#9d8467',0,.10,0,2.55,.2,1.72);
  box(g,glass,0,.9,0,2.38,1.48,1.54);
  for(const side of [-1,1]){
    box(g,'#b5cfc0',0,1.93,side*.40,2.48,.083,1.04,side*.62);
    for(let i=-2;i<=2;i++){
      box(g,frame,i*.59,.90,side*.79,.054,1.56,.052);
      branch(g,frame,[i*.59,1.66,side*.82],[i*.59,2.22,0],.036);
    }
    box(g,frame,0,1.65,side*.8,2.5,.08,.08);
    box(g,frame,0,.82,side*.8,2.48,.055,.06);
    for(let j=-1;j<=1;j++)box(g,frame,side*1.20,.89,j*.75,.052,1.5,.055);
  }
  box(g,'#859f85',.13,.66,.825,.57,1.14,.045);
  box(g,'#a4bb9b',.13,.75,.862,.44,.86,.044);
  box(g,frame,0,2.22,0,2.53,.083,.083);
  ball(g,'#b79155',.32,.64,.91,.032,.032,.032);
  for(let i=0;i<2;i++)plant(g,-1.00+i*.34,.20,.96,.55+i*.14);
}
function bridge(p,x,z,s){
  const g=group(p,x,0,z);g.scale.setScalar(s);g.rotation.y=-.34;
  const h=i=>.34+.26*Math.sin(i/8*Math.PI);
  for(let i=0;i<=8;i++){
    const dx=(i-4)*.22;
    box(g,i%2?'#b3875e':'#c3996c',dx,h(i),0,.208,.113,.78,0,0,Math.cos(i/8*Math.PI)*.32);
    if(i%2===0)for(const side of [-1,1]){
      branch(g,'#8f6c4f',[dx,h(i),side*.39],[dx,h(i)+.45,side*.39],.052);
      if(i<8)branch(g,'#ae855f',[dx,h(i)+.43,side*.39],[dx+.44,h(i+2)+.43,side*.39],.046);
    }
  }
}
function pool(p,x,z,s){
  ball(p,'#9caa7e',x,.055,z,s*1.72,.16,s*.97);
  ball(p,'#78aaa0',x,.125,z,s*1.58,.14,s*.85);
  for(let i=0;i<6;i++){
    const a=i*2.4;
    ball(p,'#88aa77',x+Math.cos(a)*s,.251,z+Math.sin(a)*s*.53,.15,.026,.12);
  }
  bridge(p,x-.13,z+.02,s*.85);
}
function fence(p,x,z,count,angle=0){
  const g=group(p,x,0,z);g.rotation.y=angle;
  for(let i=0;i<count;i++){
    box(g,'#b49970',i*.43,.39,0,.11,.79,.11);
    shape(g,'cone','#b7a17e',i*.43,.81,0,.098,.13,.098,0,.79);
  }
  for(const h of [.29,.58])box(g,'#c4ac86',(count-1)*.215,h,0,(count-1)*.43,.074,.076);
}
function shed(p){
  const g=group(p,0,.02,-.65);
  box(g,'#bd9a74',0,1,0,3.4,2,1.8);
  for(let i=-6;i<=6;i++)box(g,'#aa8662',i*.25,1,.91,.025,1.97,.03);
  for(const side of [-1,1]){
    box(g,'#997457',0,2.30,side*.49,3.82,.18,1.36,side*.53);
    for(let i=0;i<14;i++)box(g,i%2?'#ac8062':'#b78968',-1.77+i*.27,2.37,side*.49,.25,.11,1.34,side*.53);
  }
  box(g,'#738673',-.68,.73,.94,.82,1.46,.10);
  windowBox(g,.63,1.17,.93);
  for(let i=0;i<4;i++)plant(g,-1.32+i*.82,0,1.4,.72);
  const bench=group(g,1.93,0,.68);
  box(bench,'#bb9068',0,.68,0,1.06,.11,.58);
  for(const x of [-.4,.4])for(const z of [-.2,.2])box(bench,'#926b4c',x,.33,z,.10,.66,.10);
  plant(bench,0,.74,0,.60);
}
export function buildScenery(root,place){
  const r=seed(281),s=group(root),land='#9aa46e';
  // Flattened, softly bevelled clay plinth with visible layers of soil and turf.
  for(const [y,width,height,depth,c] of [[-.48,6.23,.58,3.35,'#aa8460'],[-.28,6.34,.47,3.46,'#b79770'],[-.14,6.39,.38,3.52,land]]){
    ball(s,c,0,y,0,width,height,depth);
  }
  for(let i=0;i<80;i++){
    const a=r()*6.28,rx=5.9+r()*.33,rz=3.11+r()*.2;
    ball(s,i%3?'#a5a875':'#82935f',Math.cos(a)*rx,-.10,Math.sin(a)*rz,.18+r()*.21,.13+r()*.08,.20);
  }
  const path=new T.CatmullRomCurve3([new T.Vector3(-.80,.20,-.1),new T.Vector3(-.94,.20,1.08),new T.Vector3(-.38,.20,1.91),new T.Vector3(1.24,.13,2.60),new T.Vector3(1.91,.01,3.12)]);
  for(let i=0;i<23;i++){
    const v=path.getPoint(i/22);
    ball(s,i%3?'#d4be95':'#cfb58c',v.x,v.y,v.z,.47,.073,.24,0,Math.sin(i*.33)*.48);
  }
  if(place==='garden'){
    cottage(s,-1.23,-.50,1.06);greenhouse(s,2.05,-1.47,.93);
    pool(s,2.84,.96,.91);tree(s,-3.24,-1.18,1.03,r);tree(s,4.26,-.88,.8,r);
  }else if(place==='greenhouse'){
    greenhouse(s,.0,-.56,1.59);greenhouse(s,3.18,-.98,.82);tree(s,-3.76,-.7,.93,r);
    for(let i=0;i<5;i++)shape(s,'pot','#be8264',-2.3+i*.95,.25,1.64,.26,.38,.26);
  }else if(place==='orchard'){
    tree(s,-2.32,-.75,1.11,r,true);tree(s,.36,-1.86,.98,r,true);tree(s,3.2,-.48,1.13,r,true);
    box(s,'#a68363',1.24,.55,.77,1.55,.13,.56);
    for(const x of [.63,1.84])box(s,'#886c52',x,.31,.77,.16,.55,.44);
    box(s,'#a0604b',1.38,.67,.78,.52,.08,.34,0,-.2);
  }else if(place==='pond'){
    pool(s,.55,.02,1.83);tree(s,-3.04,-1.3,1.12,r);greenhouse(s,2.91,-1.57,.71);
    const stand=group(s,-2.18,.2,1.28);
    for(let i=0;i<3;i++)branch(stand,'#96754e',[0,1.1,0],[.32*Math.cos(i*2.1),0,.32*Math.sin(i*2.1)],.045);
    branch(stand,'#b09761',[-.28,1.02,-.14],[.41,1.4,.23],.115);
  }else{shed(s);tree(s,-3.2,-1.29,1.04,r);fir(s,3.49,-.99,1.28,'#73865c');}
  fir(s,-4.6,-.42,.86,'#83916b');fir(s,.2,-2.58,1.30,'#7e936c');fir(s,4.75,-.25,.78,'#91a376');
  fence(s,-4.40,.69,5,-.17);fence(s,2.5,-2.08,5,-.18);
  // Small edge stones, grass blades and a path lantern anchor the set to the turf.
  for(let i=0;i<44;i++){
    const a=i*2.3999,x=Math.cos(a)*(3.0+r()*2.7),z=Math.sin(a)*(1.7+r()*1.18);
    for(let j=0;j<3;j++)ball(s,['#91a169','#99a878','#859b66'][j],x+j*.07,.17,z,.043,.12+r()*.09,.032,0,a,(j-1)*.4);
    if(i%4===0)ball(s,'#ada58d',x+.21,.12,z+.04,.16,.088,.11);
  }
  for(const [x,z] of [[.34,1.50],[-2.57,.57]]){
    branch(s,'#736344',[x,.12,z],[x,.98,z],.043);
    box(s,'#7b6748',x,.9,z,.24,.05,.22);
    box(s,'#e4bc75',x,1.04,z,.17,.23,.15);
    for(const side of [-1,1])branch(s,'#7c694a',[x+side*.086,.92,z+.085],[x+side*.086,1.17,z+.085],.014);
    shape(s,'cone','#667256',x,1.22,z,.19,.19,.19,0,Math.PI/4);
  }
  for(let i=0;i<12;i++){
    const a=i*2.4;
    const x=Math.cos(a)*4.63,z=Math.sin(a)*2.38;
    for(let k=0;k<7;k++){
      const dx=(r()-.5)*.8,dz=(r()-.5)*.57;
      flower(s,x+dx,.08,z+dz,.43+r()*.70,petals[i%5],r()*6.28);
    }
    for(let j=0;j<6;j++)ball(s,leaves[(j+i)%5],x+(r()-.5)*.85,.16,z+(r()-.5)*.62,.13,.16+r()*.23,.097,0,r()*5,(r()-.5)*.6);
  }
  for(let i=0;i<12;i++){
    const x=-2.64+r()*.98,z=1+r()*.53,h=.14+r()*.19;
    shape(s,'rod','#e7d2aa',x,.15+h/2,z,.037,h,.037);
    ball(s,'#bf7558',x,.17+h,z,.12,.072,.12);
  }
  batch(s);
}

