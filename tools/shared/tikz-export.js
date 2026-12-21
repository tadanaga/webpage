'use strict';
// Iterative Douglas–Peucker simplification; tolerance is measured in printed cm.
function simplifyCurve(points, tolerance) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length); keep[0] = keep[points.length-1] = 1;
  const stack = [[0,points.length-1]];
  while (stack.length) {
    const [a,b] = stack.pop(), A=points[a], B=points[b], dx=B[0]-A[0],dy=B[1]-A[1],den=dx*dx+dy*dy;
    let max=tolerance*tolerance,index=-1;
    for(let i=a+1;i<b;i++) {
      const P=points[i], t=den?Math.max(0,Math.min(1,((P[0]-A[0])*dx+(P[1]-A[1])*dy)/den)):0;
      const dist=(P[0]-A[0]-t*dx)**2+(P[1]-A[1]-t*dy)**2;
      if(dist>max){max=dist;index=i;}
    }
    if(index>=0){keep[index]=1;stack.push([a,index],[index,b]);}
  }
  return points.filter((_,i)=>keep[i]);
}
function exportTikz(geometry, options) {
  if (!geometry) throw Error('Update the plot before exporting.');
  const width=Number(options.width);
  if(!Number.isFinite(width)||width<3||width>20)throw Error('Choose a plot width from 3 to 20 cm.');
  const [a,b,c,d]=geometry.bounds,scale=width/(b-a),height=(d-c)*scale;
  if(height>35)throw Error('This window would make the figure taller than 35 cm. Reduce the width or adjust the plot bounds.');
  // Translate to printed coordinates to avoid TeX dimension overflow for large bounds.
  const map=([x,y])=>[(x-a)*scale,(y-c)*scale];
  const num=x=>{if(!Number.isFinite(x))throw Error('Cannot export a nonfinite coordinate.');return (Math.abs(x)<.0000005?0:x).toFixed(6).replace(/\.?0+$/,'')||'0';};
  const point=P=>'('+P.map(num).join(',')+')';
  const coord=P=>point(map(P));
  const out=[String.raw`% Requires \usepackage{tikz} and \usetikzlibrary{arrows.meta,decorations.markings}`,
    '% '+(geometry.title||'ODE Explorer')+': numerical trajectories; no curve smoothing.',
    '% Coordinates below are in cm relative to the lower-left plot corner.',
    '% Original bounds: '+geometry.bounds.join(', '),
    ...geometry.expressions.map((v,i)=>'% '+(i?'y':'x')+"' = "+v.replace(/[\r\n]/g,' ')),
    String.raw`\begin{tikzpicture}[x=1cm,y=1cm,>=Stealth,`,
    String.raw`  field/.style={draw=gray!65,line width=.25pt},`,
    String.raw`  solution/.style={draw=blue!65!cyan,line width=.8pt,line join=round},`,
    String.raw`  forward/.style={postaction={decorate},decoration={markings,mark=at position .55 with {\arrow{Stealth}}}},`,
    String.raw`  nullf/.style={draw=purple!70,dashed,line width=.6pt},`,
    String.raw`  nullg/.style={draw=teal!80!black,dashed,line width=.6pt}]`];
  const nice=range=>{const z=range/8,k=10**Math.floor(Math.log10(z));return [1,2,5,10].find(n=>n*k>=z)*k;};
  const dx=geometry.pi?Math.PI*Math.max(1,Math.ceil((b-a)/(12*Math.PI))):nice(b-a),dy=nice(d-c);
  const ticks=(min,max,step)=>{const result=[];for(let i=Math.ceil(min/step);i<=Math.floor(max/step+1e-9);i++)result.push(i*step);return result;};
  const xt=ticks(a,b,dx),yt=ticks(c,d,dy);
  out.push(String.raw`\begin{scope}`,`\\clip (0,0) rectangle ${point([width,height])};`);
  if(options.grid){for(const x of xt)out.push(`\\draw[gray!15,line width=.2pt] ${coord([x,c])}--${coord([x,d])};`);for(const y of yt)out.push(`\\draw[gray!15,line width=.2pt] ${coord([a,y])}--${coord([b,y])};`);}
  if(options.field){out.push('% Undirected normalized field marks');for(const [u,v]of geometry.field)out.push(`\\draw[field] ${coord(u)}--${coord(v)};`);}
  if(options.nullclines)for(const item of geometry.nullclines)out.push(`\\draw[null${item.component?'g':'f'}] ${coord(item.points[0])}--${coord(item.points[1])};`);
  if(options.eigen)for(const [u,v]of geometry.eigendirections||[])out.push(`\\draw[gray!65,dashed,line width=.5pt] ${coord(u)}--${coord(v)};`);
  if(geometry.isolated)out.push(`\\fill[black] ${coord([0,0])} circle[radius=1.2pt];`);
  out.push('% Solution curves, ordered in forward time on both branches');
  for(const curve of geometry.curves){if(curve.points.length<2)continue;let points=curve.points.map(map);if(curve.sign<0)points.reverse();points=simplifyCurve(points,.003);const length=points.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);out.push(`\\draw[solution${length>.25?',forward':''}] plot coordinates {\n  ${points.map(point).join('\n  ')}\n};`);}
  if(options.dots)for(const seed of geometry.seeds)out.push(`\\fill[blue!65!cyan] ${coord(seed)} circle[radius=1.5pt];`);
  out.push(String.raw`\end{scope}`);
  const axisX=Math.max(a,Math.min(0,b)),axisY=Math.max(c,Math.min(0,d));
  out.push(`\\draw[->,line width=.45pt] ${coord([a,axisY])}--${point([width+.15,(axisY-c)*scale])} node[right] {$${geometry.labels?.[0]||'x'}$};`);
  out.push(`\\draw[->,line width=.45pt] ${coord([axisX,c])}--${point([(axisX-a)*scale,height+.15])} node[above] {$${geometry.labels?.[1]||'y'}$};`);
  for(const x of xt){const X=(x-a)*scale,Y=(axisY-c)*scale,n=Math.round(x/Math.PI),label=geometry.pi?(n===0?'0':n===1?'\\pi':n===-1?'-\\pi':n+'\\pi'):Number(x.toPrecision(5)).toString();out.push(`\\draw ${point([X,Y-.045])}--${point([X,Y+.045])} node[below=3pt,font=\\scriptsize] {$${label}$};`);}
  for(const y of yt){if(Math.abs(y-axisY)<dy*1e-8)continue;const X=(axisX-a)*scale,Y=(y-c)*scale;out.push(`\\draw ${point([X-.045,Y])}--${point([X+.045,Y])} node[left=3pt,font=\\scriptsize] {$${Number(y.toPrecision(5))}$};`);}
  out.push(String.raw`\end{tikzpicture}`);
  return out.join('\n');
}
function exportOptions(){return {width:byId('export-width').value,field:byId('export-field').checked,dots:byId('export-dots').checked,nullclines:byId('export-nullclines')?.checked||false,eigen:byId('export-eigen')?.checked||false,grid:byId('export-grid').checked};}
function prepareTikz(){byId('tikz-output').value='';const code=exportTikz(scene,exportOptions());byId('tikz-output').value=code;return code;}
byId('copy-tikz').onclick=async()=>{try{const code=prepareTikz();if(!navigator.clipboard)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(code);byId('export-status').textContent='TikZ copied. Add tikz and the arrows.meta,decorations.markings libraries to your preamble.';}catch(e){if(byId('tikz-output').value){byId('tikz-output').closest('details').open=true;byId('tikz-output').select();byId('export-status').textContent='Select and copy the generated code below. '+e.message;}else byId('export-status').textContent=e.message;}};
byId('download-tikz').onclick=()=>{try{const code=prepareTikz(),text=String.raw`\documentclass[tikz,border=5pt]{standalone}
\usepackage{tikz}
\usetikzlibrary{arrows.meta,decorations.markings}
\begin{document}
`+code+String.raw`
\end{document}
`,url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download=(scene.filename||'ode-figure')+'.tex';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);byId('export-status').textContent='Downloaded '+(scene.filename||'ode-figure')+'.tex.';}catch(e){byId('export-status').textContent=e.message;}};

