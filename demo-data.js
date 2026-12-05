'use strict';

const demoData = (() => {
 const isolated = new URLSearchParams(location.search).get('demo')==='1';
 const key = name => isolated ? name+'-presentation' : name;
 const studentKey = key('kpopk-students-v1');
 const studioKey = key('kpopk-studio-v1');
 let startFilled = isolated;
 try {
  startFilled ||= localStorage.getItem(studentKey)===null && localStorage.getItem(studioKey)===null;
 } catch { startFilled = true; }
 if (!startFilled) return {key};
 const now = new Date();
 const date = offset => {
  const value = new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset,12);
  return [value.getFullYear(),String(value.getMonth()+1).padStart(2,'0'),String(value.getDate()).padStart(2,'0')].join('-');
 };
 const day = (now.getDay()+6)%7;
 const trialDay = (day+1)%7;
 const from = date(-day);
 const until = date(13-day);
 const student = (id,name,birth,status,interests) => ({
  id,name,birth,status,interests,phone:'(11) 90000-0000',
  email:id+'@example.com',consultant:'Equipe de recepção'
 });
 const students = [
  student('demo-lia','Lia Aurora','2003-05-11','Matriculado',['K-pop']),
  student('demo-caio','Caio Horizonte','2001-09-18','Matriculado',['K-pop','Jazz Funk']),
  student('demo-maya','Maya Estelar','2005-04-09','Matriculado',['Jazz Funk']),
  student('demo-nina','Nina Sol','2004-11-21','Em aula experimental',['K-pop']),
  student('demo-noah','Noah Brisa','2003-08-15','Interessado',['Outra']),
  student('demo-iris','Íris Lua','2002-07-20','Matriculado',['K-pop']),
  {...student('demo-luca','Luca Vale','2013-06-12','Matriculado',['Outra']),
   phone:'',guardianName:'Marina Vale',guardianPhone:'(11) 90000-0001',guardianRelation:'Mãe'}
 ];
 const studio = {
  units:[{id:'central',name:'Unidade Central'},{id:'vila',name:'Unidade Vila'}],
  rooms:[
   {id:'espelho',name:'Sala Espelho',unit:'central',capacity:14},
   {id:'palco',name:'Sala Palco',unit:'central',capacity:12},
   {id:'som',name:'Sala Som',unit:'vila',capacity:8}
  ],
  areas:[{id:'dança',name:'Dança'},{id:'música',name:'Música'},{id:'outra',name:'Outra'}],
  modalities:[
   {id:'kpop',name:'K-pop',area:'dança'},{id:'jazz',name:'Jazz Funk',area:'dança'},
   {id:'hiphop',name:'Hip-hop',area:'dança'},{id:'canto',name:'Canto',area:'música'},
   {id:'teclado',name:'Teclado',area:'música'}
  ],
  teachers:[
   {id:'bella',name:'Bella Ritmo',modalities:['kpop','jazz']},
   {id:'leo',name:'Léo Passo',modalities:['kpop','hiphop']},
   {id:'clara',name:'Clara Harmonia',modalities:['canto','teclado']}
  ],
  classes:[
   {id:'kpop-inicio',name:'K-pop Iniciante',modality:'kpop',room:'espelho',teacher:'bella',capacity:10,type:'regular',
    slots:[{day:trialDay,start:'18:30',end:'19:30'},{day:(trialDay+3)%7,start:'18:30',end:'19:30'}],
    enrolled:['demo-lia','demo-caio'],trials:[{id:'demo-trial',student:'demo-nina',date:date(1),start:'18:30'}]},
   {id:'jazz-funk',name:'Jazz Funk',modality:'jazz',room:'palco',teacher:'bella',capacity:10,type:'regular',
    slots:[{day:2,start:'20:00',end:'21:00'}],enrolled:['demo-maya','demo-caio'],trials:[]},
   {id:'canto-base',name:'Canto em grupo',modality:'canto',room:'som',teacher:'clara',capacity:8,type:'regular',
    slots:[{day:3,start:'17:00',end:'18:00'}],enrolled:['demo-luca'],trials:[]},
   {id:'showcase',name:'Projeto Showcase',modality:'kpop',room:'palco',teacher:'leo',capacity:12,type:'project',from,until,
    slots:[{day:5,start:'15:00',end:'17:00'}],enrolled:['demo-iris'],trials:[]}
  ]
 };
 try {
  if(localStorage.getItem(studentKey)===null) localStorage.setItem(studentKey,JSON.stringify(students));
  if(localStorage.getItem(studioKey)===null) localStorage.setItem(studioKey,JSON.stringify(studio));
 } catch { /* Use the initial examples in memory if storage is unavailable. */ }
 return {key,students,studio};
})();
