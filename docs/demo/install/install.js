'use strict';
const $=q=>document.querySelector(q), stage=$('#stage'), modal=$('#modal');
const paths={
 check:'M4 12l5 5L20 6',minus:'M5 12h14',plus:'M12 5v14M5 12h14',close:'M6 6l12 12M6 18L18 6',
 arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',chev:'M9 5l7 7-7 7',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
 moon:'M21 13A9 9 0 1 1 11 3a7.5 7.5 0 0 0 10 10Z',
 layers:'M12 3 2 8l10 5 10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
 sliders:'M3 6h3m4 0h11m-18 6h11m4 0h3M3 18h5m4 0h9M10 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0m8 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0m-6 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
 box:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10m-5-17.2 9.5 4.7',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',refresh:'M20 5v6h-6M4 19v-6h6M5 9a7.5 7.5 0 0 1 14.8 2M4.2 13A7.5 7.5 0 0 0 19 15',
 plug:'M8 3v5m8-5v5M5 8h14v3a7 7 0 0 1-14 0ZM12 18v4',
 trash:'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15m-9 4v7m4-7v7',
 repair:'M13 6a5.5 5.5 0 0 0-1 6L4 19l2 2 8-7a5.5 5.5 0 0 0 7-7l-4 4-4-4 4-4a5 5 0 0 0-4 3Z',
 undo:'M3 5v6h6M3 11a9 9 0 1 1 3.5 8M12 7v5l3 2',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.4',
 kb:'M2 5h20v14H2zM5 9h.4m3 0h.4m3 0h.4m3 0h.4m3 0h.4M5 12h.4m3 0h.4m3 0h.4m3 0h.4m3 0h.4M8 15h8',
 g502:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0ZM12 6v4',
 audio:'M3 14v-2a9 9 0 0 1 18 0v2M3 13h5v8H5a2 2 0 0 1-2-2Zm18 0h-5v8h3a2 2 0 0 0 2-2Z',
 display:'M2 5h20v14H2zM5 12h3l2-4 3 8 2-4h4',
};
function icon(k){return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'}
const btn=(a,t,c='',extra='')=>'<button type="button" class="'+c+'" data-act="'+a+'" '+extra+'>'+t+'</button>';
const tick=(on,mixed=false)=>'<span class="check '+(on||mixed?'on':'')+'">'+(mixed?icon('minus'):on?icon('check'):'')+'</span>';
const fmt=n=>(n/1000).toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2})+' МБ';
const br='<div class="break"></div>';
const cost=(title,n,cl='')=>'<div class="line '+cl+'"><span>'+title+'</span><span class="cost">'+fmt(n)+'</span></div>';
const dot=(label,on)=>'<span class="dot '+(on?'green':'')+'">'+label+'</span>';
const checked=b=>b?'checked':'';
const disabled=b=>b?'disabled':'';
const portrait=id=>'<div aria-hidden="true" class="art '+id+'">'+$('#'+id).innerHTML+'</div>';
// Величины в КБ служат только для наглядной демонстрации выбора и общих файлов.
const parts={
 core:{name:'Центр управления',art:'layers',size:2300,version:'2.0.0',next:'2.0.1',delta:640},
 gam:{name:'KD87A + NumPad · GAM',art:'kb',size:780,version:'1.0.0',next:'1.0.1',delta:130},
 gms:{name:'KD87A + NumPad · GMS',art:'kb',size:860,version:'1.0.0',next:'1.0.2',delta:170},
 g502:{name:'G502 LIGHTSPEED',art:'g502',size:1310,version:'1.0.0',next:'1.1.0',delta:380},
 audio:{name:'HS5',art:'audio',size:620,version:'1.0.0'},
 display:{name:'Trofeo Vision',art:'display',size:4320,version:'1.0.0',next:'1.0.1',delta:490}
};
const keys=Object.keys(parts).slice(1),revs=['gam','gms'];
const addOns=[
 {id:'themes',name:'Темы и шрифты KD87A',for:revs,size:1740},
 {id:'games',name:'Игры для KD87A',for:revs,size:2360},
 {id:'fwgam',name:'Файлы прошивок GAM',for:['gam'],size:400},
 {id:'fwgms',name:'Файлы прошивок GMS',for:['gms'],size:410},
 {id:'lua',name:'Редактор и справочник Lua',for:[...revs,'g502'],size:810},
 {id:'drivers',name:'Аудиодрайверы HS5',for:['audio'],size:1610},
 {id:'cities',name:'Справочник городов',for:['display'],size:930}
];
const shared=1050;
const defaults=()=>({kd:'gam',num:'gms',g502:true,audio:false,display:true});
const hasKB=ids=>ids.some(k=>revs.includes(k));
const sum=ids=>ids.reduce((n,k)=>n+parts[k].size,0)+(hasKB(ids)?shared:0);
const compatible=(asset,ids)=>asset.for.some(k=>ids.includes(k));
const unknown=d=>['kd','num'].filter(k=>d[k]==='unknown');
const connected=(d=devices)=>keys.filter(k=>revs.includes(k)?d.kd===k||d.num===k:d[k]);
let devices,selected,installed,addons,versions,previous,view,online,fault,flow,toastId,job,pending=[],fresh=true;
function init(screen='choose',d=defaults()){
 clearTimeout(toastId);$('#notice').textContent='';
 devices=d;selected=connected();addons=[];versions={};previous={};installed=[];pending=[];
 flow=null;online=true;fault=false;fresh=screen!=='manage';
 resetChoices();managementPage='updates';
 if(!fresh)installed=[...selected];
 for(const k of ['core',...installed])versions[k]=parts[k].version;
 go(screen);
}
function report(txt){
 clearTimeout(toastId);$('#notice').textContent=txt;
 toastId=setTimeout(()=>$('#notice').textContent='',3200);
}
function header(){
 const running=view==='work',setup=fresh&&view!=='upgrade'&&flow?.kind!=='upgrade';
 const nav=setup?['Устройства','Итог','Установка','Готово']:null;
 const idx=view==='done'?3:running||view==='fail'?2:view==='pick'?1:0;
 $('#steps').innerHTML=nav?nav.map((label,i)=>'<div class="step '+(i===idx?'active':i<idx?'done':'')+'" '+(i===idx?'aria-current="step"':'')+'><span class="badge">'+(i<idx?icon('check'):i+1)+'</span><span>'+label+'</span></div>').join('<i class="trace"></i>'):
    '<span class="mini">'+icon(view==='upgrade'||flow?.kind==='upgrade'?'download':'sliders')+(view==='upgrade'||flow?.kind==='upgrade'?'Обновление Центра':'Настройки '+icon('chev')+' Компоненты')+'</span>';
 const light=document.documentElement.classList.contains('light');
 $('#theme').innerHTML=icon(light?'moon':'sun')+'<span>'+(light?'Тёмная':'Светлая')+' тема</span>';
 $('#theme').title=light?'Тёмная тема':'Светлая тема';
 if(scenarioButton?.isConnected){
   scenarioButton.innerHTML=icon('sliders')+'Сценарии';
   scenarioButton.disabled=running;
 }
}
function go(next){
 if(modal.open)modal.close(); view=next;
 render();window.scrollTo(0,0);stage.focus({preventScroll:true});
}
function render(){
 header();
 stage.innerHTML=({choose,pick,manage,upgrade,work,done,fail})[view]();
}
function repaint(){
 const id=document.activeElement?.dataset.act;
 render();
 if(id)stage.querySelector('[data-act="'+id+'"]')?.focus({preventScroll:true});
}
function revCaption(k){
 const r=devices[k];if(!r)return '';
 return dot((k==='kd'?'KD87A':'NumPad')+' · '+(r==='unknown'?'уточните':r.toUpperCase()),r!=='unknown');
}
function summary(){
 const n=sum(selected);
 return `<aside class="box summary">
   <h2>${icon('box')}Состав установки</h2>
   <div class="row core"><div class="fill"><b>Центр управления</b><small>Ядро 2.0.0 уже установлено</small></div>${icon('lock')}</div>
   ${br}<h3>К загрузке</h3>
   <div class="items" aria-live="polite" tabindex="0">
   ${hasKB(selected)?cost('Общие файлы KD87A + NumPad',shared,'extra'):''}
   ${selected.map(id=>cost(revs.includes(id)?'Ревизия '+id.toUpperCase():parts[id].name,parts[id].size)).join('')||'<p class="empty">Дополнительных загрузок нет.</p>'}
   </div>
   ${selected.length?btn('extras',icon('info')+'Что загружается по запросу?','link more'):''}
   <div class="total">${br}
    <div class="line"><strong>Скачать</strong><span class="big">${fmt(n)}</span></div>
    <div class="line small"><span>На диске с ядром</span><span class="num">${fmt(n+parts.core.size)}</span></div>
    ${btn('install',(n?'Установить выбранное':'Продолжить без устройств')+icon('arrow'),'primary wide')}
   </div>
 </aside>`;
}
function pick(){
 const models=deviceOrder.flatMap(category=>categories[category].models.map(m=>({...m,category})))
   .filter(m=>m.parts.some(k=>selected.includes(k)));
 return `<div class="heading checkout"><h1>Итоговый выбор</h1>
   ${btn('previous',icon('back')+'Назад','quiet')}</div>
   <div class="layout checkoutLayout">
   ${models.length?'<div class="grid '+(models.length===1?'single':'')+'">'+models.map(summaryCard).join('')+'</div>':
    '<div class="box noDevices"><h2>Только Центр управления</h2><p>Компоненты устройств можно добавить в настройках.</p></div>'}
   ${summary()}</div>`;
}

function openModal(title,content,actions='',wide=false){
 modal.classList.toggle('wider',wide);
 modal.innerHTML=`<div class="line"><h2 id="modalName">${title}</h2>${btn('close',icon('close'),'square quiet','aria-label="Закрыть"')}</div>
  <div class="inside">${content}</div>${actions?'<div class="actions">'+actions+'</div>':''}`;
 if(!modal.open)modal.showModal();
 modal.querySelector('[data-act="close"]').focus({preventScroll:true});
}
function choice(id,label,value){
 return `<label class="line field"><span>${label}</span><input class="switch" type="checkbox" id="${id}" ${checked(value)}></label>`;
}
function revField(k,label){
 return `<label class="line field"><span>${label}</span><select id="device-${k}">${[['','Не подключено'],['gam','GAM'],['gms','GMS'],['unknown','Не определена']].map(([val,name])=>'<option value="'+val+'" '+(devices[k]===val?'selected':'')+'>'+name+'</option>').join('')}</select></label>`;
}
function scenario(){
 const start=btn('reset',icon('refresh')+'Первый запуск','quiet')+btn('update172',icon('download')+'Из 1.7.2','quiet')+btn('preset',icon('layers')+'Компоненты','quiet');
 const adjust=btn('change',icon('plug')+'Изменить подключение','wide',disabled(view==='fail'));
 openModal('Сценарии прототипа',`<p>Выберите начальный экран. Виртуальная установка начнётся заново.</p><div class="actions demo-actions">${start}</div>
 ${btn('swap',icon('kb')+'Замена клавиатуры GAM → GMS','wide swap')}
 ${btn('catalog',icon('layers')+'Расширенный каталог · примеры моделей','wide swap')}
 ${br}${adjust}
 ${choice('net','Доступ к интернету',online)}
 ${choice('bad','Ошибка проверки следующей загрузки',fault)}
 <p class="small">Без интернета установленные компоненты остаются доступными. Для новой загрузки потребуется подключение.</p>`,btn('close','Отмена')+btn('conditions','Применить','primary'),true);
}
function change(){
 const content=`<p>Здесь можно проверить первое подключение, замену устройства или отключение кабеля.</p>
 ${revField('kd','Клавиатура KD87A')}${revField('num','NumPad')}
 ${keys.filter(k=>!revs.includes(k)).map(k=>choice('device-'+k,parts[k].name,devices[k])).join('')}`;
 openModal('Подключение устройств',content,btn('close','Отмена')+btn('apply-devices','Применить','primary'));
}
function applyDevices(){
 const next={kd:$('#device-kd').value,num:$('#device-num').value};
 for(const k of keys)if(!revs.includes(k))next[k]=$('#device-'+k).checked;
 deviceEvent(next);
}
function deviceEvent(next){
 const before=devices;
 devices=next;
 modal.close();
 const changed=Object.keys(devices).filter(k=>(before[k]??false)!==devices[k]);
 if(!changed.length){report('Подключение не изменилось.');return}
 if(view==='pick'||view==='choose'){changedDevices(changed);return}
 if(view==='upgrade'){report('При запуске 2.0.0 Центр проверит выбранные устройства.');return}
 if(view!=='manage'){fresh=false;flow=null;go('manage')}
 const touched=changed.map(k=>revs.includes(devices[k])?devices[k]:k);
 pending=connected().filter(k=>!installed.includes(k)&&touched.includes(k));
 render();
 if(unknown(devices).some(k=>changed.includes(k))){unknownPrompt();return}
 if(pending.length)promptNew();
 else if(changed.some(k=>devices[k]))report('Подходящие компоненты уже установлены. Загрузка не нужна.');
 else report('Устройство отключено. Компоненты и настройки сохранены.');
}
function unknownPrompt(){
 const options=unknown(devices).map(k=>'<label class="line field">'+(k==='kd'?'KD87A':'NumPad')+
 '<select id="revision-'+k+'"><option value="">Выберите</option><option value="gam">GAM</option><option value="gms">GMS</option></select></label>').join('');
 openModal('Не удалось определить ревизию','<p>Проверьте маркировку на наклейке устройства. Выбор нужен для загрузки компонента.</p>'+options,
 btn('later','Не сейчас')+btn('resolve','Продолжить','primary','disabled'));
}
function resolveRevisions(){
 const next={...devices},resolved=unknown(devices);
 for(const k of resolved)next[k]=$('#revision-'+k).value;
 modal.close();
 devices=next;
 pending=connected().filter(k=>!installed.includes(k)&&(pending.includes(k)||resolved.some(id=>next[id]===k)));
 render();
 if(pending.length)promptNew();else report('Подходящие компоненты уже установлены.');
}
function sizeFor(ids){return sum([...new Set([...installed,...ids])])-sum(installed)}
function promptNew(){
 const names=pending.map(k=>'<div class="line field"><span class="row">'+icon(parts[k].art)+parts[k].name+'</span>'+(pending.length>1||hasKB(pending)&&!hasKB(installed)?'<b>'+fmt(parts[k].size)+'</b>':'')+'</div>').join('');
 const common=hasKB(pending)&&!hasKB(installed)?cost('Общие файлы KD87A + NumPad',shared,'field muted'):'';
 const targets=[];
 if(pending.includes(devices.kd))targets.push('KD87A · '+devices.kd.toUpperCase());
 if(pending.includes(devices.num))targets.push('NumPad · '+devices.num.toUpperCase());
 for(const k of pending)if(!revs.includes(k))targets.push(parts[k].name);
 const retained=hasKB(pending)&&hasKB(installed);
 const note=retained?'Общие файлы уже есть. Скачать нужно только модуль новой ревизии.':'Установленные компоненты и настройки сохранятся.';
 const detail=retained&&installed.includes(devices.num)?' NumPad продолжит работать с '+devices.num.toUpperCase()+'.':'';
 openModal(targets.length===1?'Обнаружено новое устройство':'Обнаружены новые устройства',
 '<div class="detected">'+targets.map(name=>dot(name,true)).join('')+'</div><p>'+note+detail+'</p>'+common+names+br+cost('К загрузке',sizeFor(pending)),
 btn('later','Не сейчас')+btn('add-new','Установить','primary'));
}
function extras(){
 const ids=view==='pick'?selected:installed;
 const list=addOns.filter(a=>compatible(a,ids));
 const manageNow=view==='manage';
 const description=manageNow?'Выберите пример загрузки для установленного устройства. Файлы прошивок и драйверы в прототипе только добавляются в список.':'Эти файлы появятся только при использовании соответствующей функции. В первоначальную загрузку они не входят.';
 openModal('Загрузка по запросу','<p>'+description+'</p>'+br+
 (list.map(a=>`<div class="line field"><div class="fill">${a.name}</div>
 <span class="muted num">${fmt(a.size)}</span>
 ${!manageNow?'':addons.includes(a.id)?'<span class="green mini">'+icon('check')+'Есть</span>':btn('asset:'+a.id,icon('download'),'square','aria-label="Скачать '+a.name+'"')}</div>`).join('')||'<p>Сначала выберите компонент устройства.</p>')+
 (list.some(a=>a.id.startsWith('fw'))?'<p class="small extra-note">Загрузка файла прошивки не запускает прошивку устройства.</p>':''),btn('close','Закрыть'));
}
let managementPage='updates';
function versionRow(k){
 const a=parts[k],present=k==='core'||installed.includes(k);
 const needs=present&&a.next&&versions[k]!==a.next;
 const connectedNow=connected().includes(k);
 let label=k==='core'?'<span class="muted mini">'+icon('lock')+'Обязательный</span>':dot(connectedNow?'Устройство подключено':'Устройство не подключено',connectedNow);
 if(!present&&connectedNow)label=dot('Нужен компонент',true);
 const action=present?
  (needs?btn('update:'+k,'Обновить','update'): '<span class="small muted">Актуально</span>')+
  btn('options:'+k,icon('sliders'),'square quiet','aria-label="Управление · '+a.name+'" title="Управление компонентом"'):
  btn('add:'+k,icon('plus')+'Установить','');
 return `<div class="module" data-package="${k}">
  <span class="symbol ${present?'present':''}">${icon(a.art)}</span>
  <div class="modname"><h3>${a.name}</h3><div class="status">${label}</div></div>
  <div class="version">${present?versions[k]:a.version}${needs?'<span class="golden mini">'+icon('arrow')+a.next+'</span>':''}</div>
  <span class="cost muted">${fmt(present?a.size:sizeFor([k]))}</span><div class="actions">${action}</div></div>`;
}
function updates(){return ['core',...installed].filter(k=>parts[k].next&&versions[k]!==parts[k].next)}
function manage(){
 const n=parts.core.size+sum(installed)+addOns.filter(a=>addons.includes(a.id)).reduce((s,a)=>s+a.size,0);
 const waiting=connected().filter(k=>!installed.includes(k)),patches=updates();
 const adding=managementPage==='available';
 const visible=adding?keys.filter(k=>!installed.includes(k)).sort((a,b)=>Number(waiting.includes(b))-Number(waiting.includes(a))):['core',...installed];
 const info=adding&&(unknown(devices).length?'Уточните ревизию подключённого устройства.':waiting.length?'Обнаружены устройства без подходящего компонента.':'');
 const tabs=btn('section:updates','Обновить','','aria-pressed="'+(!adding)+'"')+btn('section:available','Установить модули','','aria-pressed="'+adding+'"');
 const action=adding?(visible.length>6?'<input type="search" id="packageSearch" aria-label="Поиск модулей" placeholder="Найти модуль">':''):btn('all-updates',icon('download')+'Обновить всё'+(patches.length?' ('+patches.length+')':''),'primary',disabled(!patches.length));
 const footer=adding?'':'<div class="line base-info"><span>'+(hasKB(installed)?'Общие файлы KD87A + NumPad · '+fmt(shared):'')+'</span>'+(installed.length?btn('extras',icon('box')+'Загрузка по запросу'+(addons.length?' ('+addons.length+')':''),'link'):'')+'</div>';
 return `<div class="heading managerTitle"><h1>Компоненты</h1><span class="muted">${dot(online?'В сети':'Без интернета',online)} · На диске ${fmt(n)}</span></div>
 <div class="line manageBar"><nav class="sections" aria-label="Компоненты">${tabs}</nav>${action}</div>
 ${info?'<div class="banner line"><span>'+info+'</span>'+btn(unknown(devices).length?'unknown':'show-new',unknown(devices).length?'Уточнить':'Показать','link')+'</div>':''}
 <section class="box modules">
 ${visible.length?'<div class="module head"><span></span><span>Компонент</span><span>Версия</span><span class="cost">'+(adding?'К загрузке':'Размер')+'</span><span></span></div>':''}
 ${visible.map(versionRow).join('')}
 <p class="noPackages" ${visible.length?'hidden':''}>${visible.length?'Модуль не найден.':'Все доступные модули установлены.'}</p>
 ${footer}</section>`;
}
document.addEventListener('input',e=>{
 if(e.target.id!=='packageSearch')return;
 const query=e.target.value.trim().toLowerCase();
 let count=0;
 for(const row of stage.querySelectorAll('[data-package]')){
   row.hidden=!parts[row.dataset.package].name.toLowerCase().includes(query);
   if(!row.hidden)count++;
 }
 $('.noPackages').hidden=count>0;
});
function options(k){
 const a=parts[k];
 const row=(action,ic,title,detail)=>btn(action+':'+k,icon(ic)+'<span class="fill"><b>'+title+'</b><small>'+detail+'</small></span>'+icon('chev'),'setting wide');
 openModal(a.name,'<p>Версия '+versions[k]+' · '+fmt(a.size)+'</p><div class="options">'+
 (updates().includes(k)?row('update','download','Обновить до '+a.next,'Только изменённые файлы · '+fmt(a.delta)):'')+
 row('repair','repair','Восстановить','Проверить файлы и заменить повреждённые')+
 (previous[k]?row('rollback','undo','Вернуться к версии '+previous[k],'Предыдущая копия доступна на компьютере'):'')+
 (k!=='core'?row('remove','trash','Удалить компонент','Сохранить пользовательские настройки в Data'):'')+'</div>');
}
function confirmation(kind,ids){
 const k=ids[0],a=parts[k];
 let title,text,action,total;
 if(kind==='remove'){
    const left=installed.filter(it=>it!==k);
    const removed=addOns.filter(item=>addons.includes(item.id)&&!compatible(item,left));
    total=sum(installed)-sum(left)+removed.reduce((s,item)=>s+item.size,0);
    title='Удалить компонент?';action='Удалить';
    text='Настройки останутся в папке Data. Остальные устройства продолжат работать.'+(connected().includes(k)?' Для управления подключённым устройством понадобится установить компонент снова.':'');
 }else if(kind==='update'){
    title=ids.length>1?'Обновить компоненты?':'Обновить компонент?';
    action='Обновить';text='Загрузятся только изменённые файлы. Прошивки устройств останутся без изменений.';
    total=ids.reduce((s,id)=>s+parts[id].delta,0);
 }else if(kind==='rollback'){
    title='Вернуться к версии '+previous[k]+'?';text='Центр восстановит сохранённую локальную копию.';action='Вернуть';total=0;
 }else if(kind==='repair'){
    title='Восстановить компонент?';text='Пример восстановления одного повреждённого файла. Версия и настройки сохранятся.';action='Восстановить';total=120;
 }else{
    title='Установить компонент?';text='Центр загрузит только недостающие файлы.';action='Установить';total=sizeFor(ids);
 }
 const listing=ids.map(id=>'<div class="line field"><b>'+parts[id].name+'</b><span class="muted">'+(kind==='update'?versions[id]+' → '+parts[id].next:versions[id]||parts[id].version)+'</span></div>').join('');
 openModal(title,'<p>'+text+'</p>'+listing+(kind==='add'&&hasKB(ids)&&!hasKB(installed)?cost('В том числе общие файлы',shared,'muted small'):'')+br+cost(kind==='remove'?'Освободится':'К загрузке',total),btn('close','Отмена')+btn('commit:'+kind+':'+ids.join(',')+':'+(kind==='remove'?0:total),action,'primary'));
}

'use strict';

// Схемы вымышленных моделей для демонстрации длинного списка.
function exampleDrawing(category, id) {
  const suffix = String(id).match(/\d+$/);
  const n = suffix ? Number(suffix[0]) : 1;
  const variant = n % 4;
  const box = (x,y,w,h,r=2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const line = d => `<path d="${d}" fill="none"/>`;
  const ring = (x,y,r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
  let drawing = '';

  if (category === 'kb') {
    const pad = variant === 0;
    const arrows = variant !== 1;
    const fn = variant !== 1 && variant !== 3;
    const unit = pad ? 7.25 : 8.5;
    const width = (15 + (arrows ? 3.5 : 0) + (pad ? 4.5 : 0)) * unit + 6;
    const height = (fn ? 6.35 : 5) * unit + 6;
    let keys = '';
    const key = (x,y,w=1,h=1) => {
      keys += box(3.75+x*unit,3.75+y*unit,w*unit-1.5,h*unit-1.5,1.15);
    };
    if (fn) {
      key(0,0);
      for (let i=0;i<12;i++) key(2+i+Math.floor(i/4)*0.5,0);
    }
    const top = fn ? 1.35 : 0;
    const row = (y,start,count,end) => {
      if (start) key(0,top+y,start);
      for (let i=0;i<count;i++) key(start+i,top+y);
      key(start+count,top+y,end);
    };
    row(0,0,13,2);
    row(1,1.5,12,1.5);
    row(2,1.75,11,2.25);
    row(3,2.25,10,2.75);
    for (const x of [0,1.25,2.5,10,11.25,12.5,13.75]) key(x,top+4,1.25);
    key(3.75,top+4,6.25);
    if (arrows) {
      for (let i=0;i<3;i++) {
        key(15.5+i,top); key(15.5+i,top+1); key(15.5+i,top+4);
      }
      key(16.5,top+3);
      if (fn) {
        keys += ring(16*unit+3,3+unit/2,unit*0.4);
        key(16.55,0,1.95);
      }
    }
    if (pad) {
      for (let x=19;x<23;x++) key(x,top);
      for (let y=1;y<4;y++) for (let x=19;x<22;x++) key(x,top+y);
      key(19,top+4,2); key(21,top+4); key(22,top+1,1,2); key(22,top+3,1,2);
    }
    drawing = `<g transform="translate(${(175-width)/2} ${(73-height)/2})">${box(0,0,width,height,4)}<g stroke-width="0.95">${keys}</g></g>`;
  } else if (category === 'g502') {
    const body = [
      'M87 3C70 3 65 15 65 30C65 45 67 69 87 69C107 69 109 45 109 30C109 15 104 3 87 3Z',
      'M86 3Q69 3 68 14L67 31Q68 42 61 48Q57 54 68 59L78 67Q88 73 100 65Q114 55 111 33L107 14Q105 3 86 3Z',
      'M87 4C70 4 63 13 65 27L69 38C69 43 63 48 67 56C75 74 99 74 107 56C111 48 105 43 105 38L109 27C111 13 104 4 87 4Z',
      'M88 4L73 7L65 19L67 33L63 47L68 60L81 68H95L107 57L111 38L107 17L101 7Z'
    ];
    drawing = `<path d="${body[variant]}"/>` + line('M87 5V11M87 26V32M68 26Q87 38 107 26') +
      box(83.5,11,7,15,3.5) + line('M85.5 16H88.5M85.5 20H88.5');
    if (variant) drawing += line('M71 30Q77 43 70 54M74 34L75 39M75 43L74 48');
    if (variant === 1 || variant === 3) drawing += box(84,36,6,5,1.5)+line('M103 32Q98 46 103 55');
    if (variant === 3) drawing += line('M74 55L82 63H94L101 55M71 21L75 12L80 10');
  } else if (category === 'audio') {
    const radius = [7,3,10,5][variant];
    drawing = line('M57 42V32C57 -6 118 -6 118 32V42M62 36V31C62 0 113 0 113 31V36') +
      box(53,34,13,24,6)+box(109,34,13,24,6)+box(61,30,13,32,radius)+box(101,30,13,32,radius);
    if (variant % 2) drawing += line('M58 48Q51 66 80 66') + box(79,63,12,6,3);
    if (variant > 1) drawing += line('M68 15Q87 27 107 15M66 36V55M109 36V55');
  } else if (category === 'display') {
    const w = [138,96,116,150][variant];
    const h = [52,58,50,45][variant];
    const x = (175-w)/2, y = (73-h)/2 - 4;
    drawing = box(x,y,w,h,variant+3) + box(x+4,y+4,w-8,h-8,2);
    if (variant%2) drawing += line(`M80 ${y+h}L77 69H98L95 ${y+h}`);
    else drawing += line(`M${x+12} ${y+h}v4h12v-4M${x+w-24} ${y+h}v4h12v-4`);
    drawing += ring(x+25,y+h/2,12)+line(`M${x+25} ${y+h/2-7}v7l5 3M${x+46} ${y+h/2-6}h${w-62}M${x+46} ${y+h/2+2}h${w-72}M${x+46} ${y+h/2+10}h${w-80}`);
  } else {
    drawing = '<path d="M66 13Q51 11 46 29L40 53Q38 70 51 63L67 48H108L124 63Q137 70 135 53L129 29Q124 11 109 13L99 17H76Z"/>' +
      line('M58 25H64V31H70V37H64V43H58V37H52V31H58Z') +
      ring(114,25,3)+ring(122,33,3)+ring(106,33,3)+ring(114,41,3);
    if (variant%2) drawing += ring(80,40,5)+ring(95,40,5);
    else drawing += box(76,25,23,11,3);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 175 73" fill="var(--shell)" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawing}</svg>`;
}


'use strict';
// У каждой модели одна схема для выбора и итога. Для примеров без схемы берётся значок категории.
const standardCatalog=[
 {id:'kb',tab:'keyboard',name:'Клавиатура',models:[{id:'kd',name:'KD87A + NumPad',parts:revs,art:'kb'}]},
 {id:'g502',tab:'mouse',name:'Мышь',models:[{id:'g502',name:'Logitech G502 LIGHTSPEED',parts:['g502'],art:'g502'}]},
 {id:'audio',tab:'headphones',name:'Наушники',models:[{id:'audio',name:'HS5',parts:['audio'],art:'audio'}]},
 {id:'display',tab:'trofeo',name:'Дисплей',models:[{id:'display',name:'Thermalright Trofeo Vision',parts:['display'],art:'display'}]}
];
let categories,deviceOrder,expanded,historySteps,forwardSteps,filter='';
const originalKeys=[...keys];
const accepted=new Set(),review=new Set();
let currentDevice;
function setCatalog(demo){
 expanded=demo;
 const list=standardCatalog.map(c=>({...c,models:[...c.models]}));
 for(const k of keys)if(!originalKeys.includes(k))delete parts[k];
 keys.splice(0,keys.length,...originalKeys);
 if(demo){
   list.push({id:'extra',name:'Аксессуары',models:[]});
   for(const c of list){
     const n=c.id==='extra'?3:9;
     for(let i=c.models.length+1;i<=n;i++){
       const k=c.id+'Demo'+i;
       const name=(c.id==='extra'?'Аксессуар':c.name)+' '+String(i).padStart(2,'0');
       parts[k]={name,art:c.id==='extra'?'box':c.id,size:300+110*i,version:'1.0.0'};
       keys.push(k);c.models.push({id:k,name,parts:[k],example:true});
     }
   }
 }
 deviceOrder=list.map(c=>c.id);
 categories=Object.fromEntries(list.map(c=>[c.id,{...c,parts:c.models.flatMap(m=>m.parts)}]));
}
setCatalog(false);
function resetChoices(){
 currentDevice=deviceOrder[0];accepted.clear();review.clear();historySteps=[];forwardSteps=[];filter='';
}
function choicesReady(){return deviceOrder.every(id=>accepted.has(id))}
function activeParts(id){return categories[id].parts.filter(k=>selected.includes(k))}
function setParts(id,list){
 selected=keys.filter(k=>categories[id].parts.includes(k)?list.includes(k):selected.includes(k));
}
function changedDevices(changed){
 const affected=deviceOrder.filter(id=>categories[id].parts.some(k=>changed.includes(k)||revs.includes(k)&&changed.some(c=>c==='kd'||c==='num')));
 for(const id of affected){
   if(accepted.has(id)||review.has(id)){
     review.add(id);accepted.delete(id);
   }else setParts(id,connected());
 }
 if(view==='pick')openChoice(affected[0],false);
 else render();
 report(affected.some(k=>review.has(k))?'Подключение изменилось. Проверьте прежний выбор.':'Подключение обновлено.');
}
function openChoice(id,remember=true){
 if(!deviceOrder.includes(id))return;
 if(remember&&currentDevice!==id){historySteps.push(currentDevice);forwardSteps=[]}
 currentDevice=id;filter='';go('choose');
}
function previousChoice(){
 if(view==='pick')openChoice(currentDevice,false);
 else if(historySteps.length){forwardSteps.push(currentDevice);openChoice(historySteps.pop(),false)}
}
function markChoice(){
 accepted.add(currentDevice);review.delete(currentDevice);
 const scroll=$('.modelList')?.scrollTop||0;
 repaint();filterModels(filter);
 $('.modelList').scrollTop=scroll;
}
function chooseOption(which){
 const id=currentDevice,group=categories[id].parts;
 if(which==='none')setParts(id,[]);
 else if(which==='detect')setParts(id,connected());
 else if(which==='all')setParts(id,group);
 else if(group.includes(which)){
   const existing=activeParts(id);
   setParts(id,existing.includes(which)?existing.filter(k=>k!==which):[...existing,which]);
 }else return;
 markChoice();
}
function selectModel(key){
 const model=categories[currentDevice].models.find(m=>m.id===key);
 if(!model)return;
 const remove=model.parts.some(k=>selected.includes(k));
 let next=model.parts.filter(k=>connected().includes(k));
 if(!remove&&model.parts.length>1&&!next.length){
   report('Выберите ревизию GAM или GMS в строке модели.');
   stage.querySelector('[data-act="option:'+model.parts[0]+'"]')?.focus();return;
 }
 if(!next.length)next=model.parts;
 selected=keys.filter(k=>model.parts.includes(k)?!remove&&next.includes(k):selected.includes(k));
 markChoice();
}
function acceptChoice(){
 if(view!=='choose')return;
 accepted.add(currentDevice);review.delete(currentDevice);
 if(forwardSteps.length){historySteps.push(currentDevice);openChoice(forwardSteps.pop(),false);return}
 if(choicesReady()){go('pick');return}
 const pos=deviceOrder.indexOf(currentDevice);
 const next=[...deviceOrder.slice(pos+1),...deviceOrder.slice(0,pos)].find(id=>!accepted.has(id));
 openChoice(next);
}
function counted(n){return n+' '+(n%100>=11&&n%100<=14?'моделей':n%10===1?'модель':n%10>=2&&n%10<=4?'модели':'моделей')}
function deviceTab(id){
 const d=categories[id],active=id===currentDevice;
 const n=d.models.filter(m=>m.parts.some(k=>selected.includes(k))).length;
 const status=review.has(id)?'Проверить выбор':accepted.has(id)?(n?'Выбрано · '+n:'Пропущено'):counted(d.models.length);
 const mark=review.has(id)?icon('info'):accepted.has(id)?icon('check'):'';
 return `<button type="button" id="navBtn-${id}" data-act="device:${id}" aria-pressed="${active}" aria-controls="choicePanel">
   <span class="device-selector-icon">${d.tab?$('#nav-'+d.tab).innerHTML:icon('box')}</span>
   <span class="device-selector-copy"><strong>${d.name}</strong><small>${status}</small></span>
   ${mark?'<span class="decision '+(review.has(id)?'pending':'')+'">'+mark+'</span>':''}
 </button>`;
}
function modelDrawing(m,category){
 const source=m.art&&document.getElementById(m.art);
 const fallback=document.getElementById('nav-'+categories[category].tab);
 const example=m.example?exampleDrawing(category,m.id):null;
 const svg=source?.innerHTML||example||fallback?.innerHTML||icon('box');
 return `<span class="modelPreview ${source?m.art:example?'example':'generic'}" aria-hidden="true">${svg}</span>`;
}
function modelRow(m){
 const ids=m.parts.filter(k=>selected.includes(k)),on=!!ids.length;
 const kb=m.id==='kd',mixed=on&&ids.length!==m.parts.length;
 const labels={g502:['Подключена','Не подключена'],audio:['Подключены','Не подключены'],display:['Подключён','Не подключён'],kb:['Подключена','Не подключена'],extra:['Подключён','Не подключён']};
 const state=labels[currentDevice]||['Подключено','Не подключено'];
 const status=kb?revCaption('kd')+revCaption('num')||dot('Не подключены',false):dot(state[devices[m.id]?0:1],devices[m.id]);
 const variants=m.parts.length>1?m.parts.map(k=>btn('option:'+k,(ids.includes(k)?icon('check'):icon('plus'))+k.toUpperCase(),'variant','aria-pressed="'+ids.includes(k)+'" aria-label="Ревизия '+k.toUpperCase()+'"')).join(''):'';
 const amount=ids.length?sum(ids):m.parts.length===1?sum(m.parts):0;
 return `<div class="modelRow ${on?'chosen':''} ${variants?'withOptions':''}" data-model="${m.id}">
   <button type="button" class="modelMain" data-act="model:${m.id}" role="checkbox" aria-checked="${mixed?'mixed':on}" aria-label="${m.name}">
     <span class="modelName"><strong>${m.name}</strong>${tick(on,mixed)}</span>
     ${variants?'<span class="status">'+status+'</span>':''}
     ${modelDrawing(m,currentDevice)}
   </button>
   <div class="modelDetails">
     ${variants?'<div class="variants">'+variants+'</div>':'<span class="status">'+status+'</span>'}
     <span class="num">${amount?fmt(amount):'—'}</span>
   </div>
 </div>`;
}
function filterModels(term){
 const input=$('#model-search');
 if(!input)return;
 filter=term;input.value=term;
 const token=term.trim().toLowerCase();
 let count=0;
 for(const row of stage.querySelectorAll('.modelRow')){
   row.hidden=!row.textContent.toLowerCase().includes(token);
   if(!row.hidden)count++;
 }
 $('.noResults').hidden=count>0;
 $('.modelList').scrollTop=0;
}
document.addEventListener('input',e=>{if(e.target.id==='model-search')filterModels(e.target.value)});
function choose(){
 const id=currentDevice,d=categories[id],ids=activeParts(id);
 const caption=review.has(id)?'Подключение изменилось. Проверьте выбор.':id==='kb'&&unknown(devices).length?'Уточните ревизию по наклейке на устройстве.':'';
 const search=d.models.length>4?'<input type="search" id="model-search" aria-label="Поиск модели" placeholder="Найти модель" autocomplete="off">':'';
 const tabs=deviceOrder.map(deviceTab).join('');
 const all=d.models.length>1?btn('option:all','Выбрать все','quiet'):'';
 const none=btn('option:none',tick(!ids.length)+'Не устанавливать','skip','aria-pressed="'+(!ids.length)+'"');
 return `<div id="workspaceHeading">
   <nav class="device-switch" aria-label="Выбор устройства">${tabs}</nav>
   <h1>Выбор компонентов</h1>
 </div>
 <section class="box catalogBox" id="choicePanel" aria-labelledby="navBtn-${id}">
   <div class="line controlBar"><h2>Выберите модель</h2><div class="actions">${search}${all}${btn('option:detect',icon('plug')+'По подключению','quiet')}</div></div>
   ${caption?'<p class="attention">'+caption+'</p>':''}
   <div class="modelList ${d.models.length===1?'oneModel':'manyModels'}">${d.models.map(modelRow).join('')}<div class="noResults" hidden>Модель не найдена. ${btn('filter-clear','Сбросить поиск','link')}</div></div>
   <div class="line modelBottom">${none}<div class="row sum" aria-live="polite"><span>К загрузке</span><strong class="big">${fmt(sum(ids))}</strong></div></div>
 </section>
 <div class="line navigation"><span class="muted">${expanded?'Расширенный каталог · условные модели':''}</span>
   <div class="actions">${historySteps.length?btn('previous',icon('back')+'Назад','quiet'):''}${btn('accept','Далее'+icon('arrow'),'primary')}</div>
 </div>`;
}
function summaryCard(m){
 const ids=m.parts.filter(k=>selected.includes(k));
 if(!ids.length)return '';
 const sub=m.id==='kd'?ids.map(k=>k.toUpperCase()).join(' + '):m.example?'Пример модели':categories[m.category].name;
 const drawing=m.art?portrait(m.art):'<div class="art sample-icon">'+exampleDrawing(m.category,m.id)+'</div>';
 return `<article class="card chosen">
   <div class="line label"><h2>${m.name}</h2>${tick(true)}</div>${drawing}
   <div class="meta line"><span>${sub}</span><b class="num">${fmt(sum(ids))}</b></div></article>`;
}
document.addEventListener('keydown',e=>{
 if(!e.target.closest('.device-switch')||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
 e.preventDefault();
 const i=deviceOrder.indexOf(e.target.closest('button').dataset.act.split(':')[1]);
 const dest=e.key==='Home'?0:e.key==='End'?deviceOrder.length-1:(i+(e.key==='ArrowRight'?1:-1)+deviceOrder.length)%deviceOrder.length;
 openChoice(deviceOrder[dest]);$('#navBtn-'+currentDevice).focus();
});

function upgrade(){
 return `<section class="box focusbox">
   <div class="hero-icon">${icon('download')}</div>
   <h1>Обновление Центра управления</h1>
   <div class="row migration"><b>1.7.2</b>${icon('arrow')}<b class="golden">2.0.0</b></div>
   <p>После обновления выберите компоненты для своих устройств.</p>${br}
   <label class="row important"><input type="checkbox" id="wipe" checked>Удалить данные приложения</label>
   <p id="choiceNote">${wipeMessage(true)}</p>
   <div class="actions">${btn('reset','Отмена')+btn('start-upgrade','Установить','primary')}</div>
 </section>`;
}
const wipeMessage=v=>v?'При обновлении будут удалены все данные приложения, включая настройки, профили и макросы из папки Data. Восстановить их без резервной копии не получится.':'Папка Data и ваши настройки сохранятся. Из-за несовместимости со старой версией возможны сбои в работе приложения.';
const titles={install:'Установка компонентов',upgrade:'Обновление до 2.0.0',remove:'Удаление компонента',repair:'Восстановление компонента',update:'Обновление компонентов',rollback:'Возврат к предыдущей версии',add:'Установка компонентов',asset:'Загрузка по запросу'};
const stages=['Загружаем файлы','Проверяем контрольные суммы','Применяем изменения'];
function work(){
 const entries=flow.kind==='asset'?[addOns.find(a=>a.id===flow.ids[0]).name]:flow.ids.map(k=>parts[k].name);
 return `<section class="box focusbox">
   <div class="hero-icon">${icon(flow.total?'download':'layers')}</div>
   <h1>${titles[flow.kind]}</h1><p>${entries.join(' · ')}</p>
   <div class="meter"><div class="line"><strong id="phase" role="status"></strong><b id="percent" class="golden"></b></div>
   <progress class="wide" id="progress" max="100" value="0"></progress>
   <div class="line small muted"><span>${flow.total?'Загрузка':'Локальная операция'}</span><span class="num" id="bytes"></span></div></div>
   <div class="actions">${btn('cancel','Отмена')}</div>
 </section>`;
}
function fail(){
 const reason=flow.offline?'Нет подключения к интернету':'Не совпала контрольная сумма';
 const msg=flow.offline?'Загрузка не началась. Включите доступ к интернету в сценариях и повторите попытку.':'Проверка обнаружила повреждённый файл. Загрузка отменена, прежние компоненты и настройки сохранены.';
 return `<section class="box focusbox"><div class="hero-icon">${icon('info')}</div>
 <h1>${reason}</h1><p>${msg}</p>
 <div class="actions">${btn('cancel','Вернуться')+btn('retry','Повторить','primary')}</div></section>`;
}
const embedded = new URLSearchParams(location.search).get("embedded") === "1" && window.parent !== window;
const scenarioButton = $('#demo');
const themeKey = 'medved-demo-theme-preference';
let preferredTheme;
function done(){
 return `<section class="box focusbox">
 <div class="hero-icon ok">${icon('check')}</div>
 <h1>Центр управления готов</h1>
 <p>${installed.length?'Компоненты установлены. Вы можете управлять ими в настройках.':'Устройства можно добавить позже в настройках.'}</p>${br}
 ${['core',...installed].map(k=>'<div class="line field"><span class="mini"><span class="green mini">'+icon('check')+'</span>'+parts[k].name+'</span><span class="muted">'+versions[k]+'</span></div>').join('')}
 <div class="actions">${btn('manage','Управление компонентами '+icon('arrow'),embedded?'':'primary')}
 ${embedded?btn('open-app','Открыть Центр управления '+icon('arrow'),'primary'):''}</div></section>`;
}
function start(kind,ids,total,wipe=false){
 clearInterval(job);
 const origin=view==='fail'?flow.origin:view;
 flow={kind,ids,total,origin,wipe,offline:!online&&total>0};
 if(flow.offline){go('fail');return}
 if(!total&&kind==='install'){commit();return}
 go('work');
 const speed=4,begin=performance.now(),duration=(total?3300:1200)/speed;
 function step(){
   const value=Math.min(100,Math.floor((performance.now()-begin)*100/duration));
   $('#phase').textContent=total?stages[value<68?0:value<90?1:2]:titles[kind];
   $('#percent').textContent=value+' %';$('#progress').value=value;
   $('#bytes').textContent=total?fmt(Math.round(total*Math.min(value/68,1)))+' из '+fmt(total):'';
   if(total&&fault&&value>=82){clearInterval(job);fault=false;go('fail');return}
   if(value>=100){clearInterval(job);commit()}
 }
 step();job=setInterval(step,65/speed);
}
function cancel(){
 clearInterval(job);
 const {origin,wipe}=flow;flow=null;go(origin);
 if(origin==='upgrade')setWipe(wipe);
 report('Изменения не применены.');
}
function setWipe(wipe){$('#wipe').checked=wipe;$('#choiceNote').textContent=wipeMessage(wipe)}
function commit(){
 const {kind,ids,wipe}=flow,k=ids[0];flow=null;
 if(kind==='upgrade'){
   selected=connected();resetChoices();go('choose');report(wipe?'2.0.0 · Новая папка Data':'2.0.0 · Папка Data сохранена');return;
 }
 if(kind==='asset'){
   addons.push(k);
 }else if(kind==='remove'){
   installed=installed.filter(it=>it!==k);
   delete versions[k];delete previous[k];
   addons=addons.filter(id=>compatible(addOns.find(a=>a.id===id),installed));
 }else if(kind==='install'||kind==='add'){
   installed=keys.filter(id=>installed.includes(id)||ids.includes(id));
   ids.forEach(id=>versions[id]=parts[id].version);
   if(kind==='install'){go('done');return}
 }else if(kind==='rollback'){
   versions[k]=previous[k];delete previous[k];
 }else if(kind==='update'){
   for(const id of ids){previous[id]=versions[id];versions[id]=parts[id].next}
 }
 go('manage');
 if(kind==='asset')extras();
 report(({asset:'Файлы добавлены в локальный комплект.',repair:'Компонент восстановлен.',remove:'Компонент удалён. Настройки в Data сохранены.',add:'Установка завершена.',update:'Обновление завершено.',rollback:'Прежняя версия восстановлена.'})[kind]);
}
function conditions(){online=$('#net').checked;fault=$('#bad').checked}
function setup(onScreen){
 setCatalog(false);
 init(onScreen,onScreen==='manage'?{...defaults(),num:'gam'}:defaults());
}
function dispatch(act){
 const [action,arg,idlist,number]=act.split(':');
 switch(action){
 case 'theme': {
   const light=document.documentElement.classList.toggle('light');
   preferredTheme=light?'light':'dark';
   try { localStorage.setItem(themeKey,preferredTheme); }
   catch { /* The theme still applies for this page. */ }
   if(embedded)window.parent.postMessage({type:'medved-demo-theme-change',theme:preferredTheme},'*');
   header();break;
 }
 case 'close':modal.close();break;
 case 'extras':extras();break;
 case 'scenarios':if(!embedded)scenario();break;
 case 'change':if($('#net'))conditions();change();break;
 case 'reset':setup('choose');break;
 case 'catalog':setCatalog(true);init();break;
 case 'device':openChoice(arg);break;
 case 'model':selectModel(arg);break;
 case 'filter-clear':filterModels('');$('#model-search').focus();break;
 case 'option':chooseOption(arg);break;
 case 'accept':acceptChoice();break;
 case 'previous':previousChoice();break;
 case 'preset':setup('manage');break;
 case 'swap':
   setup('manage');deviceEvent({...devices,kd:'gms'});break;
 case 'update172':setup('upgrade');break;
 case 'conditions':
   conditions();modal.close();
   if(view==='manage')render();
   report((online?'В сети':'Без интернета')+(fault?' · Следующая загрузка с ошибкой':''));break;
 case 'apply-devices':applyDevices();break;
 case 'unknown':unknownPrompt();break;
 case 'resolve':resolveRevisions();break;
 case 'install':if(view==='pick'&&choicesReady())start('install',[...selected],sum(selected));break;
 case 'start-upgrade':start('upgrade',['core'],parts.core.size,$('#wipe').checked);break;
 case 'cancel':cancel();break;
 case 'retry':start(flow.kind,flow.ids,flow.total,flow.wipe);break;
 case 'manage':fresh=false;go('manage');break;
 case 'open-app': {
   if (!embedded || view !== 'done') break;
   const device=hasKB(installed)?'keyboard':installed.includes('g502')?'mouse':
     installed.includes('audio')?'headphones':installed.includes('display')?'trofeo':'keyboard';
   window.parent.postMessage({type:'medved-install-complete',device},'*');
   break;
 }
 case 'section':managementPage=arg;repaint();break;
 case 'options':options(arg);break;
 case 'later':modal.close();break;
 case 'add-new':start('add',pending,sizeFor(pending));break;
 case 'show-new':pending=connected().filter(k=>!installed.includes(k));if(pending.length)promptNew();break;
 case 'all-updates':if(managementPage==='updates'&&updates().length)confirmation('update',updates());break;
 case 'asset':start('asset',[arg],addOns.find(a=>a.id===arg).size);break;
 case 'update':case 'add':case 'repair':case 'remove':case 'rollback':confirmation(action,[arg]);break;
 case 'commit':start(arg,idlist.split(','),Number(number));break;
 }
}
document.addEventListener('change',ev=>{
 if(ev.target.id==='wipe')setWipe(ev.target.checked);
 if(ev.target.id.startsWith('revision-'))modal.querySelector('[data-act="resolve"]').disabled=unknown(devices).some(k=>!$('#revision-'+k).value);
});
document.addEventListener('click',ev=>{
 const button=ev.target.closest('button[data-act]');
 if(button&&!button.disabled)dispatch(button.dataset.act);
});
modal.addEventListener('click',ev=>{
 if(ev.target!==modal)return;
 const r=modal.getBoundingClientRect();
 if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)modal.close();
});
try {
 const saved=localStorage.getItem(themeKey);
 if(['light','dark'].includes(saved))preferredTheme=saved;
} catch { /* The original dark theme is the default. */ }
document.documentElement.classList.toggle('light', preferredTheme === 'light');
if(embedded)scenarioButton?.remove();
init();
if (embedded) {
 document.documentElement.dataset.embedded = "true";
 window.addEventListener("message", event => {
   const { type, theme, demoTheme } = event.data ?? {};
   if (event.source !== window.parent || type !== "medved-demo-theme" || !["light", "dark"].includes(theme)) return;
   if (["light", "dark"].includes(demoTheme)) preferredTheme = demoTheme;
   document.documentElement.classList.toggle("light", (preferredTheme ?? theme) === "light");
   header();
 });
 let height = 0;
 new ResizeObserver(() => {
   const current = Math.ceil(document.body.getBoundingClientRect().height);
   if (current === height) return;
   height = current;
   window.parent.postMessage({ type: "medved-demo-height", height }, "*");
 }).observe(document.body);
}
