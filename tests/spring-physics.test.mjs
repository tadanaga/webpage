import test from'node:test';
import assert from'node:assert/strict';
import{createOscillator}from'../tools/spring/physics.mjs';
const close=(actual,expected,tolerance=1e-9)=>assert.ok(Math.abs(actual-expected)<=tolerance*Math.max(1,Math.abs(expected)),`${actual} should equal ${expected}`);

test('all damping regimes satisfy both initial conditions and the differential equation',()=>{
  for(const gamma of[0,.6,4,7,4-1e-8,4+1e-8,100]){
    const p={m:1,gamma,k:4,x0:-1.3,v0:2.1},model=createOscillator(p);
    close(model.at(0).x,p.x0);close(model.at(0).v,p.v0);
    for(const t of[.1,1,4]){const h=1e-5,state=model.at(t),before=model.at(t-h),after=model.at(t+h);close((after.x-before.x)/(2*h),state.v,2e-7);close((after.v-before.v)/(2*h),-(p.gamma*state.v+p.k*state.x)/p.m,2e-6);}
  }
});
test('undamped motion matches the known sine and cosine solution',()=>{
  const model=createOscillator({m:2,gamma:0,k:8,x0:1,v0:3});
  for(const t of[0,.3,1,20]){close(model.at(t).x,Math.cos(2*t)+1.5*Math.sin(2*t));close(model.at(t).v,-2*Math.sin(2*t)+3*Math.cos(2*t));}
});
test('critical and overdamped solutions match known roots',()=>{
  const critical=createOscillator({m:1,gamma:4,k:4,x0:1,v0:0});
  const over=createOscillator({m:1,gamma:5,k:4,x0:1,v0:0});
  for(const t of[0,.5,1,10]){close(critical.at(t).x,(1+2*t)*Math.exp(-2*t));close(over.at(t).x,(4*Math.exp(-t)-Math.exp(-4*t))/3);}
});
test('the damping threshold scales with both mass and stiffness',()=>{
  for(const[m,k]of[[.1,100],[100,.1],[2,8],[3,5]]){
    const critical=2*Math.sqrt(m*k);
    for(const[factor,regime]of[[0,'undamped'],[.5,'underdamped'],[1,'critical'],[2,'overdamped']])assert.equal(createOscillator({m,gamma:critical*factor,k,x0:1,v0:0}).regime,regime);
  }
});
test('extreme allowed parameters stay finite and obey the energy bound',()=>{
  for(const m of[.1,1,100])for(const k of[.1,4,100])for(const gamma of[0,.6,4,100]){
    const p={m,gamma,k,x0:10,v0:-20},model=createOscillator(p),initialEnergy=.5*k*p.x0**2+.5*m*p.v0**2;
    let previousEnergy=initialEnergy;
    for(const t of[0,.0001,.01,.1,1,10,120]){const{x,v}=model.at(t);assert.ok(Number.isFinite(x)&&Number.isFinite(v));const energy=.5*k*x*x+.5*m*v*v;assert.ok(energy<=previousEnergy+initialEnergy*1e-9);previousEnergy=energy;}
  }
});
test('near-critical solutions are continuous and zero initial data stays at rest',()=>{
  const base={m:1,k:4,x0:1,v0:-.3},critical=createOscillator({...base,gamma:4});
  for(const gamma of[4-1e-8,4+1e-8])for(const t of[0,1,10]){const a=createOscillator({...base,gamma}).at(t),b=critical.at(t);close(a.x,b.x,1e-8);close(a.v,b.v,1e-8);}
  for(const gamma of[0,.6,4,7]){const state=createOscillator({m:1,k:4,gamma,x0:0,v0:0}).at(2);close(state.x,0);close(state.v,0);}
});
