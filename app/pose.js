const V=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,m)=>a.map(x=>x*m),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,t)=>V(a,mul(sub(b,a),t)),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],X=[1,0,0],Y=[0,1,0],Z=[0,0,1],{cos,sin,sqrt,PI}=Math
function joint(a,b,dir,l1=.34,l2=.34){
 let u=norm(sub(b,a)),d=Math.hypot(...sub(b,a)),m=(d*d+l1*l1-l2*l2)/(2*d)
 return V(V(a,mul(u,m)),mul(norm(sub(dir,mul(u,dot(dir,u)))),sqrt(Math.max(0,l1*l1-m*m))))
}
const skin=[202,140,99],shoe=[228,240,244],hair=[38,36,44],ink=[39,54,75],topc=[19,155,152],metal=[125,148,165],weight=[52,71,97],orange=[250,119,54],white=[245,255,255]
const cams={chair:[1.15,2.4,.94,-.1],air:[1.13,2.35,.93,0],floor:[1.17,2.55,.43,-.14],bridge:[1.27,2.3,.35,0],jump:[.94,3.32,1.38,0],squat:[.98,2.38,.93,0],bench:[1.17,2.44,.64,-.12],pull:[.57,3.17,1.48,0],calf:[1.92,2.45,1,0],curl:[.79,2.35,.95,0],rdl:[1.21,2.38,.93,0],split:[1.12,2.35,.90,0],row:[1.16,2.38,.74,.42],raise:[.34,2.35,.95,0],push:[1.12,2.55,.99,.25],plank:[1.23,2.63,.45,0]}
function draw(canvas,id,t,angle){
 const w=canvas.width,h=canvas.height,c=canvas.getContext('2d'),im=c.createImageData(w,h),pix=im.data,buf=new Float32Array(w*h).fill(-100)
 let [az,span,cy,cz]=cams[id];az=angle??az
 let R=[cos(az),0,-sin(az)],D=[sin(az),0,cos(az)],e=id=='bench'||id=='plank'?.28:.115,U=V(mul(Y,cos(e)),mul(D,-sin(e))),F=cross(R,U),s=Math.min(h,w)/span
 function point(a){let b=sub(a,[0,cy,cz]);return [w*.5+s*dot(R,b),h*.5-s*dot(U,b),dot(F,b)]}
 function tri(a,b,d,col){
  const x0=a[0],y0=a[1],x1=b[0]-x0,y1=b[1]-y0,x2=d[0]-x0,y2=d[1]-y0,det=x1*y2-y1*x2
  if(Math.abs(det)<.001)return
  const left=Math.max(0,Math.ceil(Math.min(x0,b[0],d[0]))),right=Math.min(w-1,Math.floor(Math.max(x0,b[0],d[0]))),up=Math.max(0,Math.ceil(Math.min(y0,b[1],d[1]))),bottom=Math.min(h-1,Math.floor(Math.max(y0,b[1],d[1])))
  for(let y=up;y<=bottom;y++)for(let x=left;x<=right;x++){
   let j=( (x-x0)*y2-(y-y0)*x2 )/det,k=((y-y0)*x1-(x-x0)*y1)/det
   if(j<0||k<0||j+k>1.00001)continue
   let i=y*w+x,z=a[2]+j*(b[2]-a[2])+k*(d[2]-a[2]);if(z<=buf[i])continue
   buf[i]=z;let f=a[3]+j*(b[3]-a[3])+k*(d[3]-a[3])
   for(let l=0;l<3;l++)pix[4*i+l]=col[l]*f
   pix[4*i+3]=255
  }
 }
 const light=norm(V(V(mul(R,-.48),mul(U,.78)),mul(F,.55)))
 function form(a,b,r,col,profile,ratio=1,side=X,N=14){
  let axis=sub(b,a),L=Math.hypot(...axis),u=norm(axis),v=norm(cross(u,side));if(Math.hypot(...v)<.1)v=norm(cross(u,Y))
  let m=cross(v,u),last
  for(let k=0;k<profile.length;k++){
   let [z,rad]=profile[k],p=V(a,mul(axis,z)),ring=[],lo=profile[Math.max(k-1,0)],hi=profile[Math.min(k+1,profile.length-1)],dr=r*(hi[1]-lo[1]),dz=L*(hi[0]-lo[0])
   for(let j=0;j<N;j++){
    let l=j*2*PI/N,A=cos(l),B=sin(l),pt=point(V(p,V(mul(m,r*rad*A),mul(v,r*rad*ratio*B)))),n=norm(V(V(mul(m,dz*A),mul(v,dz*B/ratio)),mul(u,-dr)))
    pt.push(.61+.47*Math.max(0,dot(n,light))+.08*dot(n,U)+.08*Math.pow(1-Math.abs(dot(F,n)),3));ring.push(pt)
   }
   if(last)for(let i=0;i<N;i++){let j=(i+1)%N;tri(last[i],last[j],ring[j],col);tri(last[i],ring[i],ring[j],col)}
   last=ring
  }
 }
 const rod=(a,b,r,col=metal)=>form(a,b,r,col,[[0,0],[0,.94],[.035,1],[.965,1],[1,.94],[1,0]]),ball=(a,r,col,ratio=1,len=r,axis=Y)=>form(V(a,mul(axis,-len)),V(a,mul(axis,len)),r,col,[[0,0],[.065,.5],[.25,.87],[.5,1],[.75,.87],[.935,.5],[1,0]],ratio),limb=(a,b,r,col)=>form(a,b,r,col,[[-.09,0],[-.035,.72],[.12,.95],[.34,1],[.69,.79],[.97,.60],[1.05,.45],[1.09,0]])
 function db(H,A){rod(V(H,mul(A,-.17)),V(H,mul(A,.17)),.018);for(let k of [-1,1]){rod(V(H,mul(A,k*.078)),V(H,mul(A,k*.152)),.091,weight);rod(V(H,mul(A,k*.152)),V(H,mul(A,k*.16)),.054,orange)}}
 const f=(1-cos(t*2*PI))/2
 let O=[0,1,0],lean=0,hp=.118,up=Y,face=Z,tilt=0,arm=0,fly=0,feet=0
 function flex(q){let shank=.43*q,thigh=1.51*q+.04;O=[0,.09+.45*cos(shank)+.46*cos(thigh),.45*sin(shank)-.46*sin(thigh)];lean=.54*q}
 if(id=='squat')flex(f)
 if(id=='air')flex(.55*f)
 if(id=='chair'){
  flex(.92*(1-f));lean=.08+.46*sin(PI*f)
  for(let i=-5;i<=5;i++)rod([-.24,.414,-.35+i*.035],[.24,.414,-.35+i*.035],.026,weight)
  for(let k of [-1,1])for(let z of [-.49,-.22])rod([k*.2,0,z],[k*.2,.41,z],.025)
 }
 if(id=='floor'){lean=1.216+.34*f;O=[0,.21+.91*cos(lean),-1.10+.91*sin(lean)]}
 if(id=='bridge'){lean=-PI/2-.55*f;O=[0,.135+.57*sin(.55*f),-.51+.57*cos(.55*f)]}
 if(id=='jump'){
  let q=0
  if(t<.26){q=.72*(1-cos(PI*t/.26))/2;arm=-q*1.3}
  else if(t<.43){let u=(t-.26)/.17;q=.72*(1-u*u);arm=-.936+3.86*u*u;feet=.085*u*u*u}
  else if(t<.69){let u=(t-.43)/.26;fly=1.48*u*(1-u);feet=.085;arm=2.924+.15*sin(u*PI)-.68*u*u}
  else if(t<.82){let u=(t-.69)/.13;q=.58*(2*u-u*u);feet=.085*(1-u)**3;arm=2.244-1.54*u}
  else{let u=(t-.82)/.18;q=.58*(1+cos(PI*u))/2;arm=.704*q/.58}
  flex(q);O[1]+=fly+feet
 }
 if(id=='calf'){feet=.105*f;O[1]+=feet}
 if(id=='rdl'){lean=1.16*f;O=[0,1-.15*f,-.313*f]}
 if(id=='split'){O=[0,.92-.35*f,.008+.025*f];lean=.12+.08*f}
 if(id=='pull'){O=[0,1.20+.641*f,-.065-.204*f];lean=.06+.13*f;rod([-.75,2.447,0],[.75,2.447,0],.023,ink)}
 if(id=='bench'){
  O=[0,.535,.14];lean=-PI/2
  for(let i=-3;i<=3;i++)rod([i*.036,.392,-.94],[i*.036,.392,.28],.049,weight)
  for(let z of [-.75,.19]){rod([0,.04,z],[0,.38,z],.041);rod([-.27,.04,z],[.27,.04,z],.04,ink)}
 }
 if(id=='row'){O=[0,.51,0];rod([-.21,.38,0],[.21,.38,0],.055,ink);rod([0,.02,0],[0,.36,0],.052);rod([0,.04,-.25],[0,.04,1.47],.045);rod([0,.04,1.42],[0,.57,1.42],.047,weight);rod([-.14,.49,1.42],[.14,.49,1.42],.065,orange)}
 if(id=='push'){lean=.12;rod([0,0,.79],[0,2.02,.79],.035,weight);rod([-.1,1.98,.75],[.1,1.98,.75],.068,orange)}
 if(id=='plank'){lean=1.33;O=[0,.386+.007*sin(t*PI*2),-.22]}
 up=[0,cos(lean),sin(lean)];face=[0,-sin(lean),cos(lean)]
 let S=V(O,mul(up,.57)),head=V(V(S,mul(up,.206)),mul(face,.022)),ch=V(S,mul(face,.05))
 if(id=='bench'){let H=[0,1.182-.514*f,-.426+.154*f];rod(V(H,[-1.02,0,0]),V(H,[1.02,0,0]),.018);for(let k of [-1,1]){rod(V(H,[k*.64,0,0]),V(H,[k*.72,0,0]),.21,weight);rod(V(H,[k*.72,0,0]),V(H,[k*.74,0,0]),.13,orange)}}
 if(id=='squat'){let G=V(V(S,mul(up,-.13)),mul(face,.24));db(G,up)}
 form(O,S,.224,topc,[[-.02,.68],[.2,.65],[.45,.74],[.75,.95],[.93,1],[1,.91],[1.06,.55],[1.09,.3]],.60)
 ball(O,.171,ink,.72,.137,up)
 rod(S,head,.073,skin)
 ball(head,.098,skin,1.12,.134,up);ball(V(V(head,mul(up,.068)),mul(face,-.019)),.102,hair,1.13,.083,up)
 ball(V(head,mul(face,.109)),.015,skin,1,.019,up)
 for(let k of [-1,1]){
  let hip=V(O,[k*hp,0,0]),A=[k*.15,.09+fly+feet,0],K,sh=V(S,[k*.212,0,0]),E,H,footAngle=Math.asin(feet/.205)
  if(id=='squat'||id=='jump')A[0]=k*.194
  if(id=='rdl')A[0]=k*.13
  if(id=='split'){A=[k*.13,k>0?.09:.23,k>0?.327:-.558];footAngle=k>0?0:.92}
  if(id=='pull'){A=V(hip,[0,-.858,-.15]);footAngle=.49}
  if(id=='bench')A=[k*.29,.09,.58]
  if(id=='row'){A=[k*.135,.165,.785];footAngle=-.75;rod([k*.135,.07,.76],[k*.135,.31,.90],.047,weight)}
  if(id=='plank'){A=[k*.13,.2,-1.10];footAngle=1.26}
  if(id=='floor'){A=[k*.13,.21,-1.1];footAngle=1.28;H=[k*.29,.064,.30];E=joint(sh,H,[k*.58,0,-1])}
  if(id=='bridge'){A=[k*.15,.09,.58];E=V(sh,[k*.06,-.068,.31]);H=V(E,[k*.025,0,.33])}
  if(id=='air'||id=='chair'){E=V(sh,[k*.015,-.01,.33]);H=V(E,[0,.02,.33])}
  K=joint(hip,A,[k*(id=='squat'?.44:.09),id=='bench'||id=='row'||id=='bridge'?1:0,id=='plank'?-.28:1],.46,.45)
  if(id=='floor'||id=='plank')K=mix(hip,A,.51)
  limb(hip,K,.109,skin);ball(K,.069,skin);limb(K,A,.076,skin)
  form(hip,K,.117,ink,[[-.12,0],[-.05,.97],[.32,1],[.61,.85],[.62,0]])
  rod(mix(K,A,.67),A,.045,white)
  let fwd=[0,-sin(footAngle),cos(footAngle)],n=[0,cos(footAngle),sin(footAngle)],heel=V(A,mul(n,-.032)),toe=V(heel,mul(fwd,.19))
  form(heel,toe,.065,shoe,[[-.29,0],[-.22,.85],[.26,1],[.87,.90],[1.16,.64],[1.23,0]],.88)
  rod(V(heel,mul(n,-.037)),V(toe,mul(n,-.037)),.029,orange)
  if(id=='squat'){H=V(V(V(S,mul(up,-.06)),mul(face,.24)),[k*.085,0,0]);E=V(V(sh,mul(up,-.319)),mul(face,.078))}
  if(id=='jump'){E=V(sh,[k*.038,-.335*cos(arm),.335*sin(arm)]);H=V(E,[k*.02,-.334*cos(arm+.14),.334*sin(arm+.14)])}
  if(id=='bench'){H=[k*.415,1.182-.514*f,-.426+.154*f];E=joint(sh,H,[k*.56,-1,.58],.34,.33)}
  if(id=='pull'){H=[k*.314,2.447,0];E=joint(sh,H,[k*.49,-1,-.3])}
  if(['calf','rdl','curl'].includes(id)){E=V(sh,[k*.066,-.33,.012]);let a=id=='curl'?.08+2.26*f:.035;H=V(E,[k*.01,-.33*cos(a),.33*sin(a)]);if(id!='calf')db(H,id=='curl'?X:Z)}
  if(id=='split'){H=V(O,[k*.19,.08,.068]);E=joint(sh,H,[k*.39,0,-1])}
  if(id=='row'){H=[k*.122,.89,.616-.432*f];E=joint(sh,H,[k*.42,-.71,-1]);rod(V(H,[0,-.075,0]),V(H,[0,.075,0]),.025,ink);rod(H,[0,.89,H[2]+.074],.015);if(k==1)rod([0,.89,H[2]+.074],[0,.5,1.42],.009,ink)}
  if(id=='raise'){let a=.12+1.43*f;E=V(sh,[k*.328*sin(a),-.33*cos(a),.075]);H=V(E,[k*.31*sin(a),-.31*cos(a),.122]);db(H,Z)}
  if(id=='push'){E=V(sh,[-k*.035,-.33,.03]);let a=1.79-1.69*f;H=V(E,[0,-.33*cos(a),.33*sin(a)]);if(k==1){rod([-.242,H[1],H[2]],[.242,H[1],H[2]],.021,ink);rod([0,H[1],H[2]],[0,1.98,.75],.009,weight)}}
  if(id=='plank'){E=[k*.217,.059,sh[2]];H=V(E,[-k*.035,0,.325])}
  ball(sh,.091,topc);limb(sh,E,.072,skin);ball(E,.05,skin);limb(E,H,.058,skin);ball(H,.054,skin,1.06,.061)
 }
 c.putImageData(im,0,0);c.globalCompositeOperation='destination-over'
 let p=point([0,0,0]);c.fillStyle='#dce6e9';c.beginPath();c.ellipse(p[0],p[1],s*.66,s*.084,0,0,2*PI);c.fill();c.fillStyle='#f2f6f7';c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'
}
export {draw,cams}
