(function(){
'use strict';
App.tabs.flows=function(root){
  var ids=App.ids,S=App.S,M=App.M;
  var i0=ids.indexOf('2026-09-01');
  var st={a:i0>=0?i0:0,b:S-1,n:6,sel:null};
  var data=null,hover=null;

  var ctl=App.d('div','ctl',null,root);
  function mkSel(label){var l=App.d('label',null,label,ctl),s=App.d('select',null,null,l);ids.forEach(function(id){var o=App.d('option',null,App.fd(id),s);o.value=id;});return s;}
  var selA=mkSel('От'),selB=mkSel('До');
  var lab=App.d('label',null,'Компании',ctl),seg=App.d('div','seg',null,lab),nb={};
  [5,6,7].forEach(function(n){var b=App.d('button',null,String(n),seg);b.onclick=function(){st.n=n;st.sel=null;refresh();};nb[n]=b;});
  var pre=App.d('div','ctl',null,root);
  function preset(txt,fn){
    var b=App.d('button',null,txt,pre);
    b.style.cssText='font:inherit;font-size:13px;border:1px solid var(--line);background:none;color:var(--fg);border-radius:8px;padding:6px 10px;cursor:pointer;min-height:36px';
    b.onclick=function(){fn();st.sel=null;refresh();};
  }
  preset('Откакто има данни',function(){st.a=0;st.b=S-1;});
  preset('От 01.09.2026',function(){var i=ids.indexOf('2026-09-01');st.a=i>=0?i:0;st.b=S-1;});
  preset('Последните ~30 дни',function(){
    st.b=S-1;var t=App.dayN(ids[S-1])-30,k=0;
    for(var i=S-2;i>=0;i--){if(App.dayN(ids[i])<=t){k=i;break;}}
    st.a=k;
  });
  selA.onchange=function(){st.a=ids.indexOf(selA.value);if(st.a>=st.b)st.b=Math.min(S-1,st.a+1);if(st.a>=st.b)st.a=st.b-1;st.sel=null;refresh();};
  selB.onchange=function(){st.b=ids.indexOf(selB.value);if(st.b<=st.a)st.a=Math.max(0,st.b-1);if(st.b<=st.a)st.b=st.a+1;st.sel=null;refresh();};

  var summary=App.d('p',null,null,root);
  var host=App.d('div','sk',null,root);
  var rd=App.d('div','rd',null,root);
  var drillBox=App.d('div','drill',null,root);
  var note=App.d('p','note',null,root);

  function compute(){
    var a=st.a,b=st.b,O=App.O,P=App.P;
    var rows=[],cnt=new Int32Array(O),i,p;
    for(p=0;p<P;p++){
      var c0=M[p*S+a],c1=M[p*S+b];
      var A=c0?(c0>>1)-1:-1,B=c1?(c1>>1)-1:-1;
      if(A===B)continue;
      rows.push(p,A,B);
      if(A>=0)cnt[A]++;
      if(B>=0)cnt[B]++;
    }
    var order=[];for(i=0;i<O;i++)if(cnt[i]>0)order.push(i);
    order.sort(function(x,y){return cnt[y]-cnt[x]||x-y;});
    var top=order.slice(0,st.n),g=new Int16Array(O).fill(-1);
    top.forEach(function(o,k){g[o]=k;});
    var pal=App.pal(),dark=App.dark();
    var gray=dark?'#6b6b6b':'#b3b3b3',red=dark?'#eb6263':'#ec4647',neu=dark?'#9c9c9c':'#878787';
    var L=[{key:'new',name:'Нови в регистъра',lab:'Нови',color:neu}],R=[];
    top.forEach(function(o,k){var n={key:k,name:App.short(App.ops[o],16),full:App.clean(App.ops[o]),color:pal[k]};L.push(n);R.push({key:k,name:n.name,full:n.full,color:pal[k]});});
    L.push({key:'oth',name:'Други компании',lab:'Други',color:gray});
    R.push({key:'oth',name:'Други компании',lab:'Други',color:gray});
    R.push({key:'gone',name:'Излезли',lab:'Излезли',color:red});
    var links={},skipped=0,nNew=0,nGone=0,nTr=0;
    for(i=0;i<rows.length;i+=3){
      p=rows[i];var A2=rows[i+1],B2=rows[i+2];
      var l=A2<0?'new':(g[A2]>=0?g[A2]:'oth'),r=B2<0?'gone':(g[B2]>=0?g[B2]:'oth');
      if(A2<0)nNew++;else if(B2<0)nGone++;else nTr++;
      if(l==='oth'&&r==='oth'){skipped++;continue;}
      var k=l+'|'+r;
      if(!links[k])links[k]={l:l,r:r,v:0,rows:[]};
      links[k].v++;links[k].rows.push(p,A2,B2);
    }
    var lk=Object.keys(links).map(function(k){var x=links[k];x.k=k;return x;});
    var lv={},rv={};
    lk.forEach(function(x){lv[x.l]=(lv[x.l]||0)+x.v;rv[x.r]=(rv[x.r]||0)+x.v;});
    L=L.filter(function(n){return lv[n.key];});L.forEach(function(n){n.v=lv[n.key];});
    R=R.filter(function(n){return rv[n.key];});R.forEach(function(n){n.v=rv[n.key];});
    var tot=0;lk.forEach(function(x){tot+=x.v;});
    data={L:L,R:R,links:lk,total:tot,skipped:skipped,nNew:nNew,nGone:nGone,nTr:nTr,top:top};
  }

  function nameOf(side,key){
    var arr=side==='L'?data.L:data.R;
    for(var i=0;i<arr.length;i++)if(arr[i].key===key)return arr[i].full||arr[i].name;
    return String(key);
  }

  function active(){return hover||st.sel;}
  function match(x,sel){
    if(!sel)return true;
    if(sel.t==='link')return x.k===sel.k;
    if(sel.s==='L')return x.l===sel.key;
    return x.r===sel.key;
  }

  var svgRefs=[];
  function paint(){
    var sel=active();
    svgRefs.forEach(function(r){
      var on=match(r.x,sel);
      r.p.setAttribute('fill-opacity',sel?(on?0.78:0.1):0.5);
    });
  }

  function draw(){
    var W0=Math.floor(host.clientWidth);
    if(!W0)return;
    host.innerHTML='';svgRefs=[];
    if(!data.total){App.d('p','err','Между двете снимки няма промени в принадлежността на колите.',host);return;}
    var W=Math.max(300,W0),ML=W<460?104:150,MR=ML,pad=10,gap=10,nw=10,xl=ML,xr=W-MR;
    var maxN=Math.max(data.L.length,data.R.length);
    var baseH=Math.max(300,maxN*42);
    var scale=(baseH-2*pad-gap*(maxN-1))/data.total;
    var tk=function(x){return Math.max(1.5,x.v*scale);};
    var Lx={},Rx={};
    data.L.forEach(function(n,i){n.i=i;Lx[n.key]=n;n.out=[];});
    data.R.forEach(function(n,i){n.i=i;Rx[n.key]=n;n.in=[];});
    data.links.forEach(function(x){x.t=tk(x);Lx[x.l].out.push(x);Rx[x.r].in.push(x);});
    function place(arr,side){
      var y=pad;
      arr.forEach(function(n){
        var s=0;(side==='L'?n.out:n.in).forEach(function(x){s+=side==='L'?x.t:Math.max(x.t,16);});
        n.h=Math.max(6,s);n.y=y;y+=n.h+gap;
      });
      return y-gap+pad;
    }
    var H=Math.max(place(data.L,'L'),place(data.R,'R'));
    data.L.forEach(function(n){var o=n.y;n.out.sort(function(p,q){return Rx[p.r].i-Rx[q.r].i;}).forEach(function(x){x.sy=o;o+=x.t;});});
    data.R.forEach(function(n){var o=n.y;n.in.sort(function(p,q){return Lx[p.l].i-Lx[q.l].i;}).forEach(function(x){var sl=Math.max(x.t,16);x.ty=o+(sl-x.t)/2;o+=sl;});});

    var svg=App.el('svg',{width:W,height:H,viewBox:'0 0 '+W+' '+H,role:'img','aria-label':'Потоци на коли между компаниите'},host);
    svg.style.display='block';
    var x0=xl+nw,x1=xr,xm=(x0+x1)/2;
    data.links.forEach(function(x){
      var d='M'+x0+' '+x.sy+'C'+xm+' '+x.sy+' '+xm+' '+x.ty+' '+x1+' '+x.ty+'L'+x1+' '+(x.ty+x.t)+'C'+xm+' '+(x.ty+x.t)+' '+xm+' '+(x.sy+x.t)+' '+x0+' '+(x.sy+x.t)+'Z';
      var p=App.el('path',{d:d,fill:Lx[x.l].color,'fill-opacity':0.5,'class':'lk'},svg);
      p.style.stroke='var(--surf)';p.setAttribute('stroke-width',0.5);
      p.setAttribute('role','button');
      p.setAttribute('aria-label',nameOf('L',x.l)+' → '+nameOf('R',x.r)+': '+x.v);
      svgRefs.push({p:p,x:x});
      p.addEventListener('pointerenter',function(e){
        if(e.pointerType!=='mouse')return;
        hover={t:'link',k:x.k};paint();readout();
      });
      p.addEventListener('pointermove',function(e){
        if(e.pointerType!=='mouse')return;
        App.tip.show(e,nameOf('L',x.l)+' → '+nameOf('R',x.r),[{t:App.num(x.v)+' коли'}]);
      });
      p.addEventListener('pointerleave',function(e){
        if(e.pointerType!=='mouse')return;
        hover=null;App.tip.hide();paint();readout();
      });
      p.addEventListener('click',function(){
        st.sel=(st.sel&&st.sel.t==='link'&&st.sel.k===x.k)?null:{t:'link',k:x.k};
        paint();readout();drill();
      });
    });

    function nodes(arr,side,xx,anchor,lx){
      arr.forEach(function(n){
        var r=App.el('rect',{x:xx,y:n.y,width:nw,height:n.h,rx:2,fill:n.color,'class':'nd'},svg);
        r.setAttribute('role','button');
        r.setAttribute('aria-label',(n.full||n.name)+': '+n.v);
        var hit=App.el('rect',{x:side==='L'?0:xx-4,y:n.y-3,width:side==='L'?xx+nw+4:W-xx+4,height:n.h+6,fill:'transparent','class':'nd'},svg);
        var tx=App.el('text',{x:lx,y:n.y+n.h/2+4,'text-anchor':anchor,'font-size':11,'pointer-events':'none'},svg);
        tx.style.fill='var(--fg)';
        var cnt=App.num(n.v),mc=Math.max(4,Math.floor((ML-12)/7.3)-cnt.length-1);
        tx.textContent=App.short(n.lab||n.full||n.name,mc)+' '+cnt;
        hit.addEventListener('pointerenter',function(e){if(e.pointerType!=='mouse')return;hover={t:'node',s:side,key:n.key};paint();readout();});
        hit.addEventListener('pointerleave',function(e){if(e.pointerType!=='mouse')return;hover=null;paint();readout();});
        hit.addEventListener('click',function(){
          var s=st.sel;
          st.sel=(s&&s.t==='node'&&s.s===side&&s.key===n.key)?null:{t:'node',s:side,key:n.key};
          paint();readout();drill();
        });
      });
    }
    nodes(data.L,'L',xl,'end',xl-6);
    nodes(data.R,'R',xr,'start',xr+nw+6);

    // етикети с брой върху лентите (десния край има отделен слот на лента)
    var pills=data.links.map(function(x){return {x:x,y:x.ty+x.t/2,t:App.num(x.v)};}).sort(function(p,q){return p.y-q.y;});
    var needH=pills.length?pills[pills.length-1].y+12:0;
    if(needH>H){svg.setAttribute('height',needH);svg.setAttribute('viewBox','0 0 '+W+' '+needH);}
    pills.forEach(function(q){
      var w=9+q.t.length*6.4,cx=x1-4-w/2;
      var g=App.el('g',{'pointer-events':'none'},svg);
      var rc=App.el('rect',{x:cx-w/2,y:q.y-8,width:w,height:16,rx:8,'fill-opacity':0.94,'stroke-width':1},g);
      rc.style.fill='var(--surf)';rc.style.stroke='var(--line)';
      var t=App.el('text',{x:cx,y:q.y+4,'text-anchor':'middle','font-size':11,'font-weight':600},g);
      t.style.fill='var(--fg)';t.textContent=q.t;
    });
    paint();
  }

  function readout(){
    rd.innerHTML='';
    var s=active();
    if(!s){App.d('small',null,'Докосни лента или компания: виждаш колко коли и кои номера.',rd);return;}
    if(s.t==='link'){
      var x=data.links.filter(function(z){return z.k===s.k;})[0];
      if(!x)return;
      App.d('b',null,nameOf('L',x.l)+' → '+nameOf('R',x.r),rd);
      App.d('small',null,App.num(x.v)+' коли',rd);
    }else{
      var arr=data.links.filter(function(z){return match(z,s);}),sum=0;
      arr.forEach(function(z){sum+=z.v;});
      App.d('b',null,nameOf(s.s,s.key),rd);
      App.d('small',null,App.num(sum)+(s.s==='L'?' коли тръгват оттук':' коли пристигат тук')+' · '+arr.length+' потока',rd);
    }
  }

  function drill(){
    drillBox.innerHTML='';
    var s=st.sel;
    if(!s)return;
    var rows=[],withDir=s.t==='node';
    data.links.forEach(function(x){if(match(x,s))rows.push.apply(rows,x.rows);});
    var n=rows.length/3,list=[];
    for(var i=0;i<rows.length;i+=3)list.push([rows[i],rows[i+1],rows[i+2]]);
    list.sort(function(a,b){return App.plates[a[0]]<App.plates[b[0]]?-1:1;});
    var cap=300,t=App.d('table',null,null,drillBox),hd=App.d('tr',null,null,App.d('thead',null,null,t));
    ['Номер','Модел'].concat(withDir?['От → към']:[]).forEach(function(x){var th=App.d('th',null,x,hd);th.style.textAlign='left';});
    var tb=App.d('tbody',null,null,t);
    list.slice(0,cap).forEach(function(q){
      var r=App.d('tr',null,null,tb);
      var c1=App.d('td',null,App.plates[q[0]],r);c1.style.fontWeight='600';
      var c2=App.d('td',null,App.models[q[0]]||'—',r);c2.style.textAlign='left';
      if(withDir){
        var c3=App.d('td',null,(q[1]<0?'нов':App.short(App.ops[q[1]],12))+' → '+(q[2]<0?'излязла':App.short(App.ops[q[2]],12)),r);
        c3.style.textAlign='left';
      }
    });
    if(n>cap)App.d('p','note','Показани са първите '+cap+' от '+App.num(n)+' коли.',drillBox);
  }

  function refresh(){
    selA.value=ids[st.a];selB.value=ids[st.b];
    Object.keys(nb).forEach(function(k){nb[k].setAttribute('aria-pressed',String(+k===st.n));});
    compute();hover=null;
    summary.textContent=App.fd(ids[st.a])+' → '+App.fd(ids[st.b])+': '+App.num(data.nNew+data.nGone+data.nTr)+' промени — '+App.num(data.nNew)+' нови в регистъра, '+App.num(data.nGone)+' излезли, '+App.num(data.nTr)+' сменили компания.';
    note.textContent='Сравняват се само двете избрани снимки. Регистърът отразява смяната на компания със закъснение от 1–2 снимки, затова част от „нови в регистъра" и „излезли" всъщност са прехвърляния, които още не личат.'+(data.skipped?' Не са показани '+App.num(data.skipped)+' прехвърляния между други компании.':'');
    App.watch(host,draw);
    readout();drill();
  }
  return {show:refresh};
};
})();
