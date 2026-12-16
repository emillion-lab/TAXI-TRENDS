(function(){
'use strict';
App.tabs.companies=function(root){
  var S=App.S,ids=App.ids,st=App.cs();
  var ctl=App.d('div','ctl',null,root);
  var seg=App.d('div','seg',null,ctl),mb={};
  [['val','Валидни'],['reg','Регистър']].forEach(function(a){
    var b=App.d('button',null,a[1],seg);
    b.onclick=function(){st.m=a[0];render();};
    mb[a[0]]=b;
  });
  function mkSel(label){var l=App.d('label',null,label,ctl),s=App.d('select',null,null,l);ids.forEach(function(id){var o=App.d('option',null,App.fd(id),s);o.value=id;});return s;}
  var selA=mkSel('От'),selB=mkSel('До');
  selA.onchange=function(){st.a=ids.indexOf(selA.value);if(st.a>=st.b)st.b=Math.min(S-1,st.a+1);if(st.a>=st.b)st.a=st.b-1;render();};
  selB.onchange=function(){st.b=ids.indexOf(selB.value);if(st.b<=st.a)st.a=Math.max(0,st.b-1);if(st.b<=st.a)st.b=st.a+1;render();};

  var chips=App.d('div','chips',null,root);
  var inp=App.d('input',null,null,root);
  inp.type='search';inp.placeholder='Добави компания (поне 2 букви)…';inp.setAttribute('aria-label','Търсене на компания');
  var hits=App.d('div','hits',null,root);
  var quick=App.d('div','ctl',null,root);
  var topB=App.d('button',null,'Само петте най-големи',quick);
  topB.style.cssText='font:inherit;font-size:13px;border:1px solid var(--line);background:none;color:var(--fg);border-radius:8px;padding:6px 10px;cursor:pointer;min-height:36px';
  topB.onclick=function(){st.colors.clear();st.sel=App.rank(st.m,st.b).slice(0,5);render();};
  var chartHost=App.d('div',null,null,root);
  var tbl=App.d('div',null,null,root);
  var msg=App.d('p','note',null,root);

  function col(o){
    if(!st.colors.has(o)){
      var used=new Set(st.colors.values()),p=App.pal(),i=0;
      while(i<7&&used.has(p[i]))i++;
      st.colors.set(o,p[i]);
    }
    return st.colors.get(o);
  }
  function add(o){
    if(st.sel.indexOf(o)>=0)return;
    if(st.sel.length>=8){msg.textContent='Най-много 8 компании наведнъж — махни някоя.';return;}
    st.sel.push(o);inp.value='';hits.innerHTML='';msg.textContent='';render();
  }
  inp.oninput=function(){
    var q=inp.value.trim().toLowerCase();
    hits.innerHTML='';
    if(q.length<2)return;
    var h=[];
    for(var o=0;o<App.O;o++){
      if(st.sel.indexOf(o)>=0)continue;
      if(App.clean(App.ops[o]).toLowerCase().indexOf(q)>=0)h.push([o,Math.max.apply(null,App.ser(o,'reg'))]);
    }
    h.sort(function(x,y){return y[1]-x[1];});
    h.slice(0,8).forEach(function(x){
      var b=App.d('button','hit',null,hits);
      App.d('span',null,App.clean(App.ops[x[0]]),b);
      App.d('em',null,'до '+App.num(x[1])+' коли',b);
      b.onclick=function(){add(x[0]);};
    });
    if(!h.length)App.d('p','note','Няма такава компания.',hits);
  };

  function render(){
    selA.value=ids[st.a];selB.value=ids[st.b];
    Object.keys(mb).forEach(function(k){mb[k].setAttribute('aria-pressed',String(st.m===k));});
    chips.innerHTML='';
    st.sel.forEach(function(o){
      var c=App.d('span','chip',null,chips),i=App.d('i',null,null,c);
      i.style.background=col(o);
      App.d('b',null,App.short(App.ops[o],24),c).style.fontWeight='500';
      var x=App.d('button',null,'×',c);
      x.setAttribute('aria-label','Махни '+App.clean(App.ops[o]));
      x.onclick=function(){st.sel=st.sel.filter(function(z){return z!==o;});st.colors.delete(o);render();};
    });
    var xs=ids.slice(st.a,st.b+1);
    chartHost.innerHTML='';tbl.innerHTML='';
    if(!st.sel.length){App.d('p','note','Избери поне една компания.',chartHost);return;}
    var series=st.sel.map(function(o){return {name:App.short(App.ops[o],22),color:col(o),v:App.ser(o,st.m).slice(st.a,st.b+1)};});
    App.lineChart(chartHost,{x:xs,series:series,h:260,label:'Коли по компании във времето'});
    var t=App.d('table',null,null,tbl),hd=App.d('tr',null,null,App.d('thead',null,null,t));
    ['Компания',App.fs(ids[st.a]),App.fs(ids[st.b]),'Δ','%'].forEach(function(x){App.d('th',null,x,hd);});
    var tb=App.d('tbody',null,null,t);
    st.sel.forEach(function(o){
      var v0=App.at(o,st.m,st.a),v1=App.at(o,st.m,st.b),d=v1-v0,r=App.d('tr',null,null,tb);
      var c0=App.d('td',null,null,r),i=App.d('i',null,null,c0);
      i.style.cssText='display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px;background:'+col(o);
      c0.appendChild(document.createTextNode(App.short(App.ops[o],22)));
      App.d('td',null,App.num(v0),r);App.d('td',null,App.num(v1),r);
      App.d('td',d>0?'pos':d<0?'neg':null,App.sg(d),r);
      App.d('td',null,v0?(d/v0*100).toFixed(1).replace('.',',')+'%':'—',r);
    });
  }
  return {show:render};
};
})();
