// Integrals of exp((a + i b)s), and optionally s exp((a + i b)s), on [0,t].
// The series avoids cancellation at short times and at exact resonance.
function exponentialIntegral(a,b,t,withMoment=false){
  const zr=a*t,zi=b*t;
  if(Math.hypot(zr,zi)<.5){
    let termRe=1,termIm=0,re=1,im=0,momentRe=.5,momentIm=0;
    for(let n=1;n<=18;n++){
      const nextRe=(termRe*zr-termIm*zi)/n;
      termIm=(termRe*zi+termIm*zr)/n;termRe=nextRe;
      re+=termRe/(n+1);im+=termIm/(n+1);
      if(withMoment){momentRe+=termRe/(n+2);momentIm+=termIm/(n+2);}
    }
    return{re:t*re,im:t*im,momentRe:t*t*momentRe,momentIm:t*t*momentIm};
  }
  const e=Math.exp(zr),c=Math.cos(zi),s=Math.sin(zi),denominator=a*a+b*b;
  const numeratorRe=Math.expm1(zr)*c-2*Math.sin(zi/2)**2,numeratorIm=e*s;
  const re=(a*numeratorRe+b*numeratorIm)/denominator,im=(a*numeratorIm-b*numeratorRe)/denominator;
  if(!withMoment)return{re,im};
  const momentNumeratorRe=t*e*c-re,momentNumeratorIm=t*e*s-im;
  return{re,im,momentRe:(a*momentNumeratorRe+b*momentNumeratorIm)/denominator,momentIm:(a*momentNumeratorIm-b*momentNumeratorRe)/denominator};
}

// Exact homogeneous motion plus the analytical convolution with A cos(omega t).
export function createOscillator({m,gamma,k,x0,v0,A=0,omega=0}){
  if(![m,gamma,k,x0,v0,A,omega].every(Number.isFinite)||m<=0||k<=0||gamma<0||A<0||omega<0)throw new RangeError('Use positive mass and stiffness, nonnegative damping, amplitude, and forcing frequency, and finite initial data.');
  const omegaSquared=k/m,omega0=Math.sqrt(omegaSquared),alpha=gamma/(2*m);
  const discriminant=alpha*alpha-omegaSquared;
  const tolerance=1e-12*Math.max(alpha*alpha,omegaSquared);
  let regime,evaluate,driven;
  const forcingScale=A/m;
  if(Math.abs(discriminant)<=tolerance){
    regime='critical';
    const b=v0+alpha*x0;
    evaluate=t=>{const e=Math.exp(-alpha*t);return{x:e*(x0+b*t),v:e*(v0-alpha*b*t)};};
    driven=t=>{
      const integral=exponentialIntegral(-alpha,-omega,t,true),c=Math.cos(omega*t),s=Math.sin(omega*t);
      const x=forcingScale*(c*integral.momentRe-s*integral.momentIm);
      return{x,v:forcingScale*(c*integral.re-s*integral.im)-alpha*x};
    };
  }else if(discriminant<0){
    regime=gamma===0?'undamped':'underdamped';
    const frequency=Math.sqrt(-discriminant);
    evaluate=t=>{
      const z=frequency*t,c=Math.cos(z),s=Math.abs(z)<1e-5?t*(1-z*z/6+z**4/120):Math.sin(z)/frequency,e=Math.exp(-alpha*t);
      return{x:e*(x0*c+(v0+alpha*x0)*s),v:e*(v0*c-(alpha*v0+omegaSquared*x0)*s)};
    };
    driven=t=>{
      const first=exponentialIntegral(-alpha,frequency-omega,t),second=exponentialIntegral(-alpha,-frequency-omega,t);
      const c=Math.cos(omega*t),s=Math.sin(omega*t);
      const x=forcingScale*(s*(first.re-second.re)+c*(first.im-second.im))/(2*frequency);
      return{x,v:forcingScale*(c*(first.re+second.re)-s*(first.im+second.im))/2-alpha*x};
    };
  }else{
    regime='overdamped';
    const q=Math.sqrt(discriminant),slow=-omegaSquared/(alpha+q),fast=-alpha-q,b=v0-slow*x0;
    evaluate=t=>{
      const es=Math.exp(slow*t),ef=Math.exp(fast*t),transition=es*(-Math.expm1(-2*q*t))/(2*q);
      return{x:x0*es+b*transition,v:slow*x0*es+b*(slow*transition+ef)};
    };
    driven=t=>{
      const first=exponentialIntegral(slow,-omega,t),second=exponentialIntegral(fast,-omega,t);
      const c=Math.cos(omega*t),s=Math.sin(omega*t);
      const x=forcingScale*(c*(first.re-second.re)-s*(first.im-second.im))/(2*q);
      return{x,v:slow*x+forcingScale*(c*second.re-s*second.im)};
    };
  }
  return{m,gamma,k,x0,v0,A,omega,omega0,alpha,regime,zeta:alpha/omega0,criticalDamping:2*Math.sqrt(m*k),force(t){return A*Math.cos(omega*Math.max(0,t));},at(t){
    t=Math.max(0,t);const state=evaluate(t);
    if(A!==0){const response=driven(t);state.x+=response.x;state.v+=response.v;}
    return state;
  }};
}
