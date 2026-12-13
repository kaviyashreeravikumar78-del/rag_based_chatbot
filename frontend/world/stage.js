import {T,group,plant,batch,ball} from './clay.js';
import {gardener,fieldmouse} from './characters.js';
import {buildScenery} from './scenery.js';

const states={upload_started:'walking',extraction_started:'working',chunking_started:'working',embedding_started:'thinking',indexing_completed:'celebrating',retrieval_started:'walking',retrieval_completed:'collecting',prompt_augmented:'carrying',generation_started:'working',generation_completed:'presenting',memory_saved:'celebrating',model_fallback:'thinking',operation_failed:'resting'};
export function createStage(host,selectPlant){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.setClearColor(0,0);renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  renderer.outputColorSpace=T.SRGBColorSpace;
  host.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-label','Interactive miniature botanical diorama');
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,4,-4,.1,100);
  const light=new T.DirectionalLight('#ffedc9',2.55);
  light.position.set(-6,11,6);light.castShadow=true;light.shadow.mapSize.set(1024,1024);
  Object.assign(light.shadow.camera,{left:-8,right:8,top:7,bottom:-6});light.shadow.normalBias=.022;light.shadow.bias=-.0003;
  scene.add(light,new T.HemisphereLight('#fff5dc','#c7ac87',2.1));
  const floor=new T.Mesh(new T.PlaneGeometry(90,90),new T.ShadowMaterial({opacity:.12}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-1.02;floor.receiveShadow=true;scene.add(floor);
  let world,actors=[],mouse,bee,plantNodes=[],angle=.39,target=.39,place,settings={},operation='idle',lastOperation=0,raf=0,visible=true,lastFrame=0;
  function cameraFit(){
    const {width,height}=host.getBoundingClientRect();if(!width||!height)return;
    const aspect=width/height,half=Math.max(3.18,6.99/aspect);
    Object.assign(camera,{left:-half*aspect,right:half*aspect,top:half,bottom:-half});
    camera.position.set(Math.sin(angle)*16,8.1,Math.cos(angle)*16);camera.lookAt(0,1.18,0);
    camera.updateProjectionMatrix();
    if(renderer.domElement.width!==Math.floor(width*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(height*renderer.getPixelRatio()))renderer.setSize(width,height,false);
  }
  function disposeWorld(){
    if(!world)return;
    world.traverse(node=>{if(node.isInstancedMesh)node.dispose();if(node.geometry?.type==='LatheGeometry')node.geometry.dispose()});
    scene.remove(world);
  }
  function rebuild(next,documents=[],facts=[]){
    disposeWorld();world=group(scene);place=next;host.dataset.place=place;
    buildScenery(world,place);
    const keeper=place==='greenhouse'?'Fern':place==='orchard'?'Moss':'Sprout';
    actors=[gardener(world,keeper,-.72,1.62)];actors[0].root.scale.setScalar(.89);
    actors[0].root.rotation.y=.29;mouse=fieldmouse(world,.07,1.87);
    bee=group(world);ball(bee,'#c39543',0,0,0,.089,.056,.058);
    for(const d of [-1,1])ball(bee,'#e8debd',d*.046,.053,0,.046,.047,.021,0,0,d*.32);
    batch(bee);plantNodes=[];
    const items=place==='greenhouse'?documents:place==='orchard'?facts:[];
    items.slice(0,12).forEach((item,i)=>{
      const p=plant(world,-3.0+(i%6)*.96,.13,1.68+Math.floor(i/6)*.62,.77+(i%3)*.08,['#769352','#718b81','#99a268'][i%3]);
      batch(p);p.userData.item=item;plantNodes.push(p);
    });
    renderer.shadowMap.needsUpdate=true;draw(performance.now(),true);
  }
  function paused(){return !visible||document.hidden||settings.animations===false||settings.reduced_motion||matchMedia('(prefers-reduced-motion: reduce)').matches}
  function draw(now,force=false){
    cancelAnimationFrame(raf);
    if(!world)return;
    const reduced=paused(),interval=settings.graphics==='light'?100:40;
    if(force||now-lastFrame>=interval){
      const t=reduced?0:now/1000;
      if(['presenting','celebrating','resting'].includes(operation)&&now-lastOperation>4200)operation='idle';
      actors.forEach(a=>a.update(t,operation));mouse.update(t,operation);
      bee.position.set(2+Math.sin(t*1.1)*.7,1.10+Math.sin(t*2.1)*.12,1.67+Math.cos(t*.83)*.4);
      angle=reduced?target:angle+(target-angle)*.15;cameraFit();renderer.render(scene,camera);lastFrame=now;
    }
    if(!reduced)raf=requestAnimationFrame(draw);
  }
  const observer=new ResizeObserver(()=>draw(performance.now(),true));observer.observe(host);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;draw(performance.now(),true)}).observe(host);
  document.addEventListener('visibilitychange',()=>draw(performance.now(),true));
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>draw(performance.now(),true));
  let pointerStart=null;
  host.addEventListener('pointerdown',e=>{if(e.target===renderer.domElement)pointerStart=e.clientX});
  host.addEventListener('pointerup',e=>{
    if(pointerStart===null)return;
    const dx=e.clientX-pointerStart;pointerStart=null;
    if(Math.abs(dx)>8){target+=dx*.006;draw(performance.now(),true);return}
    const b=host.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),camera);
    for(const p of plantNodes)if(ray.intersectObject(p,true).length){selectPlant(place,p.userData.item);break}
  });
  return {rebuild,configure(value){settings=value;renderer.setPixelRatio(Math.min(devicePixelRatio,settings.graphics==='light'?1:1.6));renderer.shadowMap.enabled=settings.graphics!=='light';draw(performance.now(),true)},
    turn(d){target+=d*.38;draw(performance.now(),true)},
    event(name){operation=states[name]||operation;lastOperation=performance.now();host.dataset.state=operation;draw(performance.now(),true)}};
}

