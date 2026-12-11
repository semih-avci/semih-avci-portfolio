// Orthographic projection. Coordinates are geographic, routes are illustrative.
(() => {
  const globe = document.querySelector('#earth');
  if (!globe) return;
  const ctx = globe.getContext('2d'), pi = Math.PI, rad = pi / 180;
  const {sin, cos, sqrt, abs, max, min, pow, hypot} = Math;
  const motion = document.querySelector('#motion');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let stopped = media.matches, visible = true, frame, last = 0, time = 0;
  let lon = 14*rad, lat = 24*rad, speed=0, tilt=0, dx=0, dy=0, drag;
  let size, r, shell, lights, dots = [], loaded=false, lastMove=0;
  let seed = 169;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const clamp = (x,l,h) => min(h,max(l,x));
  const xyz = (lng,lat) => [sin(lng)*cos(lat),sin(lat),cos(lng)*cos(lat)];
  const image = new Image();
  image.onload=()=>{
    const mask = document.createElement('canvas'), w=mask.width=image.width, h=mask.height=image.height;
    const c=mask.getContext('2d',{willReadFrequently:true});
    c.drawImage(image,0,0);
    const data=c.getImageData(0,0,w,h).data;
    // Equal spacing along each parallel, with finer detail near the coast.
    for(let i=1;i<247;i++){
      const a=pi*(.5-i/247), n=Math.round(494*cos(a));
      for(let j=0;j<n;j++){
        const u=(j+.5*(i%2))/n, v=i/247;
        const p=4*(Math.floor(u*w)+w*Math.floor(v*h));
        if(!data[p]) continue;
        const edge=!data[p+12] || !data[p-12] || !data[p+12*w] || !data[p-12*w];
        dots.push([...xyz(2*pi*(u-.5),a),edge?1.2:.32+.66*rand()]);
      }
    }
    loaded=true; restart();
  };
  image.src='assets/land.png';
  const cities = [[3.09,45.78],[-74,40.7],[-122,37.8],[-46,-23.5],[-3,5.4],[31,30],[29,41],[55,25],[77,28],[104,1],[140,36],[116,40],[18,-34],[37,56],[-21,64],[-99,19],[151,-34],[-1,51],[37,-1],[-69,-12],[10,60],[121,14],[10,36],[-17,15],[67,65]];
  const hubs=cities.map(([x,y])=>xyz(x*rad,y*rad));
  function path(a,b,h){
    const from=hubs[a], to=hubs[b], angle=Math.acos(from.reduce((s,n,i)=>s+n*to[i],0));
    return Array.from({length:91},(_,i)=>{
      const t=i/90,m=(1+h*sin(t*pi))/sin(angle);
      return from.map((x,j)=>m*(x*sin(angle*(1-t))+to[j]*sin(angle*t)));
    });
  }
  const lines=[[0,1,.33],[0,3,.32],[0,7,.21],[0,11,.34],[0,4,.19],[0,14,.12],[0,13,.18],[0,22,.085],[17,2,.41],[1,15,.17],[1,3,.25],[3,12,.29],[3,23,.17],[4,12,.22],[4,5,.18],[5,7,.13],[5,18,.16],[6,8,.21],[7,9,.25],[8,11,.15],[8,18,.31],[9,16,.22],[9,10,.23],[2,10,.36],[15,19,.23],[13,10,.33],[13,20,.14],[14,1,.16],[12,18,.14],[23,22,.125],[20,24,.23],[21,16,.18]].map(([a,b,h],i)=>({points:path(a,b,h),phase:rand(),period:3+rand()*3,prime:i<8}));
  const dust=Array.from({length:1200},()=>[rand()*2*pi,.98+rand()**2*.53,rand(),rand()]);
  const orbits=[[1.41,.32,-.36],[1.27,.52,.62],[1.21,.23,-1.08]].map(([radius,aspect,angle])=>
    Array.from({length:361},(_,i)=>{
      const a=i*rad,x=cos(a)*radius,y=sin(a)*radius*aspect;
      return [x*cos(angle)-y*sin(angle),y*cos(angle)+x*sin(angle),sin(a)*radius*sqrt(1-aspect*aspect)];
    }));
  function texture(n){
    const c=document.createElement('canvas');c.width=c.height=n;return c;
  }
  function gradient(c,x,y,inner,outer,stops){
    const g=c.createRadialGradient(x,y,inner,x,y,outer);
    for(const [p,col] of stops)g.addColorStop(p,col);
    c.fillStyle=g;c.fillRect(0,0,c.canvas.width,c.canvas.height);
  }
  function resize(){
    size=globe.width=globe.height=Math.min(1900,Math.round(globe.clientWidth*min(devicePixelRatio*1.25,2)));
    if(!size) return;
    r=size*.337;
    shell=texture(size);
    const c=shell.getContext('2d'), o=size/2;
    gradient(c,o,o,r*.99,r*1.49,[[0,'#31ddd6a8'],[.04,'#16dfff55'],[.15,'#1197b132'],[.46,'#0076a215'],[1,'#00567200']]);
    c.save();c.beginPath();c.arc(o,o,r,0,2*pi);c.clip();
    gradient(c,o,o,0,r,[[0,'#06212b'],[.63,'#062735'],[.87,'#094150'],[.96,'#107788'],[.994,'#41e6e9'],[1,'#cbffff']]);
    gradient(c,o+.39*r,o+.72*r,0,r*1.62,[[0,'#020916f7'],[.56,'#03111f93'],[1,'#0b283100']]);
    gradient(c,o-.56*r,o-.84*r,0,r*.98,[[0,'#93fffc99'],[.2,'#21e9fb39'],[1,'#0f829900']]);
    c.restore();
    lights=texture(96);
    gradient(lights.getContext('2d'),48,48,0,48,[[0,'#ffffff'],[.065,'#dcffff'],[.15,'#4cfff9bf'],[.35,'#0bdadf55'],[1,'#02baff00']]);
    restart();
  }
  function glow(x,y,w,alpha=1){
    ctx.globalAlpha=alpha;ctx.drawImage(lights,x-w,y-w,w*2,w*2);
  }
  function curve(points,progress,prime,orbit=false){
    ctx.lineWidth=r*(orbit?.0022:prime?.0034:.0024);
    ctx.strokeStyle=orbit?'#86efff55':prime?'#67faffc4':'#4deaff7d';
    ctx.beginPath();
    let pen=false;
    const current=Math.floor(progress*(points.length-1));
    for(let i=0;i<points.length;i++){
      const [x,y,z]=points[i];
      if(z<0 && x*x+y*y<r*r){pen=false;continue}
      if(!pen)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      pen=true;
    }
    ctx.stroke();
    for(let i=max(1,current-(orbit?25:13));i<=current;i++){
      const [x,y,z]=points[i],p=points[i-1];
      if(z<0 && x*x+y*y<r*r)continue;
      ctx.globalAlpha=pow(1-(current-i)/(orbit?26:14),2)*.92;
      ctx.strokeStyle='#c1ffff';ctx.lineWidth=r*.0044;ctx.beginPath();ctx.moveTo(...p.slice(0,2));ctx.lineTo(x,y);ctx.stroke();
      if(i===current)glow(x,y,r*(orbit?.058:.036));
    }
    ctx.globalAlpha=1;
  }
  function render(){
    if(!size)return;
    const A=lon+dx*.06,B=lat+dy*.06, sa=sin(A),ca=cos(A),sb=sin(B),cb=cos(B),roll=-.20+tilt,sr=sin(roll),cr=cos(roll);
    const xx=(ca*cr-sa*sb*sr)*r,xy=cb*sr*r,xz=(-sa*cr-ca*sb*sr)*r;
    const yx=(ca*sr+sa*sb*cr)*r,yy=-cb*cr*r,yz=(-sa*sr+ca*sb*cr)*r;
    function project([x,y,z]){return [x*xx+y*xy+z*xz,x*yx+y*yy+z*yz,(x*sa+z*ca)*cb+y*sb]}
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,size,size);
    ctx.drawImage(shell,0,0);
    ctx.translate(size/2,size/2);
    ctx.globalCompositeOperation='lighter';
    ctx.fillStyle='#78faff';
    for(const [a,d,s,b] of dust){
      const theta=a+time*(.008+b*.024),x=cos(theta)*d*r,y=sin(theta)*d*r;
      ctx.globalAlpha=s*(.4+.22*sin(a*13+time*1.3))*(1.5-d)*2;
      ctx.fillRect(x,y,r*.006*b,r*.006*b);
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle='#42ddeb26';ctx.lineWidth=max(.65,r*.0019);
    ctx.beginPath();
    for(let j=0;j<24;j++){
      let pen=false;
      for(let i=0;i<=120;i++){
        const [x,y,z]=project(j<15?xyz(i*3*rad,(j-7)*12*rad):xyz(j*20*rad,(i*3-90)*rad));
        if(z<0){pen=false;continue}
        if(pen)ctx.lineTo(x,y);else ctx.moveTo(x,y);
        pen=true;
      }
    }
    ctx.stroke();
    ctx.fillStyle='#56e9ff';
    for(let i=0;i<dots.length;i++){
      const p=dots[i],X=p[0],Y=p[1],Z=p[2],z=(X*sa+Z*ca)*cb+Y*sb;
      if(z<=0)continue;
      const x=X*xx+Y*xy+Z*xz,y=X*yx+Y*yy+Z*yz;
      const b=p[3],w=r*(.0034+.0043*b)*(.7+.3*z);
      ctx.globalAlpha=min(1,(.78-.41*y/r-.19*x/r)*b)*min(1,z*5);
      ctx.fillRect(x-w*.5,y-w*.5,w,w);
    }
    ctx.globalAlpha=1;
    for(const line of lines)curve(line.points.map(project),(time/line.period+line.phase)%1,line.prime);
    orbits.forEach((ring,i)=>{
      const a=dx*.1+.06*sin(time*.27+i),c=cos(a),s=sin(a);
      curve(ring.map(([x,y,z])=>[r*(x*c-y*s),r*(x*s+y*c),z]),(.07+i*.29+time/(10+3*i))%1,false,true);
    });
    hubs.forEach((p,i)=>{
      const [x,y,z]=project(p);
      if(z<=0)return;
      const b=.75+.21*sin(time*2.7+i);
      glow(x,y,r*(i?.085:.165),b);glow(x,y,r*(i?.037:.07));
      ctx.globalAlpha=1;ctx.beginPath();ctx.arc(x,y,r*(i?.008:.015),0,pi*2);ctx.fillStyle='#edffff';ctx.fill();
      if(i%3===0){
        const k=(time*.48+i*.34)%1;ctx.globalAlpha=(1-k)*.85;ctx.strokeStyle='#77fcff';ctx.lineWidth=r*.003;
        ctx.beginPath();ctx.arc(x,y,r*(.012+k*(i?.05:.11)),0,pi*2);ctx.stroke();
      }
    });
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  }
  function tick(now){
    const dt=min(.05,(now-last)/1000);last=now;
    if(!stopped){
      time+=dt;
      if(!drag){speed*=Math.exp(-dt*3.4);lon+=dt*(speed+.022);tilt=.03*sin(time*.45)}
    }
    render();
    frame=(!stopped&&visible&&!document.hidden)?requestAnimationFrame(tick):0;
  }
  function restart(){if(!frame&&visible&&size&&loaded)frame=requestAnimationFrame(tick)}
  globe.addEventListener('pointerdown',e=>{
    drag=[e.clientX,e.clientY];lastMove=e.timeStamp;globe.setPointerCapture(e.pointerId);
  });
  globe.addEventListener('pointermove',e=>{
    if(drag){
      const v=(drag[0]-e.clientX)*4/globe.clientWidth;
      lon+=v;lat=clamp(lat+(e.clientY-drag[1])*3/globe.clientWidth,-1.3,1.3);
      speed=clamp(1000*v/max(12,e.timeStamp-lastMove),-3,3);
      lastMove=e.timeStamp;drag=[e.clientX,e.clientY];restart();
    }else if(!stopped){dx=e.offsetX/globe.clientWidth-.5;dy=e.offsetY/globe.clientHeight-.5}
  });
  globe.addEventListener('lostpointercapture',()=>{drag=null});
  globe.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();lon+=e.key==='ArrowRight'?.2:e.key==='ArrowLeft'?-.2:0;
    lat=clamp(lat+(e.key==='ArrowUp'?.15:e.key==='ArrowDown'?-.15:0),-1.3,1.3);restart();
  });
  function pause(value){
    stopped=value;
    motion.setAttribute('aria-label',value?'Animer le globe':'Mettre en pause');
    motion.title=motion.getAttribute('aria-label');
    document.body.classList.toggle('paused',value);restart();
  }
  motion.addEventListener('click',()=>pause(!stopped));media.addEventListener('change',()=>pause(media.matches));
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;restart()}).observe(globe);
  document.addEventListener('visibilitychange',restart);
  new ResizeObserver(resize).observe(globe);
  pause(stopped);
})();
