'use strict';
function expression(source) {
  const tokens = source.match(/(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|[a-zA-Z]+|[^\s]/g) || [];
  let i = 0;

  const funcs = Object.fromEntries(
    ['sin', 'cos', 'tan', 'exp', 'log', 'sqrt', 'abs', 'sinh', 'cosh', 'tanh']
      .map(n => [n, Math[n]])
  );

  function atom() {
    const t = tokens[i++];

    if (t === '(') {
      const v = sum();
      if (tokens[i++] !== ')') throw Error('Missing closing parenthesis.');
      return v;
    }
    if (t === 'x' || t === 't') {
      return (x, time) => (t === 'x' ? x : time);
    }
    if (t === 'pi' || t === 'e') {
      return () => (t === 'pi' ? Math.PI : Math.E);
    }
    if (Object.hasOwn(funcs, t)) {
      if (tokens[i++] !== '(') throw Error('Functions need parentheses.');
      const a = sum();
      if (tokens[i++] !== ')') throw Error('Missing closing parenthesis.');
      return (x, y) => funcs[t](a(x, y));
    }
    if (t && /^(?:\d|\.\d)/.test(t)) {
      return () => Number(t);
    }
    throw Error('Use numbers, x, t, supported functions, and arithmetic operators.');
  }

  function power() {
    const a = atom();
    if (tokens[i] === '^') {
      i++;
      const b = unary();
      return (x, y) => a(x, y) ** b(x, y);
    }
    return a;
  }

  function unary() {
    if (tokens[i] === '+' || tokens[i] === '-') {
      const s = tokens[i++] === '-' ? -1 : 1;
      const a = unary();
      return (x, y) => s * a(x, y);
    }
    return power();
  }

  function product() {
    let a = unary();
    while (tokens[i] === '*' || tokens[i] === '/') {
      const op = tokens[i++];
      const l = a;
      const b = unary();
      a = (x, y) => (op === '*' ? l(x, y) * b(x, y) : l(x, y) / b(x, y));
    }
    return a;
  }

  function sum() {
    let a = product();
    while (tokens[i] === '+' || tokens[i] === '-') {
      const op = tokens[i++];
      const l = a;
      const b = product();
      a = (x, y) => (op === '+' ? l(x, y) + b(x, y) : l(x, y) - b(x, y));
    }
    return a;
  }

  if (source.length > 200) throw Error('Use an expression of at most 200 characters.');
  const result = sum();
  if (i !== tokens.length) {
    throw Error('Unexpected input. Write multiplication explicitly, for example x*(y-4).');
  }
  return result;
}


function scalarStep(f,t,x,dt) {
  const a=f(x,t),b=f(x+dt*a/2,t+dt/2),c=f(x+dt*b/2,t+dt/2),d=f(x+dt*c,t+dt);
  return x+dt*(a+2*b+2*c+d)/6;
}
// Integrate one branch in physical time; negative dt follows the same IVP backward.
function integrateScalar(f,seed,bounds,sign) {
  const [a,b,c,d]=bounds,end=sign>0?b:a,points=[seed.slice()];
  let [t,x]=seed,dt=Math.min(.02,(b-a)/100),steps=0,reason='boundary';
  while(sign*(end-t)>1e-12*Math.max(1,b-a)&&steps++<20000) {
    dt=Math.min(dt*1.5,(b-a)/100,Math.abs(end-t));
    const full=scalarStep(f,t,x,sign*dt),half1=scalarStep(f,t,x,sign*dt/2),half=scalarStep(f,t+sign*dt/2,half1,sign*dt/2);
    const error=Math.abs(full-half),tol=1e-8*(1+Math.abs(x));
    if(!Number.isFinite(full)||!Number.isFinite(half)||!Number.isFinite(error)||error>tol||Math.abs(half-x)>(d-c)/20) {
      dt*=.5;
      if(dt<1e-12*Math.max(1,Math.abs(t))){reason='solver limit or undefined value';break;}
      continue;
    }
    const next=t+sign*dt;
    points.push([next,half]);t=next;x=half;
    if(x<c||x>d)break;
  }
  if(steps>=20000)reason='step limit';
  return {points,sign,reason};
}
