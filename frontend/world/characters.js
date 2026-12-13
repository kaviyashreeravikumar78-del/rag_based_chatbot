import {group,ball,shape,box,branch,batch,flower} from './clay.js';

const palettes={
  Sprout:['#bf845f','#46332b','#708455','#d2a452','#536c50'],
  Fern:['#915c40','#362820','#d9b56c','#bd795e','#ad6850'],
  Moss:['#d7a17b','#d2caba','#667852','#b29c78','#756552']
};
export function gardener(parent,name,x,z){
  const [skin,hair,hat,shirt,overalls]=palettes[name];
  const root=group(parent,x,.08,z), body=group(root), head=group(body,0,1.29,0);
  const legs=[-1,1].map(s=>{
    const leg=group(body,s*.14,.55,0);
    ball(leg,overalls,0,-.16,0,.132,.249,.138);
    ball(leg,'#644d3e',0,-.39,.048,.144,.14,.196);
    batch(leg);return leg;
  });
  ball(body,shirt,0,.88,0,.295,.36,.203);
  ball(body,overalls,0,.65,.014,.301,.22,.216);
  box(body,overalls,0,.85,.184,.368,.28,.04);
  for(const s of [-1,1]){
    box(body,overalls,s*.15,1.01,.159,.065,.29,.055,-.35,0,s*.13);
    ball(body,'#d5ac64',s*.15,.935,.206,.031,.031,.020);
  }
  const arms=[-1,1].map(s=>{
    const arm=group(body,s*.257,1.044,0);
    ball(arm,shirt,s*.056,-.09,0,.116,.17,.119,0,0,s*.18);
    ball(arm,skin,s*.095,-.26,.032,.084,.13,.086);
    batch(arm);return arm;
  });
  ball(head,skin,0,0,.015,.316,.322,.278);
  for(const s of [-1,1]){
    ball(head,skin,s*.30,-.007,.012,.070,.086,.065);
    ball(head,'#362f27',s*.115,.035,.264,.027,.034,.021);
    ball(head,'#fcf4da',s*.113-.007,.045,.280,.007,.007,.005);
    ball(head,'#c88472',s*.180,-.053,.232,.054,.028,.015);
    ball(head,hair,s*.119,.104,.246,.053,.014,.015,0,0,s*.12);
    if(name==='Moss')shape(head,'ring','#615746',s*.118,.042,.272,.104,.089,.053);
  }
  ball(head,skin,0,-.024,.292,.066,.053,.062);
  branch(head,'#915e4f',[-.052,-.112,.263],[0,-.123,.272],.009);
  branch(head,'#915e4f',[0,-.123,.272],[.052,-.111,.265],.009);
  for(let i=0;i<13;i++){
    const a=i*.483;
    ball(head,hair,Math.cos(a)*.245,.15+(i%3)*.013,Math.sin(a)*.21,.10,.098,.09);
  }
  if(name==='Moss')ball(head,hair,0,-.102,.255,.096,.036,.035);
  ball(head,hat,0,.231,-.005,.425,.066,.38,-.06,0,-.07);
  ball(head,hat,-.02,.32,-.015,.296,.185,.27,0,0,-.10);
  ball(head,name==='Fern'?'#a37846':'#596741',0,.259,0,.312,.047,.279);
  ball(head,'#789851',.195,.384,.101,.066,.152,.041,0,0,-.69);
  batch(head);
  const gift=group(arms[1],.09,-.3,.10);
  if(name==='Moss')box(gift,'#78543c',0,.04,.06,.23,.30,.06);
  else if(name==='Fern'){
    ball(gift,'#92ac95',0,.04,.08,.20,.17,.16);
    branch(gift,'#849e89',[.10,.02,.08],[.34,.20,.08],.05);
    shape(gift,'ring','#788e76',-.14,.12,.08,.11,.12,.07);
  }else for(let i=0;i<3;i++)flower(gift,(i-1)*.063,0,0,.46,['#d98d7d','#e2b453','#e9ddbd'][i]);
  batch(gift);
  const homeX=x;
  return {root,name,update(t,state){
    const walk=['walking','collecting','carrying'].includes(state);
    const stride=walk?Math.sin(t*7):0;
    root.position.x=homeX+(walk?Math.sin(t*.8)*.36:0);
    body.position.y=Math.sin(t*(walk?7:2))*(walk?.032:.012)+(state==='celebrating'?Math.abs(Math.sin(t*6))*.14:0);
    head.rotation.z=state==='thinking'?.13+Math.sin(t*2)*.03:Math.sin(t*1.7)*.025;
    body.rotation.x=state==='working'?.18+Math.sin(t*4)*.08:0;
    legs[0].rotation.x=stride*.38;legs[1].rotation.x=-stride*.38;
    arms[0].rotation.x=stride*.32;
    arms[1].rotation.x=state==='presenting'?-1.1:state==='thinking'?-1.48:state==='working'?-.6+Math.sin(t*4)*.27:-stride*.32;
    arms[0].rotation.z=state==='celebrating'?-1.6:0;
    gift.visible=name!=='Sprout'||['collecting','carrying','presenting','celebrating'].includes(state);
  }};
}
export function fieldmouse(p,x,z){
  const g=group(p,x,.08,z);
  ball(g,'#ab744f',0,.23,0,.24,.23,.32);
  ball(g,'#c58d64',0,.44,.18,.215,.21,.20);
  for(const s of [-1,1]){
    ball(g,'#af7959',s*.167,.61,.16,.104,.14,.062,0,0,-s*.3);
    ball(g,'#d79b8b',s*.168,.617,.207,.071,.09,.027,0,0,-s*.3);
    ball(g,'#312b24',s*.089,.45,.354,.025,.031,.018);
    ball(g,'#aa7451',s*.15,.08,.15,.08,.068,.12);
  }
  ball(g,'#d4a487',0,.391,.36,.085,.068,.094);
  ball(g,'#784d42',0,.405,.444,.039,.033,.024);
  branch(g,'#a47766',[0,.17,-.23],[.19,.065,-.48],.028);
  branch(g,'#a47766',[.19,.065,-.48],[.33,.10,-.52],.022);
  batch(g);
  return {update(t,state){
    const resting=Math.floor(t/13)%3===0;
    g.scale.y=resting?.86+Math.sin(t*2)*.025:1+Math.sin(t*2.7)*.021;
    g.rotation.y=.36+Math.sin(t*.75)*.18;
    g.position.y=.07+(state==='celebrating'?Math.abs(Math.sin(t*7))*.16:0);
    g.position.x=x+(!resting?Math.sin(t*.52)*.18:0);
  }};
}

