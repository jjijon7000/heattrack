'use strict';
const BASE = 'https://hyyirzncvhvmtirqzrnc.supabase.co/rest/v1/';
const KEY = 'sb_publishable_PKlR-zaFacH5vxZTZAOEPg_T7lX6SGL';
const $ = id => document.getElementById(id);
const fields = ['heater_temp_c','center_temp_c','far_temp_c'];
const valid = n => typeof n === 'number' && Number.isFinite(n);
let unit = 'C', rows = [], events = [], latest = null, failure = false, busy = false, chart = null, loaded = false;
const freshLimit = 60000;
try { if (localStorage.getItem('heattrack-unit') === 'F') unit = 'F'; } catch (_) {}
const convert = n => unit === 'F' ? n * 1.8 + 32 : n;
const temp = n => valid(n) ? `${convert(n).toFixed(1)}°${unit}` : '—';
const dateText = stamp => new Date(stamp).toLocaleString();
function ago(stamp) { const s = Math.max(0, Math.floor((Date.now()-Date.parse(stamp))/1000)); if(s<60)return 'Just now'; if(s<3600)return `${Math.floor(s/60)} min ago`; if(s<86400)return `${Math.floor(s/3600)} hr ago`; return `${Math.floor(s/86400)} d ago`; }
function set(id, text, tone='') { const el=$(id); el.textContent=text; el.className=(fields.some((_,i)=>['heater','center','far'][i]===id)?'reading ':'')+tone; }
function tone(n) { if(!valid(n))return 'bad'; if(valid(latest?.threshold_c)&&n<latest.threshold_c)return 'bad'; if(valid(latest?.warning_threshold_c)&&n<latest.warning_threshold_c)return 'warn'; return 'good'; }
function render() {
  $('celsius').setAttribute('aria-pressed', String(unit==='C')); $('fahrenheit').setAttribute('aria-pressed',String(unit==='F'));
  const age=latest?Date.now()-Date.parse(latest.created_at):Infinity;
  const fresh=!!latest&&age>=-60000&&age<=freshLimit&&!failure;
  const connection=$('connection'); connection.className='pill '+(fresh?'good':failure?'bad':'warn'); connection.textContent=fresh?'● Live readings':failure?'● Database unavailable':!loaded?'Connecting…':latest?'● Data not recent':'● No device readings';
  $('updated').textContent=latest?'Last reading: '+dateText(latest.created_at):'Waiting for readings';
  const vals=fields.map(f=>latest?.[f]); vals.forEach((v,i)=>set(['heater','center','far'][i],latest?valid(v)?temp(v):'Sensor error':'—',latest?tone(v):'neutral'));
  const good=vals.filter(valid); const min=good.length?Math.min(...good):null;
  set('minimum',temp(min),latest?tone(min):'neutral');
  const status=latest?.heating_status; const statusMap={'NORMAL':'Normal','WARNING':'Warning','LOW TEMP':'Low temperature','SENSOR ERR':'Sensor error','STARTING':'Starting'};
  set('status',fresh?(statusMap[status]||status||'Unknown'):latest?'Stale / unavailable':'—',fresh?(latest.alert||latest.sensor_error?'bad':status==='WARNING'?'warn':'good'):'neutral');
  $('thresholds').textContent=latest?`Low: ${temp(latest.threshold_c)} · Warning: ${temp(latest.warning_threshold_c)}`:'Waiting for device thresholds';
  const rate=latest?.cooling_rate_c_per_hour; set('rate',fresh&&valid(rate)?`${(rate*(unit==='F'?1.8:1)).toFixed(2)}°${unit}/h`:'—');
  const prediction=latest?.minutes_to_threshold; set('prediction',fresh&&valid(prediction)?prediction===0?'At threshold':`${Math.ceil(prediction)} min`:'—');
  set('last-wood',events.length?ago(events[0].created_at):'None recorded'); set('wood-count',valid(latest?.wood_count)?String(latest.wood_count):'—');
  const messages=[]; if(failure)messages.push('Database request failed. Displayed values may be outdated.'); else if(loaded&&!fresh)messages.push('No recent device reading. Check ESP32 power and network.'); if(fresh&&latest.alert)messages.push('Low temperature reported by the device. Check greenhouse heating.'); if(fresh&&latest.sensor_error)messages.push('One or more temperature sensors are unavailable.'); if(fresh&&status==='WARNING')messages.push('Temperature approaching the device low threshold. Prepare wood if needed.'); if(fresh&&latest.alarm_acknowledged)messages.push('The device alarm has been acknowledged.');
  const notice=$('notice'); notice.hidden=!messages.length; notice.textContent=messages.join(' '); notice.className='notice'+(failure||(fresh&&(latest.alert||latest.sensor_error))?' bad':'');
  const list=$('events'); list.replaceChildren(); if(!events.length){const p=document.createElement('p');p.textContent=loaded?'No device wood additions recorded.':'Loading events…';list.append(p);} else events.forEach(e=>{const row=document.createElement('div');row.className='event';const label=document.createElement('span');label.textContent='🔥 Wood addition recorded';const time=document.createElement('time');time.dateTime=e.created_at;time.textContent=dateText(e.created_at);row.append(label,time);list.append(row);});
  renderChart();
}
function renderChart(){ const message=$('chart-message'); if(typeof Chart==='undefined'){message.hidden=false;message.textContent='Chart library unavailable. Readings above are still available.';return;} message.hidden=rows.length>0;message.textContent='No device readings in this time range.'; const datasets=fields.map((f,i)=>({label:['Heater','Center','Far end'][i],data:rows.map(r=>({x:Date.parse(r.created_at),y:valid(r[f])?convert(r[f]):null})),borderColor:['#86efac','#75baff','#fbbf24'][i],backgroundColor:['#86efac','#75baff','#fbbf24'][i],pointRadius:rows.length<100?2:0,borderWidth:2,spanGaps:false,tension:0})); datasets.push({label:'Low threshold',data:rows.map(r=>({x:Date.parse(r.created_at),y:valid(r.threshold_c)?convert(r.threshold_c):null})),borderColor:'#fca5a5',borderDash:[5,5],pointRadius:0,borderWidth:1});
const options={animation:false,responsive:true,maintainAspectRatio:false,parsing:false,normalized:false,interaction:{mode:'nearest',intersect:false},plugins:{legend:{labels:{color:'#a5b9ab',usePointStyle:true}},tooltip:{callbacks:{title:items=>items.length?new Date(items[0].parsed.x).toLocaleString():''}}},scales:{x:{type:'linear',ticks:{color:'#a5b9ab',maxTicksLimit:6,callback:v=>new Date(v).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})},grid:{color:'#2a4032'}},y:{title:{display:true,text:'Temperature (°'+unit+')',color:'#a5b9ab'},ticks:{color:'#a5b9ab'},grid:{color:'#2a4032'}}}};
if(!chart)chart=new Chart($('chart'),{type:'line',data:{datasets},options});else{chart.data.datasets=datasets;chart.options.scales.y.title.text='Temperature (°'+unit+')';chart.update('none');} $('chart-detail').textContent=rows.length?`${rows.length.toLocaleString()} readings in selected range${failure?' · last successful fetch':''}.`:' '; }
async function get(table,params){const url=BASE+table+'?'+new URLSearchParams(params);const response=await fetch(url,{headers:{apikey:KEY},cache:'no-store'});if(!response.ok)throw Error(`${table}: HTTP ${response.status}`);return response.json();}
// The firmware always populates heating_status; older manual Fahrenheit test rows do not.
async function history(hours){const cutoff=new Date(Date.now()-hours*3600000).toISOString();const all=[];let offset=0;for(;;){const page=await get('temperature_readings',{select:'id,created_at,heater_temp_c,center_temp_c,far_temp_c,threshold_c',heating_status:'not.is.null',created_at:'gte.'+cutoff,order:'created_at.desc,id.desc',limit:1000,offset});all.push(...page);if(page.length<1000)break;offset+=page.length;if(offset>=20000)break;}return all.reverse();}
async function refresh(){if(busy)return;busy=true;const range=$('range').value;try{const [current,wood,series]=await Promise.all([get('temperature_readings',{select:'*',heating_status:'not.is.null',order:'created_at.desc,id.desc',limit:1}),get('wood_additions',{select:'id,created_at,event_id',event_id:'not.is.null',order:'created_at.desc,id.desc',limit:20}),history(Number(range))]);latest=current[0]||null;events=wood;rows=series;failure=false;loaded=true;}catch(e){failure=true;console.error('HeatTrack:',e);}finally{busy=false;render();if(range!==$('range').value)refresh();}}
function setUnit(u){unit=u;try{localStorage.setItem('heattrack-unit',u);}catch(_){}render();}
$('celsius').addEventListener('click',()=>setUnit('C'));$('fahrenheit').addEventListener('click',()=>setUnit('F'));$('range').addEventListener('change',refresh);render();refresh();setInterval(refresh,10000);
