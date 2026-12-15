'use strict';
globalThis.ToolUI = {
  color(value, min, max) {
    const stops=[[67,59,135],[40,125,142],[52,182,121],[244,221,81]];
    const z=Math.max(0,Math.min(1,max>min?(value-min)/(max-min):.5))*3,i=Math.min(2,Math.floor(z)),f=z-i;
    return 'rgb('+stops[i].map((v,k)=>Math.round(v+(stops[i+1][k]-v)*f)).join(',')+')';
  },
  legend(min,max) {
    const low=document.getElementById('slow'),high=document.getElementById('fast');
    if(low)low.textContent=Number(min.toPrecision(3));
    if(high)high.textContent=Number(max.toPrecision(3));
  },
  grid(){return document.getElementById('show-grid')?.checked ?? true;},
  field(){return document.getElementById('show-field')?.checked ?? true;},
  step(input,dir) {
    let value=Number(input.value);
    if(!Number.isFinite(value)||input.value.trim()==='') {
      try {value=expression(input.value)(NaN,NaN);}catch{ return; }
    }
    if(!Number.isFinite(value))return;
    value=Number((value+dir*.1).toFixed(12));
    if(input.min!==''&&input.min!==undefined)value=Math.max(value,Number(input.min));
    if(input.max!==''&&input.max!==undefined)value=Math.min(value,Number(input.max));
    input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
  }
};
for(const input of document.querySelectorAll('input[type="number"], input[data-numeric]')) {
  if(input.type==='number')input.step='any';
  const wrap=document.createElement('div');wrap.className='number-control';
  input.parentNode.insertBefore(wrap,input);wrap.appendChild(input);
  const arrows=document.createElement('span');arrows.className='number-arrows';
  for(const [symbol,dir,name]of [['▴',1,'Increase'],['▾',-1,'Decrease']]) {
    const button=document.createElement('button');button.type='button';button.textContent=symbol;
    button.setAttribute('aria-label',name+' '+(input.getAttribute('aria-label')||document.querySelector('label[for="'+input.id+'"]')?.textContent||input.id)+' by 0.1');
    button.onclick=()=>ToolUI.step(input,dir);arrows.appendChild(button);
  }
  wrap.appendChild(arrows);
  input.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();ToolUI.step(input,e.key==='ArrowUp'?1:-1);}});
}
