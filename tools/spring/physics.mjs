// Exact solutions of m x'' + gamma x' + k x = 0, with stable real-root formulas.
export function createOscillator({m,gamma,k,x0,v0}){
  if(![m,gamma,k,x0,v0].every(Number.isFinite)||m<=0||k<=0||gamma<0)throw new RangeError('Use positive mass and stiffness, nonnegative damping, and finite initial data.');
  const omegaSquared=k/m,omega0=Math.sqrt(omegaSquared),alpha=gamma/(2*m);
  const discriminant=alpha*alpha-omegaSquared;
  const tolerance=1e-12*Math.max(alpha*alpha,omegaSquared);
  let regime,evaluate;
  if(Math.abs(discriminant)<=tolerance){
    regime='critical';
    const b=v0+alpha*x0;
    evaluate=t=>{const e=Math.exp(-alpha*t);return{x:e*(x0+b*t),v:e*(v0-alpha*b*t)};};
  }else if(discriminant<0){
    regime=gamma===0?'undamped':'underdamped';
    const frequency=Math.sqrt(-discriminant);
    evaluate=t=>{
      const z=frequency*t,c=Math.cos(z),s=Math.abs(z)<1e-5?t*(1-z*z/6+z**4/120):Math.sin(z)/frequency,e=Math.exp(-alpha*t);
      return{x:e*(x0*c+(v0+alpha*x0)*s),v:e*(v0*c-(alpha*v0+omegaSquared*x0)*s)};
    };
  }else{
    regime='overdamped';
    const q=Math.sqrt(discriminant),slow=-omegaSquared/(alpha+q),fast=-alpha-q,b=v0-slow*x0;
    evaluate=t=>{
      const es=Math.exp(slow*t),ef=Math.exp(fast*t),transition=es*(-Math.expm1(-2*q*t))/(2*q);
      return{x:x0*es+b*transition,v:slow*x0*es+b*(slow*transition+ef)};
    };
  }
  return{m,gamma,k,x0,v0,omega0,alpha,regime,zeta:alpha/omega0,criticalDamping:2*Math.sqrt(m*k),at(t){return evaluate(Math.max(0,t));}};
}
