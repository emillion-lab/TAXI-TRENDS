(function(){
'use strict';
var TABS=[['overview','Общо'],['companies','Компании'],['flows','Потоци'],['movers','Движения']];
var nav=document.getElementById('nav'),views=document.getElementById('views'),sub=document.getElementById('sub');
var btn={},view={},inst={},cur=null;

TABS.forEach(function(t){
  var b=document.createElement('button');
  b.textContent=t[1];b.setAttribute('role','tab');b.setAttribute('aria-selected','false');
  b.onclick=function(){App.go(t[0]);};
  nav.appendChild(b);btn[t[0]]=b;
  var v=document.createElement('section');v.className='view';v.id='v-'+t[0];v.setAttribute('role','tabpanel');
  views.appendChild(v);view[t[0]]=v;
});

App.go=function(name){
  if(!view[name])name='overview';
  if(cur&&cur!==name){view[cur].classList.remove('on');btn[cur].setAttribute('aria-selected','false');}
  cur=name;
  view[name].classList.add('on');btn[name].setAttribute('aria-selected','true');
  if(!App.ready)return;
  try{
    if(!(name in inst)){inst[name]=App.tabs[name](view[name])||null;}
    if(inst[name]&&inst[name].show)inst[name].show();
  }catch(e){
    view[name].innerHTML='';
    var p=document.createElement('p');p.className='err';p.textContent='Грешка при показване: '+e.message;
    view[name].appendChild(p);
    console.error(e);
  }
  if(location.hash!=='#'+name)history.replaceState(null,'','#'+name);
  App.tip.hide();
  window.scrollTo(0,0);
};

addEventListener('hashchange',function(){var n=location.hash.slice(1);if(App.ready&&n!==cur)App.go(n);});

(async function(){
  try{
    await App.load();
    App.ready=true;
    var f=App.ids[0],l=App.ids[App.S-1];
    sub.textContent=App.S+' снимки на регистъра · '+App.fd(f)+' → '+App.fd(l)+' · '+App.num(App.P)+' различни номера · '+App.O+' компании';
    var foot=document.createElement('p');
    foot.className='note';foot.style.marginTop='28px';
    foot.textContent='Данни: emillion-lab/TAXI (публичен таксиметров регистър на София). Страницата се преизчислява автоматично от всички снимки. Лични данни на шофьори не се ползват.';
    document.querySelector('main').appendChild(foot);
    App.go(location.hash.slice(1)||'overview');
  }catch(e){
    sub.textContent='';
    var p=document.createElement('p');p.className='err';
    p.textContent='Данните не се заредиха: '+e.message+'. Ако отваряш файла директно от диска, пусни го през уеб сървър.';
    views.appendChild(p);
    console.error(e);
  }
})();
})();
