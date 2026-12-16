(function(){
'use strict';
App.tabs.movers=function(root){
  var ids=App.ids,S=App.S,st=App.cs();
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
  var sum=App.d('p',null,null,root);
  var body=App.d('div','cols2',null,root);
  App.d('p','note','Докосни компания, за да я видиш в „Компании“. Периодът и показателят са общи за двата таба.',root);

  function list(parent,title,rows,cls){
    var box=App.d('div',null,null,parent);
    App.d('h2',null,title,box);
    if(!rows.length){App.d('p','note','Няма.',box);return;}
    var mx=Math.max.apply(null,rows.map(function(r){return Math.abs(r.d);}));
    rows.forEach(function(r){
      var row=App.d('div','rowbar',null,box);
      row.setAttribute('role','button');row.tabIndex=0;
      App.d('span',null,App.short(App.ops[r.o],26),row);
      App.d('span',cls,App.sg(r.d),row);
      var bar=App.d('div','bar',null,row),u=App.d('u',null,null,bar);
      u.style.width=Math.max(2,Math.abs(r.d)/mx*100)+'%';
      u.style.background=r.d>0?'var(--pos)':'var(--neg)';
      var sm=App.d('span','sm',App.num(r.v0)+' → '+App.num(r.v1),row);sm.style.gridColumn='1/3';
      function go(){
        if(st.sel.indexOf(r.o)<0){if(st.sel.length>=8)st.sel.shift();st.sel.push(r.o);}
        App.go('companies');
      }
      row.onclick=go;
      row.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}};
    });
  }

  function render(){
    selA.value=ids[st.a];selB.value=ids[st.b];
    Object.keys(mb).forEach(function(k){mb[k].setAttribute('aria-pressed',String(st.m===k));});
    var all=[];
    for(var o=0;o<App.O;o++){
      var v0=App.at(o,st.m,st.a),v1=App.at(o,st.m,st.b);
      if(v0!==v1)all.push({o:o,v0:v0,v1:v1,d:v1-v0});
    }
    var up=all.filter(function(r){return r.d>0;}).sort(function(x,y){return y.d-x.d;});
    var dn=all.filter(function(r){return r.d<0;}).sort(function(x,y){return x.d-y.d;});
    var tu=0,td=0;up.forEach(function(r){tu+=r.d;});dn.forEach(function(r){td+=r.d;});
    sum.textContent=App.fd(ids[st.a])+' → '+App.fd(ids[st.b])+': '+up.length+' компании растат ('+App.sg(tu)+'), '+dn.length+' намаляват ('+App.sg(td)+').';
    body.innerHTML='';
    list(body,'Растат най-много',up.slice(0,10),'pos');
    list(body,'Намаляват най-много',dn.slice(0,10),'neg');
  }
  return {show:render};
};
})();
