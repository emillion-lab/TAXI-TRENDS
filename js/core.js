(function(){
'use strict';
var App=window.App={tabs:{}};
var NS='http://www.w3.org/2000/svg';
var MON=['яну','фев','мар','апр','май','юни','юли','авг','сеп','окт','ное','дек'];
function dayN(id){return Date.UTC(+id.slice(0,4),+id.slice(5,7)-1,+id.slice(8,10))/864e5;}
function grp(n){return String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g,' ');}

App.MON=MON;
App.dayN=dayN;
App.fd=function(id){return id.slice(8,10)+'.'+id.slice(5,7)+'.'+id.slice(0,4);};
App.fs=function(id){return id.slice(8,10)+'.'+id.slice(5,7);};
App.num=function(n){return (n<0?'−':'')+grp(n);};
App.sg=function(n){return (Math.round(n)>0?'+':Math.round(n)<0?'−':'±')+grp(n);};
App.dark=function(){return matchMedia('(prefers-color-scheme: dark)').matches;};
App.pal=function(){return App.dark()?['#338ced','#e76624','#00a888','#d28e05','#e24d8b','#0aac23','#9887ef','#eb6263']:['#257de0','#f47230','#00b894','#f2a600','#ee7fac','#008a17','#6a4ce2','#ec4647'];};
App.clean=function(n){return String(n).replace(/''/g,"'");};
App.short=function(n,max){
  max=max||15;
  n=App.clean(n).replace(/\s+(ЕООД|ООД|АД|ЕТ|ДЗЗД)$/,'').trim();
  return n.length>max?n.slice(0,max-1)+'…':n;
};
App.el=function(t,a,p){
  var e=document.createElementNS(NS,t);
  if(a)for(var k in a)e.setAttribute(k,a[k]);
  if(p)p.appendChild(e);
  return e;
};
App.d=function(tag,cls,txt,p){
  var e=document.createElement(tag);
  if(cls)e.className=cls;
  if(txt!=null)e.textContent=txt;
  if(p)p.appendChild(e);
  return e;
};

App.tip={
  show:function(evt,title,rows){
    var t=document.getElementById('tip');
    t.innerHTML='';
    if(title)App.d('div','tt',title,t);
    rows.forEach(function(r){
      var d=App.d('div','tr',null,t);
      if(r.c){var i=App.d('i',null,null,d);i.style.background=r.c;}
      App.d('span',null,r.t,d);
    });
    t.style.display='block';
    var w=t.offsetWidth,h=t.offsetHeight,x=evt.clientX+12,y=evt.clientY-h-10;
    if(x+w>innerWidth-6)x=evt.clientX-w-12;
    if(x<6)x=6;
    if(y<6)y=evt.clientY+16;
    t.style.left=x+'px';t.style.top=y+'px';
  },
  hide:function(){document.getElementById('tip').style.display='none';}
};

App.watch=function(host,draw){
  if(host._ro)host._ro.disconnect();
  var w=-1;
  var ro=new ResizeObserver(function(){
    var x=Math.floor(host.clientWidth);
    if(x&&x!==w){w=x;draw();}
  });
  ro.observe(host);
  host._ro=ro;
  draw();
};

App.load=async function(){
  function g(u){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(u+' → '+r.status);return r;});}
  var res=await Promise.all([g('data/meta.json').then(function(r){return r.json();}),g('data/plates.json').then(function(r){return r.json();}),g('data/matrix.bin').then(function(r){return r.arrayBuffer();})]);
  var meta=res[0],pl=res[1],buf=res[2];
  App.meta=meta;
  App.ids=meta.snapshots.map(function(s){return s.id;});
  App.S=App.ids.length;
  App.ops=meta.operators.map(function(o){return o.n;});
  App.O=App.ops.length;
  App.plates=pl.p;App.models=pl.m;App.P=pl.p.length;
  App.M=new Uint16Array(buf);
  if(App.M.length!==App.P*App.S)throw new Error('размерът на matrix.bin не съвпада');
  var S=App.S,O=App.O,M=App.M,reg=new Int32Array(O*S),val=new Int32Array(O*S);
  for(var p=0;p<App.P;p++){
    var b=p*S;
    for(var s=0;s<S;s++){
      var c=M[b+s];
      if(c){var o=(c>>1)-1;reg[o*S+s]++;if(c&1)val[o*S+s]++;}
    }
  }
  App.reg=reg;App.val=val;
  App.at=function(o,m,s){return (m==='reg'?reg:val)[o*S+s];};
  App.ser=function(o,m){var r=new Array(S);for(var s=0;s<S;s++)r[s]=App.at(o,m,s);return r;};
  App.tot=function(m){var r=new Array(S).fill(0);for(var o=0;o<O;o++)for(var s=0;s<S;s++)r[s]+=App.at(o,m,s);return r;};
  App.rank=function(m,s){
    var a=[];
    for(var o=0;o<O;o++)if(App.at(o,'reg',s)>0)a.push(o);
    return a.sort(function(x,y){return App.at(y,m,s)-App.at(x,m,s)||x-y;});
  };
  App.opAt=function(p,s){var c=M[p*S+s];return c?(c>>1)-1:-1;};
};

App.cs=function(){
  return App.compState||(App.compState={m:'val',a:0,b:App.S-1,sel:App.rank('val',App.S-1).slice(0,5),colors:new Map()});
};

function nice(lo,hi,n){
  if(hi<=lo)hi=lo+1;
  var raw=(hi-lo)/n,p=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/p;
  var step=(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p;
  var a=Math.floor(lo/step+1e-9)*step,b=Math.ceil(hi/step-1e-9)*step,t=[];
  for(var v=a;v<=b+step/2;v+=step)t.push(Math.round(v*1e6)/1e6);
  return {lo:a,hi:b,t:t};
}
App.nice=nice;

function axes(svg,W,H,m,sc,fmt,zero){
  var dark=App.dark(),grid=dark?'#303030':'#e7e7e7',axis=dark?'#474747':'#c2c2c2';
  var py=function(v){return H-m.b-((v-sc.lo)/((sc.hi-sc.lo)||1))*(H-m.t-m.b);};
  sc.t.forEach(function(v){
    var y=py(v);
    App.el('line',{x1:m.l,x2:W-m.r,y1:y,y2:y,stroke:(v===0&&zero)?axis:grid,'stroke-width':1},svg);
    var tx=App.el('text',{x:m.l-6,y:y+4,'text-anchor':'end','font-size':11},svg);
    tx.style.fill='var(--fg2)';tx.textContent=fmt(v);
  });
  return {py:py,grid:grid,axis:axis};
}

App.lineChart=function(host,cfg){
  App.watch(host,function(){
    var W0=Math.floor(host.clientWidth);
    if(!W0)return;
    host.innerHTML='';
    var W=Math.max(260,W0),H=cfg.h||220,m={l:cfg.ml||48,r:14,t:12,b:26};
    if(cfg.series.length>1){
      var lg=App.d('div','lg',null,host);
      cfg.series.forEach(function(s){
        var i=App.d('span',null,null,lg),sw=App.d('i',null,null,i);
        sw.style.borderTopColor=s.color;sw.style.borderTopStyle=s.dash?'dotted':'solid';
        App.d('b',null,s.name,i);
      });
    }
    var svg=App.el('svg',{width:W,height:H,viewBox:'0 0 '+W+' '+H,role:'img','aria-label':cfg.label||''},host);
    svg.style.display='block';svg.style.touchAction='pan-y';
    var xs=cfg.x.map(App.dayN),x0=xs[0],x1=xs[xs.length-1];
    var px=function(d){return m.l+((d-x0)/((x1-x0)||1))*(W-m.l-m.r);};
    var lo=Infinity,hi=-Infinity;
    cfg.series.forEach(function(s){s.v.forEach(function(v){if(v==null)return;if(v<lo)lo=v;if(v>hi)hi=v;});});
    if(!isFinite(lo)){lo=0;hi=1;}
    var zero=cfg.zero!==false;
    if(zero)lo=Math.min(0,lo);
    var fmt=cfg.fmt||App.num;
    var sc=nice(lo,hi,4),ax=axes(svg,W,H,m,sc,fmt,zero),py=ax.py;
    var ticks=[],y=new Date(x0*864e5).getUTCFullYear(),mo=new Date(x0*864e5).getUTCMonth();
    for(;;){var t=Date.UTC(y,mo,1)/864e5;if(t>x1)break;if(t>=x0)ticks.push([t,MON[mo]]);mo++;if(mo>11){mo=0;y++;}}
    if(ticks.length<2){ticks=[x0,x1].map(function(t){return [t,App.fs(new Date(t*864e5).toISOString().slice(0,10))];});}
    var lastX=-99;
    ticks.forEach(function(tk){
      var x=px(tk[0]);
      if(x-lastX<28||x>W-m.r+4)return;
      lastX=x;
      var tx=App.el('text',{x:x,y:H-8,'text-anchor':'middle','font-size':11},svg);
      tx.style.fill='var(--fg2)';tx.textContent=tk[1];
    });
    cfg.series.forEach(function(s){
      var d='',last=-1;
      s.v.forEach(function(v,i){if(v==null)return;d+=(d?'L':'M')+px(xs[i]).toFixed(1)+' '+py(v).toFixed(1);last=i;});
      var p=App.el('path',{d:d,fill:'none',stroke:s.color,'stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round'},svg);
      if(s.dash)p.setAttribute('stroke-dasharray','0.1 5');
      if(!s.dash&&s.v.length<=40)s.v.forEach(function(v,i){if(v!=null)App.el('circle',{cx:px(xs[i]),cy:py(v),r:2.5,fill:s.color},svg);});
      if(last>=0){var c=App.el('circle',{cx:px(xs[last]),cy:py(s.v[last]),r:4.5,fill:s.color,'stroke-width':2},svg);c.style.stroke='var(--surf)';}
    });
    var cross=App.el('line',{y1:m.t,y2:H-m.b,stroke:ax.axis,'stroke-width':1,visibility:'hidden'},svg);
    var hov=cfg.series.map(function(s){var c=App.el('circle',{r:5,fill:s.color,visibility:'hidden','stroke-width':2},svg);c.style.stroke='var(--surf)';return c;});
    var ov=App.el('rect',{x:m.l,y:0,width:W-m.l-m.r,height:H,fill:'transparent'},svg);
    function idx(e){var r=svg.getBoundingClientRect(),x=e.clientX-r.left,b=0,bd=1e9;xs.forEach(function(t,i){var d=Math.abs(px(t)-x);if(d<bd){bd=d;b=i;}});return b;}
    function show(e){
      var i=idx(e),x=px(xs[i]),rows=[];
      cross.setAttribute('x1',x);cross.setAttribute('x2',x);cross.setAttribute('visibility','visible');
      cfg.series.forEach(function(s,k){
        var v=s.v[i];
        if(v==null){hov[k].setAttribute('visibility','hidden');return;}
        hov[k].setAttribute('cx',x);hov[k].setAttribute('cy',py(v));hov[k].setAttribute('visibility','visible');
        rows.push({c:s.color,t:s.name+': '+fmt(v)});
      });
      App.tip.show(e,App.fd(cfg.x[i]),rows);
    }
    function hide(){cross.setAttribute('visibility','hidden');hov.forEach(function(c){c.setAttribute('visibility','hidden');});App.tip.hide();}
    ov.addEventListener('pointermove',show);
    ov.addEventListener('pointerdown',show);
    ov.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')hide();});
    ov.addEventListener('pointerup',function(e){if(e.pointerType!=='mouse')setTimeout(hide,2200);});
  });
};

App.barsChart=function(host,cfg){
  App.watch(host,function(){
    var W0=Math.floor(host.clientWidth);
    if(!W0)return;
    host.innerHTML='';
    var W=Math.max(260,W0),H=cfg.h||210,m={l:48,r:12,t:10,b:26},n=cfg.labels.length;
    var lg=App.d('div','lg',null,host),dark=App.dark(),cp=dark?'#338ced':'#257de0',cn=dark?'#eb6263':'#ec4647';
    [[cfg.posName,cp],[cfg.negName,cn]].forEach(function(a){var i=App.d('span',null,null,lg),sw=App.d('i',null,null,i);sw.style.borderTopColor=a[1];App.d('b',null,a[0],i);});
    var svg=App.el('svg',{width:W,height:H,viewBox:'0 0 '+W+' '+H,role:'img','aria-label':cfg.label||''},host);
    svg.style.display='block';svg.style.touchAction='pan-y';
    var hi=Math.max(1,Math.max.apply(null,cfg.pos)),lo=-Math.max(0,Math.max.apply(null,cfg.neg));
    var sc=nice(lo,hi,4),ax=axes(svg,W,H,m,sc,App.num,true),py=ax.py;
    var step=(W-m.l-m.r)/n,bw=Math.max(3,Math.min(16,step*0.62)),every=Math.max(1,Math.ceil(38/step));
    for(var i=0;i<n;i++){
      var x=m.l+step*(i+.5),p=cfg.pos[i],q=cfg.neg[i];
      if(p>0)App.el('rect',{x:x-bw/2,y:py(p),width:bw,height:Math.max(1,py(0)-py(p)),rx:2,fill:cp},svg);
      if(q>0)App.el('rect',{x:x-bw/2,y:py(0),width:bw,height:Math.max(1,py(-q)-py(0)),rx:2,fill:cn},svg);
      if(i%every===0||i===n-1){
        if(i===n-1&&i%every!==0&&(n-1-Math.floor((n-1)/every)*every)<every/2)continue;
        var tx=App.el('text',{x:x,y:H-8,'text-anchor':'middle','font-size':11},svg);
        tx.style.fill='var(--fg2)';tx.textContent=App.fs(cfg.labels[i]);
      }
    }
    var cross=App.el('rect',{y:m.t,height:H-m.t-m.b,width:step,fill:'var(--fg2)','fill-opacity':0.08,visibility:'hidden'},svg);
    var ov=App.el('rect',{x:m.l,y:0,width:W-m.l-m.r,height:H,fill:'transparent'},svg);
    function idx(e){var r=svg.getBoundingClientRect();return Math.max(0,Math.min(n-1,Math.floor((e.clientX-r.left-m.l)/step)));}
    function show(e){var i=idx(e),t=cfg.tip(i);cross.setAttribute('x',m.l+step*i);cross.setAttribute('visibility','visible');App.tip.show(e,t.title,t.rows);}
    function hide(){cross.setAttribute('visibility','hidden');App.tip.hide();}
    ov.addEventListener('pointermove',show);
    ov.addEventListener('pointerdown',show);
    ov.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')hide();});
    ov.addEventListener('pointerup',function(e){if(e.pointerType!=='mouse')setTimeout(hide,2200);});
  });
};
})();
