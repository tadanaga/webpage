import{createOscillator}from'./physics.mjs?v=forcing-1';

const $=id=>document.getElementById(id);
const presets={
  undamped:{m:1,gamma:0,k:4,x0:1,v0:0,A:0,omega:2,duration:15,description:'A steady oscillation with no loss of amplitude.'},
  underdamped:{m:1,gamma:.6,k:4,x0:1,v0:0,A:0,omega:2,duration:15,description:'Oscillations gradually settle back to equilibrium.'},
  critical:{m:1,gamma:4,k:4,x0:1,v0:0,A:0,omega:2,duration:15,description:'Returns to equilibrium without repeated oscillations at the critical damping threshold.'},
  overdamped:{m:1,gamma:7,k:4,x0:1,v0:0,A:0,omega:2,duration:15,description:'Stronger damping gives a slower return to equilibrium.'},
  forced:{m:1,gamma:.6,k:4,x0:0,v0:0,A:1,omega:1.5,duration:20,description:'A moving piston drives the spring. Watch the piston and the mass fall out of step.'},
  resonance:{m:1,gamma:0,k:4,x0:0,v0:0,A:1,omega:2,duration:20,description:'With no damping and ω = ω₀, resonance produces growing oscillations.'},
  beats:{m:1,gamma:0,k:4,x0:0,v0:0,A:1,omega:1.8,duration:40,description:'Nearby forcing and natural frequencies produce alternating large and small oscillations.'}
};
const regimes={
  undamped:{label:'Undamped',description:'A constant amplitude, with no damping.'},
  underdamped:{label:'Underdamped',description:'Oscillations with a decaying amplitude.'},
  critical:{label:'Critically damped',description:'The threshold between oscillatory and nonoscillatory motion.'},
  overdamped:{label:'Overdamped',description:'A nonoscillatory return to equilibrium.'}
};
const fields=[
  {id:'mass',key:'m',label:'Mass m',min:.1,max:100},
  {id:'gamma',key:'gamma',label:'Damping γ',min:0,max:100},
  {id:'stiffness',key:'k',label:'Spring constant k',min:.1,max:100},
  {id:'position',key:'x0',label:'Initial position',min:-10,max:10},
  {id:'velocity',key:'v0',label:'Initial velocity',min:-20,max:20},
  {id:'amplitude',key:'A',label:'Forcing amplitude A',min:0,max:100},
  {id:'forcing-frequency',key:'omega',label:'Forcing frequency ω',min:0,max:50},
  {id:'duration',key:'duration',label:'Duration',min:.1,max:120}
];
const chart={left:96,top:22,width:484,height:244};
const diagram={equilibrium:370,travel:160,pistonRest:112,pistonStroke:28,housingEnd:70,damperAnchor:170};
let settings={...presets.forced},model=createOscillator(settings),time=0,running=false,lastFrame=null,frameId=null,lastTextUpdate=-Infinity,yLimit=1.5,animationExtent=1.25;
const format=(value,digits=3)=>{if(Math.abs(value)<.5*10**-digits)value=0;return value.toFixed(digits);};
const compact=value=>Number(value.toPrecision(4)).toString();
const element=(tag,attrs={},content)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const[key,value]of Object.entries(attrs))node.setAttribute(key,value);if(content!==undefined)node.textContent=content;return node;};
const px=t=>chart.left+chart.width*t/settings.duration;
const py=x=>chart.top+chart.height*(1-x/yLimit)/2;

function niceStep(raw){const power=10**Math.floor(Math.log10(raw));const normalized=raw/power;return(normalized<=1?1:normalized<=2?2:normalized<=2.5?2.5:normalized<=5?5:10)*power;}

function prepareViews(){
  const sampleCount=Math.max(1200,Math.min(24000,Math.ceil(settings.duration*Math.max(model.omega0,settings.A>0?settings.omega:0)*40/(2*Math.PI))));
  const samples=Array.from({length:sampleCount+1},(_,i)=>{const t=i*settings.duration/sampleCount;return{t,...model.at(t)};});
  let maxPosition=0;
  for(const point of samples)maxPosition=Math.max(maxPosition,Math.abs(point.x));
  const yStep=niceStep((maxPosition===0?1:Math.max(.000001,maxPosition*1.18))/3);
  yLimit=Math.max(yStep,Math.ceil(maxPosition*1.18/yStep)*yStep);
  if(maxPosition===0)yLimit=1;
  $('solution-path').setAttribute('d',samples.map((point,i)=>`${i?'L':'M'}${px(point.t).toFixed(2)},${py(point.x).toFixed(2)}`).join(' '));
  const grid=$('chart-grid'),axes=$('chart-axes'),labels=$('chart-labels');grid.replaceChildren();axes.replaceChildren();labels.replaceChildren();
  const horizontalStep=maxPosition===0?.5:yStep;
  for(let value=-yLimit;value<=yLimit+horizontalStep*.01;value+=horizontalStep){
    const y=py(value);
    grid.append(element('line',{x1:chart.left,x2:580,y1:y,y2:y,class:'grid-line'}));
    labels.append(element('text',{x:86,y:y+5,'text-anchor':'end',class:'tick-label'},compact(Math.abs(value)<horizontalStep*.001?0:value)));
  }
  const tStep=niceStep(settings.duration/5);
  for(let t=0;t<=settings.duration+tStep*.001;t+=tStep){
    const x=px(t);
    grid.append(element('line',{x1:x,x2:x,y1:22,y2:266,class:'grid-line'}));
    axes.append(element('line',{x1:x,x2:x,y1:266,y2:271,class:'axis-line'}));
    labels.append(element('text',{x,y:289,'text-anchor':'middle',class:'tick-label'},compact(t)));
  }
  axes.append(element('line',{x1:chart.left,x2:580,y1:266,y2:266,class:'axis-line'}),element('line',{x1:chart.left,x2:chart.left,y1:22,y2:266,class:'axis-line'}),element('line',{x1:chart.left,x2:580,y1:py(0),y2:py(0),class:'zero-line'}));
  // The mass and piston share one length scale; reserve enough room for both.
  animationExtent=Math.max(1,1.25*(settings.A>0?maxPosition:Math.hypot(settings.x0,settings.v0/model.omega0)),diagram.travel*(settings.A/settings.k)/diagram.pistonStroke);
  const axis=$('displacement-axis');axis.replaceChildren();
  axis.append(element('line',{x1:diagram.equilibrium-diagram.travel,x2:diagram.equilibrium+diagram.travel,y1:254,y2:254,stroke:'#d3dcd1','stroke-width':1}));
  for(const sign of[-1,0,1]){
    const x=diagram.equilibrium+sign*diagram.travel;
    axis.append(element('line',{x1:x,x2:x,y1:249,y2:259,stroke:'#aebdaf','stroke-width':1}),element('text',{x,y:281,'text-anchor':'middle',class:'tick-label'},compact(sign*animationExtent)));
  }
}

function updateText(state){
  $('time-value').textContent=format(time,2);
  $('position-readout').textContent=format(state.x);
  $('velocity-readout').textContent=format(state.v);
  $('force-readout').textContent=format(model.force(time));
  $('piston-readout').textContent=format(model.force(time)/settings.k);
  $('seek').setAttribute('aria-valuetext',`${format(time,2)} seconds`);
}

function springPath(anchor,end,y){
  const start=anchor+14,finish=end-14,turns=12;
  const pitch=(finish-start)/turns,radiusX=pitch/(2*Math.PI)+3.5,radiusY=13,kappa=4*(Math.SQRT2-1)/3;
  const quadrants=[[1,0],[0,1],[-1,0],[0,-1],[1,0]];
  let path=`M${anchor} ${y}H${start}`;
  // Advance each quarter ellipse along the spring axis to form a smooth helix.
  for(let quarter=0;quarter<turns*4;quarter++){
    const[cosA,sinA]=quadrants[quarter%4],[cosB,sinB]=quadrants[quarter%4+1];
    const ax=start+pitch*quarter/4+radiusX*(cosA-1),ay=y+radiusY*sinA;
    const bx=start+pitch*(quarter+1)/4+radiusX*(cosB-1),by=y+radiusY*sinB;
    const coordinates=[ax+pitch/12-kappa*radiusX*sinA,ay+kappa*radiusY*cosA,bx-pitch/12+kappa*radiusX*sinB,by-kappa*radiusY*cosB,bx,by];
    path+=`C${coordinates.map(value=>value.toFixed(2)).join(' ')}`;
  }
  return`${path}H${end.toFixed(2)}`;
}

function render(forceText=false){
  const state=model.at(time),dotX=px(time),dotY=py(state.x);
  $('tracking-dot').setAttribute('cx',dotX);$('tracking-dot').setAttribute('cy',dotY);
  $('time-guide').setAttribute('x1',dotX);$('time-guide').setAttribute('x2',dotX);
  $('reveal-rect').setAttribute('width',$('reveal').checked?Math.max(0,dotX-chart.left):chart.width);
  $('seek').value=time;
  const scale=diagram.travel/animationExtent;
  const center=diagram.equilibrium+scale*state.x,end=center-38;
  const stroke=scale*model.force(time)/settings.k,face=diagram.pistonRest+stroke,anchor=face+5;
  $('mass-group').setAttribute('transform',`translate(${center} 0)`);
  $('piston-face').setAttribute('transform',`translate(${face} 0)`);
  $('piston-rod').setAttribute('width',face-5-diagram.housingEnd);
  $('spring-coil').setAttribute('d',springPath(anchor,end,153));
  const damperStart=diagram.damperAnchor+(end-diagram.damperAnchor)*.42,damperEnd=diagram.damperAnchor+(end-diagram.damperAnchor)*.64,piston=diagram.damperAnchor+(end-diagram.damperAnchor)*.53;
  $('damper-left').setAttribute('d',`M${diagram.damperAnchor} 193H${damperStart}M${damperEnd} 185H${damperStart}V201H${damperEnd}`);
  $('damper-right').setAttribute('d',`M${piston} 187V199M${piston} 193H${end}`);
  $('damper').setAttribute('opacity',settings.gamma===0?'0.22':'1');
  if(settings.A>0){
    $('force-arrow').setAttribute('x1',diagram.pistonRest);$('force-arrow').setAttribute('x2',face);
    $('force-arrow').setAttribute('visibility',Math.abs(stroke)<.15?'hidden':'visible');
    $('force-connector').setAttribute('x1',face);$('force-connector').setAttribute('x2',face);
    $('force-symbol').setAttribute('x',diagram.pistonRest+stroke/2);
  }
  const now=performance.now();if(forceText||now-lastTextUpdate>75){updateText(state);lastTextUpdate=now;}
}

function setRunning(value){
  running=value;lastFrame=null;
  $('play-label').textContent=running?'Pause':'Play';
  $('play-icon').setAttribute('d',running?'M4 3H7V13H4ZM10 3H13V13H10Z':'M5 3 13 8 5 13Z');
  $('play').setAttribute('aria-label',running?'Pause':'Play');
  $('playback-state').textContent=running?'Playing':time>=settings.duration?'Complete':time===0?'Ready':'Paused';
  if(frameId!==null){cancelAnimationFrame(frameId);frameId=null;}
  if(running)frameId=requestAnimationFrame(advance);
  else render(true);
}

function advance(timestamp){
  if(!running)return;
  if(lastFrame!==null)time+=(timestamp-lastFrame)/1000*Number($('speed').value);
  lastFrame=timestamp;
  if(time>=settings.duration){
    if($('loop').checked)time%=settings.duration;
    else{time=settings.duration;setRunning(false);return;}
  }
  render();frameId=requestAnimationFrame(advance);
}

function applyParameters(values){
  setRunning(false);settings={...values};model=createOscillator(settings);time=0;
  $('seek').max=settings.duration;$('duration-label').textContent=`${compact(settings.duration)} s`;
  $('regime').textContent=regimes[model.regime].label+(settings.A>0?' · Forced':'');
  $('regime-description').textContent=settings.A>0?(model.gamma===0&&Math.abs(settings.omega-model.omega0)<1e-10*model.omega0?'Resonance: oscillations grow with time.':'The piston and mass can be out of phase.'):regimes[model.regime].description;
  $('forcing-visual').toggleAttribute('hidden',settings.A===0);$('force-caption').toggleAttribute('hidden',settings.A===0);
  $('critical-value').textContent=`${compact(model.criticalDamping)} N·s/m`;
  $('ratio-value').textContent=format(model.zeta,3);$('frequency-value').textContent=`${compact(model.omega0)} rad/s`;
  $('piston-amplitude').textContent=compact(settings.A/settings.k);
  $('mass-label').textContent='m';$('mass-group').setAttribute('aria-label',`Mass ${compact(settings.m)} kilograms`);
  $('form-message').textContent='Parameters are up to date.';$('form-message').classList.remove('pending');$('form-error').hidden=true;
  fields.forEach(field=>$(field.id).removeAttribute('aria-invalid'));
  prepareViews();setRunning(false);render(true);
}

$('parameter-form').addEventListener('submit',event=>{
  event.preventDefault();const values={};let invalid=null;
  for(const field of fields){const input=$(field.id),value=input.valueAsNumber;input.removeAttribute('aria-invalid');
    if(!Number.isFinite(value)||value<field.min||value>field.max){input.setAttribute('aria-invalid','true');if(!invalid)invalid={field,input};}
    values[field.key]=value;
  }
  if(invalid){$('form-error').textContent=`${invalid.field.label} must be between ${invalid.field.min} and ${invalid.field.max}.`;$('form-error').hidden=false;invalid.input.focus();return;}
  applyParameters(values);
});

fields.forEach(field=>$(field.id).addEventListener('input',()=>{
  $('preset').value='custom';$('preset-description').textContent='Your own spring parameters, initial conditions, and external force.';
  $('form-message').textContent='Changes ready. Apply to restart.';$('form-message').classList.add('pending');
}));
$('preset').addEventListener('change',()=>{
  const preset=presets[$('preset').value];if(!preset)return;
  fields.forEach(field=>$(field.id).value=preset[field.key]);$('preset-description').textContent=preset.description;applyParameters(preset);
});
$('play').addEventListener('click',()=>{if(!running&&time>=settings.duration){time=0;render(true);}setRunning(!running);});
$('restart').addEventListener('click',()=>{time=0;setRunning(false);});
$('seek').addEventListener('input',()=>{time=Number($('seek').value);setRunning(false);});
$('reveal').addEventListener('change',()=>render(true));
$('show-grid').addEventListener('change',()=>$('solution').classList.toggle('hide-grid',!$('show-grid').checked));
$('speed').addEventListener('change',()=>{lastFrame=null;});
document.addEventListener('visibilitychange',()=>{lastFrame=null;});
document.addEventListener('keydown',event=>{if(event.code==='Space'&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!/^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(event.target.tagName)){event.preventDefault();$('play').click();}});

const plot=$('plot-wrap');let scrubbing=false;
function scrubAt(event){const rect=$('solution').getBoundingClientRect(),svgX=(event.clientX-rect.left)/rect.width*600;time=Math.max(0,Math.min(settings.duration,(svgX-chart.left)/chart.width*settings.duration));setRunning(false);}
plot.addEventListener('pointerdown',event=>{if(event.button!==0)return;scrubbing=true;plot.setPointerCapture(event.pointerId);scrubAt(event);});
plot.addEventListener('pointermove',event=>{if(scrubbing)scrubAt(event);});
plot.addEventListener('pointerup',()=>{scrubbing=false;});plot.addEventListener('pointercancel',()=>{scrubbing=false;});

// Keep figure labels readable when the two panels shrink or stack on small screens.
const figureSizer=new ResizeObserver(entries=>{for(const entry of entries){const width=entry.contentRect.width;if(width>0){entry.target.style.setProperty('--svg-label-size',`${Math.max(16,13*600/width)}px`);entry.target.style.setProperty('--svg-axis-size',`${Math.max(18,14*600/width)}px`);}}});
figureSizer.observe($('solution'));figureSizer.observe($('spring'));

applyParameters(settings);
