import { adhkar } from './data.js';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import './style.css';

const $ = (id) => document.getElementById(id);
const store = {
 get(key, fallback) { try { const v=localStorage.getItem(key); return v===null?fallback:JSON.parse(v); } catch { return fallback; } },
 set(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
};
let completed = store.get('completed', {});
let favorites = store.get('favorites', []);
let tasbeeh = store.get('tasbeeh', 0);
let activeView = 'home';
let toastTimer;

function toast(message) {
 const el=$('toast'); el.textContent=message; el.classList.add('show');
 clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),2600);
}
function todayKey(){ return new Date().toLocaleDateString('en-CA'); }
function dayDone(){ return Object.keys(completed).filter(k=>k.startsWith(todayKey()+':')).length; }
function renderProgress(){
 const today=adhkar.filter(a=>a.group==='morning'||a.group==='evening');
 const total=today.length; const done=dayDone(); const percent=Math.min(100,Math.round(done/total*100));
 $('progress-percent').textContent=percent+'%'; $('progress-bar').style.width=percent+'%';
 $('done-count').textContent=done+' ذكر مكتمل'; $('total-count').textContent=total+' إجمالي';
 $('progress-caption').textContent=percent===100?'أحسنت، أتممت أذكار اليوم':'واصل وردك اليومي';
}
function renderList(view){
 activeView=view;
 const list=$('dhikr-list'); list.innerHTML='';
 const data=view==='favorites'?adhkar.filter(a=>favorites.includes(a.id)):view==='all'?adhkar:adhkar.filter(a=>a.group===view);
 $('screen-title').textContent=view==='morning'?'أذكار الصباح':view==='evening'?'أذكار المساء':view==='favorites'?'الأذكار المفضلة':'جميع الأذكار';
 if(!data.length){list.innerHTML='<div class="empty-state">لا توجد أذكار هنا بعد. أضف الأذكار إلى المفضلة بالضغط على ♡.</div>';return;}
 data.forEach(item=>{
  const key=todayKey()+':'+item.id; const count=completed[key]||0; const finished=count>=item.count;
  const card=document.createElement('article'); card.className='dhikr-card'+(finished?' is-done':'');
  const title=document.createElement('div'); title.className='dhikr-title'; title.innerHTML='<h3></h3><button class="fav-btn" aria-label="إضافة للمفضلة">'+(favorites.includes(item.id)?'♥':'♡')+'</button>'; title.querySelector('h3').textContent=item.title;
  title.querySelector('button').addEventListener('click',()=>{favorites=favorites.includes(item.id)?favorites.filter(x=>x!==item.id):[...favorites,item.id];store.set('favorites',favorites);renderList(view);});
  const text=document.createElement('p');text.className='dhikr-text';text.textContent=item.text;
  const explain=document.createElement('p');explain.className='dhikr-explain';explain.textContent='الشرح: '+item.explain;
  const source=document.createElement('small');source.className='source';source.textContent='المصدر: '+item.source+' • التكرار: '+item.count;
  const footer=document.createElement('div');footer.className='dhikr-footer';
  const counter=document.createElement('span');counter.className='counter';counter.textContent=count+' / '+item.count;
  const button=document.createElement('button');button.className='repeat-btn';button.textContent=finished?'✓ مكتمل':'تسبيح الذكر';
  button.disabled=finished;
  button.addEventListener('click',()=>{completed[key]=Math.min(item.count,(completed[key]||0)+1);store.set('completed',completed);renderList(view);renderProgress();});
  footer.append(counter,button);card.append(title,text,explain,source,footer);list.append(card);
 });
}
function showView(view){
 if(view==='settings'){showSettings();return;}
 if(view==='home'){ $('app').classList.remove('hidden');$('detail-screen').classList.add('hidden');$('settings-screen').classList.add('hidden');activeView='home';return;}
 $('app').classList.add('hidden');$('settings-screen').classList.add('hidden');$('detail-screen').classList.remove('hidden');renderList(view);
}
function showSettings(){ $('app').classList.add('hidden');$('detail-screen').classList.add('hidden');$('settings-screen').classList.remove('hidden'); }
document.querySelectorAll('[data-view]').forEach(btn=>btn.addEventListener('click',()=>showView(btn.dataset.view)));
$('settings-open').addEventListener('click',showSettings);
$('settings-back').addEventListener('click',()=>showView('home'));
$('back-home').addEventListener('click',()=>showView('home'));

$('tasbeeh-count').textContent=tasbeeh;
$('tasbeeh-add').addEventListener('click',()=>{tasbeeh++;store.set('tasbeeh',tasbeeh);$('tasbeeh-count').textContent=tasbeeh;});
$('tasbeeh-reset').addEventListener('click',()=>{tasbeeh=0;store.set('tasbeeh',tasbeeh);$('tasbeeh-count').textContent=tasbeeh;});

function parseTime(value){const [hour,minute]=value.split(':').map(Number);return {hour,minute};}
async function scheduleReminders(){
 if(!Capacitor.isNativePlatform()){toast('الإشعارات اليومية تعمل بعد تثبيت التطبيق على أندرويد.');return;}
 const enabled=$('notifications-enabled').checked;
 try{
  await LocalNotifications.cancel({notifications:[{id:101},{id:102}]});
  if(!enabled){store.set('notificationSettings',{enabled:false});toast('تم إيقاف الإشعارات.');return;}
  let permission=await LocalNotifications.checkPermissions();
  if(permission.display!=='granted') permission=await LocalNotifications.requestPermissions();
  if(permission.display!=='granted'){toast('لم يتم منح إذن الإشعارات.');return;}
  const morning=parseTime($('morning-time').value), evening=parseTime($('evening-time').value);
  await LocalNotifications.schedule({notifications:[
   {id:101,title:'حان وقت أذكار الصباح ☀',body:'ابدأ يومك بذكر الله وطمأنينة القلب.',schedule:{on:{hour:morning.hour,minute:morning.minute},repeats:true,allowWhileIdle:true},smallIcon:'ic_stat_icon_config_sample'},
   {id:102,title:'حان وقت أذكار المساء ☾',body:'اختم يومك بذكر الله وحمده.',schedule:{on:{hour:evening.hour,minute:evening.minute},repeats:true,allowWhileIdle:true},smallIcon:'ic_stat_icon_config_sample'}
  ]});
  store.set('notificationSettings',{enabled:true,morning:$('morning-time').value,evening:$('evening-time').value});
  toast('تم حفظ مواعيد الإشعارات اليومية.');
 }catch(error){console.error(error);toast('تعذر ضبط الإشعارات. تحقق من أذونات التطبيق.');}
}
const saved=store.get('notificationSettings',{enabled:true,morning:'06:00',evening:'17:00'});
$('notifications-enabled').checked=saved.enabled;
$('morning-time').value=saved.morning;$('evening-time').value=saved.evening;
$('save-notifications').addEventListener('click',scheduleReminders);
$('reset-progress').addEventListener('click',()=>{if(confirm('هل تريد إعادة ضبط تقدم الأذكار؟')){completed={};store.set('completed',completed);renderProgress();toast('تمت إعادة ضبط التقدم.');}});

$('ota-update').addEventListener('click',async()=>{
 const status=$('ota-status'); const button=$('ota-update');
 if(!Capacitor.isNativePlatform()){status.textContent='تحديث OTA يعمل على نسخة أندرويد المثبتة فقط.';return;}
 button.disabled=true;status.textContent='جارٍ قراءة حالة حزمة التطبيق...';
 try{
  const bundle=await CapacitorUpdater.current();
  status.textContent='الحزمة الحالية: '+(bundle?.version||bundle?.id||'الإصدار المثبت')+'. خدمة Capgo تتحقق تلقائياً وفق إعدادات القناة عند تشغيل التطبيق؛ تأكد من رفع إصدار جديد إلى قناة التطبيق.';
  toast('تم فحص حالة حزمة التطبيق.');
 }catch(error){console.error(error);status.textContent='تعذر قراءة حالة التحديث. تحقق من تثبيت إضافة Capgo وإعدادها في نسخة Android.';toast('تعذر قراءة حالة OTA.');}
 finally{button.disabled=false;}
});

$('today-label').textContent=new Intl.DateTimeFormat('ar',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
$('date-pill').textContent=new Intl.DateTimeFormat('ar',{day:'numeric',month:'short'}).format(new Date());
renderProgress();
if(Capacitor.isNativePlatform()){CapacitorUpdater.notifyAppReady().catch(console.warn);}
