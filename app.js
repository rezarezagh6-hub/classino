const socket = io();
const $ = id => document.getElementById(id);
let teacher = false, locked = false;
$('join').onclick = () => socket.emit('join-class', {
  name: $('name').value.trim(), code: $('code').value.trim(),
  teacherPassword: $('teacherPassword').value
});
socket.on('join-error', msg => $('error').textContent = msg);
socket.on('joined', data => {
  teacher = data.isTeacher; locked = data.chatLocked;
  $('login').hidden = true; $('classroom').hidden = false;
  $('lock').hidden = !teacher; updateLock();
});
socket.on('chat-message', m => { const p=document.createElement('p'); p.textContent=`${m.name}: ${m.text}`; $('messages').appendChild(p); });
socket.on('notice', m => { const p=document.createElement('p'); p.textContent=m; $('messages').appendChild(p); });
socket.on('chat-lock', v => { locked=v; updateLock(); });
function updateLock(){ $('lock').textContent = locked ? 'بازکردن گفت‌وگو' : 'قفل‌کردن گفت‌وگو'; $('message').disabled = locked && !teacher; $('send').disabled = locked && !teacher; }
$('send').onclick = send;
$('message').addEventListener('keydown', e => { if(e.key==='Enter') send(); });
function send(){ const v=$('message').value.trim(); if(v){socket.emit('chat-message',v);$('message').value='';} }
$('lock').onclick = () => socket.emit('set-chat-lock',!locked);
$('file').onchange = async e => {
  const f=e.target.files[0]; if(!f)return;
  const data=new FormData(); data.append('file',f);
  const r=await fetch('/api/upload',{method:'POST',body:data});
  const result=await r.json();
  if(r.ok){const a=document.createElement('a');a.href=result.url;a.textContent=result.name;a.target='_blank';$('files').appendChild(a);}
  e.target.value='';
};
const canvas=$('board'),ctx=canvas.getContext('2d'); let drawing=false,last=null;
function point(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};}
canvas.addEventListener('pointerdown',e=>{if(!teacher)return;drawing=true;last=point(e);});
canvas.addEventListener('pointermove',e=>{if(!drawing||!teacher)return;const p=point(e);draw(last,p);socket.emit('board-stroke',{a:last,b:p});last=p;});
window.addEventListener('pointerup',()=>drawing=false);
function draw(a,b){ctx.strokeStyle='#148653';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
socket.on('board-stroke',s=>draw(s.a,s.b));
