'use strict';

const demoData = (() => {
 const isolated = new URLSearchParams(location.search).get('demo')==='1';
 const key = name => isolated ? name+'-presentation' : name;
 const studentKey = key('kpopk-students-v1');
 const studioKey = key('kpopk-studio-v1');
 const now = new Date();
 const date = offset => {
  const value = new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset,12);
  return [value.getFullYear(),String(value.getMonth()+1).padStart(2,'0'),String(value.getDate()).padStart(2,'0')].join('-');
 };
 const day = (now.getDay()+6)%7;
 const trialDay = (day+1)%7;
 const from = date(-day);
 const until = date(13-day);
 const dailySlots = (start,end) => Array.from({length:7},(_,day)=>({day,start,end}));
 const student = (id,name,birth,status,interests) => ({
  id,name,birth,status,interests,phone:'(11) 90000-0000',
  email:id+'@example.com',consultant:'Equipe de recepção'
 });
 const students = [
  {...student('clara','Clara Duarte','2014-05-11','Matriculado',['K-pop']),
   guardianId:'demo-marina-duarte',guardianName:'Marina Duarte',guardianPhone:'(11) 90000-0010',guardianRelation:'Mãe'},
  {...student('pedro','Pedro Duarte','2016-09-18','Matriculado',['Hip-hop']),
   guardianId:'demo-marina-duarte',guardianName:'Marina Duarte',guardianPhone:'(11) 90000-0010',guardianRelation:'Mãe'},
  student('demo-lia','Lia Aurora','2003-05-11','Matriculado',['K-pop']),
  student('demo-caio','Caio Horizonte','2001-09-18','Matriculado',['K-pop','Jazz Funk']),
  student('demo-maya','Maya Estelar','2005-04-09','Matriculado',['Jazz Funk']),
  {...student('demo-nina','Nina Sol','2004-11-21','Em aula experimental',['K-pop']),
   goal:'Aprender coreografias de K-pop em uma turma iniciante',availability:'À noite ou aos fins de semana',
   contacts:[
    {id:'demo-nina-prices',date:date(-2),channel:'WhatsApp',subject:'Tabela de preços e horários enviada',
     notes:'Nina perguntou sobre turmas para quem nunca fez aula de dança.'},
    {id:'demo-nina-confirmation',staffId:'demo-staff-bia',staffName:'Beatriz Lima',date:date(-1),channel:'WhatsApp',subject:'Confirmação da experimental',
     notes:'Enviamos o endereço e as orientações para a primeira aula.',
     nextAction:'Perguntar como foi a aula e oferecer as opções de matrícula.',followUp:date(2)}
   ]},
  student('demo-noah','Noah Brisa','2003-08-15','Interessado',['Outra']),
  student('demo-yuna','Yuna Flor','2002-10-13','Interessado',['Jazz Funk']),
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
   {id:'demo-ines',name:'Inês Melo',modalities:['jazz','hiphop','canto','teclado']},
   {id:'clara',name:'Clara Harmonia',modalities:['canto','teclado']}
  ],
  classes:[
   {id:'demo-canto-jovem',name:'Canto jovem',modality:'canto',room:'som',teacher:'clara',capacity:8,type:'regular',
    slots:dailySlots('15:00','16:00'),enrolled:['clara','pedro','demo-luca'],trials:[]},
   {id:'demo-ritmo',name:'Laboratório de ritmo',modality:'hiphop',room:'palco',teacher:'demo-ines',capacity:12,type:'regular',
    slots:dailySlots('12:00','13:00'),enrolled:['demo-iris'],trials:[]},
   {id:'kpop-inicio',name:'K-pop Iniciante',modality:'kpop',room:'espelho',teacher:'bella',capacity:10,type:'regular',
    slots:[{day:trialDay,start:'18:30',end:'19:30'},{day:(trialDay+3)%7,start:'18:30',end:'19:30'}],
    enrolled:['demo-lia','demo-caio'],trials:[{id:'demo-trial',student:'demo-nina',date:date(1),start:'18:30'}]},
   {id:'jazz-funk',name:'Jazz Funk',modality:'jazz',room:'palco',teacher:'bella',capacity:10,type:'regular',
    slots:[{day:2,start:'20:00',end:'21:00'}],enrolled:['demo-maya','demo-caio'],trials:[]},
   {id:'canto-base',name:'Canto em grupo',modality:'canto',room:'som',teacher:'clara',capacity:8,type:'regular',
    slots:[{day:3,start:'17:00',end:'18:00'}],enrolled:['demo-luca'],trials:[]},
   {id:'showcase',name:'Projeto Showcase',modality:'kpop',room:'palco',teacher:'leo',capacity:12,type:'project',from,until,
    slots:[{day:5,start:'15:00',end:'17:00'}],enrolled:['demo-iris'],trials:[]},
   {id:'demo-agenda-kpop',name:'K-pop Fundamentos',modality:'kpop',room:'espelho',teacher:'bella',capacity:10,type:'regular',
    slots:dailySlots('10:00','11:00'),enrolled:['demo-lia','demo-caio'],
    trials:[{id:'demo-agenda-trial',student:'demo-nina',date:date(0),start:'10:00'}]},
   {id:'demo-agenda-jazz',name:'Jazz Funk Coreografia',modality:'jazz',room:'palco',teacher:'bella',capacity:12,type:'regular',
    slots:dailySlots('14:00','15:00'),enrolled:['demo-maya'],trials:[]},
   {id:'demo-agenda-hiphop',name:'Hip-hop Iniciante',modality:'hiphop',room:'espelho',teacher:'leo',capacity:12,type:'regular',
    slots:dailySlots('19:30','20:30'),enrolled:['demo-iris'],trials:[]}
  ]
 };
 function withExamples(saved,examples) {
  const records = Array.isArray(saved) ? saved : [];
  const ids = new Set(records.map(record=>record.id));
  return [...records,...examples.filter(example=>!ids.has(example.id))];
 }

 function initialize(storageKey,merge) {
  let raw;
  let saved;
  try {
   raw = localStorage.getItem(storageKey);
   saved = JSON.parse(raw);
  } catch { /* Use the examples when saved data is unavailable. */ }
  const data = merge(saved);
  const serialized = JSON.stringify(data);
  if (serialized!==raw) {
   try { localStorage.setItem(storageKey,serialized); }
   catch { /* Keep the merged data available in memory. */ }
  }
  return data;
 }

 const savedStudents = initialize(studentKey,saved=>withExamples(saved,students).map(record=>{
  const example = students.find(student=>student.id===record.id);
  if (!example?.contacts) return record;
  return {...example,...record,contacts:withExamples(record.contacts,example.contacts)};
 }));
 const savedStudio = initialize(studioKey,saved=>{
  const merged = {...saved};
  for (const [collection,examples] of Object.entries(studio)) {
   merged[collection] = withExamples(merged[collection],examples);
  }
  return merged;
 });
 const agendaExampleDate = savedStudio.classes.find(item=>item.id==='demo-agenda-kpop')
  ?.trials.find(trial=>trial.id==='demo-agenda-trial')?.date;
 // Example sales precede the opening stock shown in the catalog.
 function financialExamples(state,units){
  const existing=new Set([...state.sales,...(state.movements ??=[])].map(row=>row.id));
  const add=(list,row)=>{
   if(existing.has(row.id)) return;
   existing.add(row.id);
   list.push({...row,example:true});
  };
  const current=date(0), previous=date(-now.getDate());
  for(const unit of ['central','vila']){
   if(!units.some(u=>u.id===unit)) continue;
   const central=unit==='central';
   for(const reference of [previous,current]){
    const month=reference.slice(0,7);
    const stamp=`demo-fin-${unit}-${month}`;
    if(!existing.has(stamp+'-0')){
     const entries=[
      [1,'Receita','Mensalidades',central?'K-pop básico · 28 mensalidades':'Jazz Funk · 18 mensalidades',central?6692:4302],
      [2,'Receita','Planos anuais',central?'K-pop avançado · 2 anuidades':'Dança urbana · 1 anuidade',central?3600:1800],
      [3,'Despesa','Aluguel','Locação das salas de dança',central?3800:2400],
      [4,'Receita','Cards',central?'Card Flex · 12 pacotes':'Card Flex · 8 pacotes',central?1800:1200],
      [5,'Despesa','Equipe','Pagamento da equipe de recepção',central?2200:1600],
      [6,'Receita','Projetos','Projeto de coreografia · festival',central?2421:1614],
      [7,'Receita','Outras aulas','Workshop de dança urbana',central?900:600],
      [8,'Despesa','Serviços','Limpeza e manutenção dos espelhos',central?480:320],
      [9,'Receita','Outras receitas','Locação de sala para ensaio fotográfico',central?350:250],
      [10,'Despesa','Estoque','Reposição de garrafas e ecobags',central?415:220],
      [11,'Repasse','Repasse de aulas','Parceiro de ensino · Pix parcial',central?3000:1800]
     ];
     const base=entries.filter(([,kind,category])=>kind==='Receita' && category!=='Outras receitas')
      .reduce((total,row)=>total+row[4],0);
     if(reference===previous) entries.push([25,'Repasse','Repasse de aulas','Parceiro de ensino · fechamento mensal',base*0.3-entries.at(-1)[4]]);
     entries.forEach(([day,kind,category,name,value],index)=>{
      if(kind==='Repasse' && state.transferRules) return;
      const when=month+'-'+String(Math.min(day,Number(reference.slice(-2)))).padStart(2,'0');
      add(state.movements,{id:stamp+'-'+index,unit,date:when,kind,category,name,amount:Math.round(value*100)});
     });
    }
    const baskets=central?[
     ['demo-lia','Lia Aurora','Pix',[['shirt-m',1],['water',2]]],
     ['demo-caio','Caio Horizonte','Cartão de débito',[['bottle',1],['soda',1]]],
     [null,'Marina Lopes','Dinheiro',[['bag',1],['water',1]]]
    ]:[
     ['clara','Clara Duarte','Pix',[['bag',1],['water',2]]],
     ['pedro','Pedro Duarte','Cartão de crédito',[['bottle',2]]],
     [null,'Rafael Nunes','Dinheiro',[['water',3]]]
    ];
    baskets.forEach(([student,name,method,lines],index)=>{
     const saleId=`demo-shop-${unit}-${reference}-${index}`;
     if(existing.has(saleId)) return;
     const items=lines.flatMap(([id,quantity])=>{
      const p=state.products.find(item=>item.id===id);
      return p?[{id,quantity,name:p.name,price:p.price,cost:p.cost}]:[];
     });
     if(!items.length) return;
     const total=items.reduce((n,item)=>n+item.price*item.quantity,0);
     add(state.sales,{id:saleId,date:reference,unit,student,studentName:student?name:null,visitor:student?null:name,
      items,total,base:total,discount:0,status:'Pago',parts:[{method,amount:total}]});
    });
   }
  }
 }
 return {key,students:savedStudents,studio:savedStudio,agendaExampleDate,financialExamples};
})();
