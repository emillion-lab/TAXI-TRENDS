(function(){
'use strict';
App.tabs.overview=function(root){
  var S=App.S,ids=App.ids,last=S-1,M=App.M;
  var reg=App.tot('reg'),val=App.tot('val');
  var nOps=ids.map(function(_,s){var c=0;for(var o=0;o<App.O;o++)if(App.at(o,'reg',s)>0)c++;return c;});
  var nw=[],gn=[];
  for(var s=1;s<S;s++){
    var a=0,b=0;
    for(var p=0;p<App.P;p++){var c0=M[p*S+s-1],c1=M[p*S+s];if(c1&&!c0)a++;else if(c0&&!c1)b++;}
    nw.push(a);gn.push(b);
  }
  var share=ids.map(function(_,s){
    var t=val[s];if(!t)return null;
    var x=0;App.rank('val',s).slice(0,5).forEach(function(o){x+=App.at(o,'val',s);});
    return Math.round(x/t*1000)/10;
  });
  var k=App.d('div','kpis',null,root);
  function kp(t,v,sub){var c=App.d('div','kpi',null,k);App.d('div','kl',t,c);App.d('div','kv',v,c);App.d('div','ks',sub,c);}
  kp('Коли в регистъра',App.num(reg[last]),App.sg(reg[last]-reg[0])+' от '+App.fs(ids[0]));
  kp('С валиден лиценз',App.num(val[last]),App.sg(val[last]-val[0])+' от '+App.fs(ids[0]));
  kp('Компании с коли',App.num(nOps[last]),App.sg(nOps[last]-nOps[0])+' от '+App.fs(ids[0]));
  var sh=share[last];
  kp('Дял на петте най-големи',sh==null?'—':String(sh).replace('.',',')+'%','по валидни коли, '+App.fs(ids[last]));
  App.d('p','note','Последна снимка: '+App.fd(ids[last])+'. Последният период ('+App.fs(ids[last-1])+' → '+App.fs(ids[last])+'): '+App.num(nw[nw.length-1])+' нови номера в регистъра, '+App.num(gn[gn.length-1])+' излезли.',root);

  App.d('h2',null,'Парк във времето',root);
  var h1=App.d('div',null,null,root);
  App.lineChart(h1,{x:ids,h:230,label:'Коли в регистъра и с валиден лиценз във времето',series:[
    {name:'С валиден лиценз',color:App.pal()[0],v:val},
    {name:'В регистъра (всички коли)',color:'#878787',dash:true,v:reg}
  ]});
  App.d('p','note','Валиден = лицензът важи към датата на снимката. Регистърът включва и коли без валиден лиценз.',root);

  App.d('h2',null,'Нови и излезли коли между снимките',root);
  var h2=App.d('div',null,null,root);
  App.barsChart(h2,{labels:ids.slice(1),pos:nw,neg:gn,h:220,posName:'Нови номера в регистъра',negName:'Излезли от регистъра',label:'Нови и излезли коли между две съседни снимки',
    tip:function(i){return {title:App.fd(ids[i])+' → '+App.fd(ids[i+1]),rows:[{t:'Нови: '+App.num(nw[i])},{t:'Излезли: '+App.num(gn[i])},{t:'Нето: '+App.sg(nw[i]-gn[i])}]};}});
  App.d('p','note','Интервалите са с различна дължина (от 1 ден до над 6 седмици), затова сравнявай стълбовете внимателно. Смяна на компания не се брои тук — колата остава в регистъра.',root);

  App.d('h2',null,'Дял на петте най-големи',root);
  var h3=App.d('div',null,null,root);
  App.lineChart(h3,{x:ids,h:190,zero:false,label:'Дял на петте най-големи компании по валидни коли',fmt:function(v){return String(v).replace('.',',')+'%';},series:[{name:'Дял по валидни коли',color:App.pal()[1],v:share}]});
};
})();
