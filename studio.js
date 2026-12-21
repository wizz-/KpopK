'use strict';

const studioDirectory = (() => {
 const storageKey = demoData.key('kpopk-studio-v1');
 const weekdays = ['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo'];
 const sections = {
  agenda: ['Agenda do estúdio','Consulte os horários por unidade e abra uma aula para ver os alunos.'],
  'minhas-aulas': ['Minhas aulas','Consulte suas aulas e registre a presença.'],
  grade: ['Grade de horários','Consulte os horários recorrentes e os períodos dos projetos.'],
  turmas: ['Turmas','Organize horários, matrículas e aulas experimentais.'],
  estrutura: ['Unidades e salas','Cadastre os espaços e a capacidade de cada sala.'],
  professores: ['Professores','Cadastre os professores e consulte suas turmas.'],
  modalidades: ['Modalidades','Cadastre os tipos de aula do estúdio.']
 };
 const initialAreas = [{id:'dança',name:'Dança'},{id:'música',name:'Música'},{id:'outra',name:'Outra'}];
 const filters = {unit:'',room:'',teacher:''};
 let agendaMonday;
 let agendaDate;
 let agendaView = 'day';
 let teacherId;
 let teacherDate;
 const uid = () => crypto.randomUUID?.() ?? `studio-${Date.now()}-${Math.random().toString(36).slice(2)}`;
 const time = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
 const date = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) &&
  new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
 const iso = value => [value.getFullYear(),String(value.getMonth()+1).padStart(2,'0'),String(value.getDate()).padStart(2,'0')].join('-');
 function shift(value, days) {
  const result = new Date(value+'T12:00:00');
  result.setDate(result.getDate()+days);
  return iso(result);
 }
 const weekday = value => (new Date(value+'T12:00:00').getDay()+6)%7;
 const monday = value => shift(value,-weekday(value));
 const shortDate = value => value.slice(8,10)+'/'+value.slice(5,7);
 const fullDate = value => shortDate(value)+'/'+value.slice(0,4);
 const inPeriod = (item,value) => item.type!=='project' || (value>=item.from && value<=item.until);
 const periodOverlaps = (a,b,day) => {
  if (a.type!=='project' && b.type!=='project') return true;
  const start = [a.from,b.from].filter(Boolean).sort().at(-1);
  const end = [a.until,b.until].filter(Boolean).sort()[0];
  return shift(start,(day-weekday(start)+7)%7)<=end;
 };
 const byName = (a,b) => a.name.localeCompare(b.name,'pt-BR');
 const sameName = (a,b) => normalize(a.trim())===normalize(b.trim());
 const optionsFor = rows => [...rows].sort(byName).map(row=>[row.id,row.name]);
 const optionTags = (rows,selected) => rows.map(([value,label])=>
  `<option value="${clean(value)}"${value===selected?' selected':''}>${clean(label)}</option>`).join('');
 const field = (name,label,value='',type='text',attrs='') =>
  `<label>${label}<input name="${name}" type="${type}" value="${clean(value)}" ${attrs}></label>`;
 const selectField = (name,label,rows,value='',placeholder='Selecione',required=false) =>
  `<label>${label}<select name="${name}" ${required?'required':''}>${placeholder ? `<option value="">${placeholder}</option>` : ''}${optionTags(rows,value)}</select></label>`;
 const button = (action,label,id='',primary=false) =>
  (!demoAccess.allows('turmas') && ['new-class','edit-class','manage-class','remove-enrolled'].includes(action)) ||
  (!demoAccess.management() && ['assign-cover','review-cover'].includes(action))?'':
  `<button type="button" class="btn${primary?' primary':''}" data-studio-action="${action}" data-studio-id="${clean(id)}">${label}</button>`;
 const empty = message => `<p class="studio-empty">${message}</p>`;
 const section = (title,content) => `<section class="studio-card"><h2>${title}</h2>${content}</section>`;

 function load() {
  const initial = {units:[],rooms:[],teachers:[],areas:initialAreas,modalities:[],classes:[],sessions:[]};
  try { return {...initial,...(JSON.parse(localStorage.getItem(storageKey)) || demoData.studio)}; }
  catch { return {...initial,...demoData.studio}; }
 }

 function validateClass(item, others, room) {
  if (!item.name) return 'Informe o nome da turma.';
  if (!room || !item.teacher) return 'Selecione uma sala e um professor.';
  if (!Number.isInteger(item.capacity) || item.capacity<1 || item.capacity>room.capacity) return 'Informe uma capacidade entre 1 e o limite da sala.';
  if (item.type==='project' && (!date(item.from) || !date(item.until) || item.until<item.from)) return 'Informe um período válido para o projeto.';
  if (!item.slots.length) return 'Inclua pelo menos um horário na grade.';
  if (item.enrolled.length>item.capacity) return 'A capacidade é menor que o número de alunos matriculados.';
  const scheduledTrials = item.trials.filter(upcoming);
  if (item.type==='project' && scheduledTrials.length) return 'Cancele os agendamentos experimentais antes de transformar a turma em projeto.';
  for (const trial of scheduledTrials) {
   if (!item.slots.some(slot=>slot.day===weekday(trial.date) && slot.start===trial.start) ||
       !inPeriod(item,trial.date)) return 'Há uma experimental vinculada a um horário alterado. Cancele ou reagende antes de salvar.';
   if (occupied(item,trial.date,trial.start)>item.capacity) return 'Há uma aula experimental que ultrapassa a capacidade informada.';
  }
  for (const booking of cardBookings(item).filter(entry=>entry.date>=iso(new Date()))) {
   if (item.type!=='regular' || !item.slots.some(slot=>slot.day===weekday(booking.date) && slot.start===booking.start)) {
    return 'Há uma reserva de card vinculada a um horário alterado. Cancele a reserva antes de salvar.';
   }
   if (occupied(item,booking.date,booking.start)>item.capacity) return 'A capacidade é menor que a ocupação de uma aula com reserva de card.';
  }
  for (const [index,slot] of item.slots.entries()) {
   if (!Number.isInteger(slot.day) || slot.day<0 || slot.day>6 || !time(slot.start) || !time(slot.end) || slot.end<=slot.start) return 'Informe início e término válidos em todos os horários.';
   if (!periodOverlaps(item,item,slot.day)) return `Não há nenhuma ocorrência de ${weekdays[slot.day].toLowerCase()} no período do projeto.`;
   const overlaps = other => slot.day===other.day && slot.start<other.end && other.start<slot.end;
   if (item.slots.slice(0,index).some(overlaps)) return 'Há horários sobrepostos na própria turma.';
   const conflict = others.find(other=>other.id!==item.id &&
    (other.room===item.room || other.teacher===item.teacher) &&
    other.slots.some(candidate=>overlaps(candidate) && periodOverlaps(item,other,slot.day)));
   if (conflict) return `Conflito de ${conflict.room===item.room?'sala':'professor'} com a turma “${conflict.name}” (${weekdays[slot.day]}, ${slot.start}).`;
  }
  return '';
 }

 const trialStatuses = ['Agendada','Compareceu','Faltou','Cancelada'];
 const trialStatus = trial => trial.status || trialStatuses[0];
 const pending = trial => trialStatus(trial)===trialStatuses[0];
 const upcoming = trial => pending(trial) && trial.date>=iso(new Date());
 const cardBookings = item => planDirectory.bookings().filter(booking=>booking.classId===item.id);
 const atSession = (entry,value,start) => entry.date===value && entry.start===start;
 const headcount = (item,value,start) => item.trials.filter(trial=>atSession(trial,value,start) &&
  !item.enrolled.includes(trial.student) && (pending(trial) || trialStatus(trial)==='Compareceu')).length;
 function occupied(item,value,start) {
  return item.enrolled.length+headcount(item,value,start)+
   cardBookings(item).filter(booking=>atSession(booking,value,start)).length;
 }

 function studentBusy(classes,student,value,slot) {
  const bookings = planDirectory.bookings().filter(booking=>booking.student===student);
  return classes.some(item=>inPeriod(item,value) && item.slots.some(other=>other.day===slot.day &&
   other.start<slot.end && slot.start<other.end &&
   (item.enrolled.includes(student) || item.trials.some(trial=>pending(trial) && trial.student===student &&
    atSession(trial,value,other.start)) || bookings.some(booking=>booking.classId===item.id && atSession(booking,value,other.start)))));
 }

 function cardSessions(student,value) {
  if (!date(value) || value<iso(new Date())) return [];
  const state = load();
  const unitFor = item => {
   const room = state.rooms.find(row=>row.id===item.room);
   return state.units.find(unit=>unit.id===room?.unit)?.name;
  };
  return state.classes.filter(item=>item.type==='regular').flatMap(item=>item.slots
   .filter(slot=>slot.day===weekday(value) && occupied(item,value,slot.start)<item.capacity &&
    !studentBusy(state.classes,student,value,slot))
   .map(slot=>({id:`${item.id}/${slot.start}`,classId:item.id,name:item.name,start:slot.start,
    label:[`${slot.start}–${slot.end} · ${item.name}`,unitFor(item)].filter(Boolean).join(' · ')})))
   .sort((a,b)=>a.start.localeCompare(b.start) || byName(a,b));
 }

 function render(root,route,notify,pageIcon,studentAction) {
  let state = load();
  const students = studentDirectory.list().sort(byName);
  const find = (collection,id) => state[collection].find(item=>item.id===id);
  const name = (collection,id) => find(collection,id)?.name || '—';
  const studentName = id => students.find(item=>item.id===id)?.name || 'Aluno indisponível';
  const roomUnit = id => find('rooms',id)?.unit;
  const venue = room => `${name('units',roomUnit(room))} · ${name('rooms',room)}`;
  const teacherOptions = modality => optionsFor(state.teachers.filter(row=>!modality || row.modalities?.includes(modality)));
  const areaId = row => row.area || initialAreas.find(area=>area.name===row.category)?.id || '';
  const areaName = row => find('areas',areaId(row))?.name || row.category || '—';
  const modalityOptions = () => [...state.modalities].sort(byName).map(row=>[row.id,`${areaName(row)} · ${row.name}`]);
  const modalityName = item => find('modalities',item.modality)?.name || item.style || '';
  const roomOptions = (unit='') => [...state.rooms].filter(room=>!unit || room.unit===unit).sort(byName)
   .map(room=>[room.id,`${name('units',room.unit)} · ${room.name}`]);
  const schedule = item => [...item.slots].sort((a,b)=>a.day-b.day || a.start.localeCompare(b.start));
  const projectPeriod = item => item.type==='project' ? `${fullDate(item.from)} a ${fullDate(item.until)}` : 'Recorrente';
  const occurrence = (item,value,start) => {
   const id = JSON.stringify([item.id,value,start]);
   return find('sessions',id) || {id,classId:item.id,date:value,start};
  };
  const sessionTeacher = (item,value,start) => occurrence(item,value,start).substitute || item.teacher;
  const slotOn = (item,value,start) => inPeriod(item,value) && item.slots.find(slot=>slot.day===weekday(value) && slot.start===start);
  const attendanceLabel = {present:'Presente',absent:'Faltou',pending:'Pendente'};

  function save(collection,item,changes={}) {
   const current = state[collection];
   const items = current.some(row=>row.id===item.id) ? current.map(row=>row.id===item.id?item:row) : [...current,item];
   const updated = {...state,...changes,[collection]:items};
   try { localStorage.setItem(storageKey,JSON.stringify(updated)); }
   catch { return 'Não foi possível salvar neste navegador.'; }
   state = updated;
   return '';
  }

  function modal(title,body,submit,handler,onClose) {
   const dialog = document.createElement('dialog');
   dialog.className = 'studio-dialog';
   dialog.setAttribute('aria-label',title);
   dialog.innerHTML = `<div class="studio-dialog-title"><h2>${clean(title)}</h2><button type="button" class="btn" data-studio-close aria-label="Fechar">${uiIcon('x')}</button></div>
    <form>${body}<p class="studio-error" role="alert" hidden></p>${submit ? `<div class="dialog-actions"><button type="button" class="btn" data-studio-close>Cancelar</button><button type="submit" class="btn primary">${submit}</button></div>` : ''}</form>`;
   document.body.append(dialog);
   const form = dialog.querySelector('form');
   const error = dialog.querySelector('.studio-error');
   const showError = message => { error.textContent=message; error.hidden=!message; };
   let completed = false;
   for (const control of dialog.querySelectorAll('[data-studio-close]')) control.addEventListener('click',()=>dialog.close());
   form.addEventListener('submit',event=>{
    event.preventDefault();
    if (!handler) return;
    const data = Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value.trim()]));
    const issue = handler(data,form);
    if (issue) { showError(issue); return; }
    completed=true;
    dialog.close();
    if (studentAction) studentAction.refresh();
    else draw();
    notify(studentAction?.kind==='schedule' ? 'Experimental agendada.' : 'Alterações salvas.');
   });
   dialog.addEventListener('close',()=>{dialog.remove();onClose?.(completed);},{once:true});
   dialog.showModal();
   return {dialog,form,showError};
  }

  function resourceForm(collection,id) {
   const row = find(collection,id) || {};
   const labels = {units:['Unidade','Nome da unidade'],rooms:['Sala','Nome da sala'],teachers:['Professor','Nome completo'],modalities:['Modalidade','Nome da modalidade'],areas:['Área de ensino','Nome da área']};
   const [label,nameLabel] = labels[collection];
   let fields = field('name',nameLabel+' *',row.name,'text','required maxlength="100"');
   if (collection==='modalities') fields += selectField('area','Área de ensino *',optionsFor(state.areas),areaId(row),'Selecione',true);
   if (collection==='units') fields += field('address','Endereço',row.address,'text','maxlength="180"');
   if (collection==='rooms') fields += selectField('unit','Unidade *',optionsFor(state.units),row.unit,'Selecione',true)+
    field('capacity','Capacidade *',row.capacity,'number','required min="1" step="1"');
   if (collection==='teachers') fields += field('phone','Telefone',row.phone,'tel','maxlength="30"')+
    field('email','E-mail',row.email,'email','maxlength="150"');
   const specialties = collection==='teachers' ? `<fieldset class="studio-schedule"><legend>Modalidades que ensina</legend>
    ${state.modalities.length ? `<div class="studio-modality-options">${modalityOptions().map(([value,label])=>
     `<label><input type="checkbox" value="${clean(value)}" data-teacher-modality ${row.modalities?.includes(value)?'checked':''}> ${clean(label)}</label>`).join('')}</div>` :
     '<p class="studio-muted">Cadastre os tipos de aula no menu Modalidades.</p>'}
    ${row.specialty ? `<p class="studio-muted">Modalidades registradas anteriormente: ${clean(row.specialty)}</p>` : ''}</fieldset>` : '';
   modal(row.id?`Editar ${label.toLowerCase()}`:`Cadastrar ${label.toLowerCase()}`,`<div class="studio-fields">${fields}</div>${specialties}`,'Salvar',(values,form)=>{
    if(!values.name) return 'Informe o nome.';
    if(state[collection].some(item=>item.id!==row.id && sameName(item.name,values.name) &&
      (collection!=='rooms' || item.unit===values.unit) && (collection!=='modalities' || areaId(item)===values.area))) return 'Já existe um cadastro com este nome.';
    if(collection==='modalities' && !find('areas',values.area)) return 'Selecione uma área de ensino.';
    if(collection==='teachers') {
     values.modalities=[...form.querySelectorAll('[data-teacher-modality]:checked')].map(control=>control.value);
     if(state.classes.some(item=>item.teacher===row.id && item.modality && !values.modalities.includes(item.modality))) {
      return 'Essa modalidade ainda está vinculada a uma turma do professor.';
     }
    }
    if(collection==='rooms') {
     values.capacity=Number(values.capacity);
     if (!find('units',values.unit) || !Number.isInteger(values.capacity) || values.capacity<1) return 'Informe a unidade e uma capacidade válida.';
     if(state.classes.some(item=>item.room===row.id && item.capacity>values.capacity)) return 'A capacidade é menor que a de uma turma vinculada a esta sala.';
    }
    return save(collection,{...row,...values,id:row.id || uid()});
   });
  }

  function classForm(id,preset={}) {
   const item = find('classes',id);
   if (!state.rooms.length || !state.teachers.length || !state.modalities.length) {
    notify('Cadastre uma sala, uma modalidade e um professor vinculado para criar uma turma.');
    return;
   }
   const row = item || {type:'regular',room:preset.room,slots:[{day:preset.day ?? 0,start:preset.start || '',end:preset.end || ''}],enrolled:[],trials:[]};
   const body = `<div class="studio-fields">
    ${field('name','Nome da turma *',row.name,'text','required maxlength="100"')}
    ${selectField('modality','Modalidade *',modalityOptions(),row.modality,'Selecione',true)}
    ${selectField('type','Tipo de turma',[['regular','Regular'],['project','Projeto']],row.type,'')}
    ${selectField('teacher','Professor *',teacherOptions(row.modality),row.teacher,'Selecione',true)}
    ${selectField('room','Unidade e sala *',roomOptions(),row.room,'Selecione',true)}
    ${field('capacity','Vagas *',row.capacity,'number','required min="1" step="1"')}
    <div class="studio-period" data-studio-period>${field('from','Início do projeto *',row.from,'date')}${field('until','Fim do projeto *',row.until,'date')}</div>
   </div><fieldset class="studio-schedule"><legend>Horários da turma</legend><div data-studio-slots></div>
   <button class="btn" type="button" data-studio-add-slot>+ Adicionar horário</button></fieldset>`;
   const {form} = modal(item?'Editar turma':'Nova turma',body,'Salvar turma',(values,editor)=>{
    const slots = [...editor.querySelectorAll('[data-studio-slot]')].map(node=>({
     day:Number(node.querySelector('select').value),start:node.querySelector('[data-start]').value,end:node.querySelector('[data-end]').value
    }));
    const candidate = {...row,...values,id:row.id || uid(),capacity:Number(values.capacity),slots};
    if (candidate.type==='regular') { candidate.from=''; candidate.until=''; }
    if (!find('modalities',candidate.modality) || !find('teachers',candidate.teacher)?.modalities?.includes(candidate.modality)) {
     return 'Selecione uma modalidade e um professor que a ensine.';
    }
    const problem = validateClass(candidate,state.classes,find('rooms',candidate.room));
    return problem || save('classes',candidate);
   });
   const period = form.querySelector('[data-studio-period]');
   const slots = form.querySelector('[data-studio-slots]');
   const togglePeriod = () => {
    period.hidden=form.elements.type.value!=='project';
    for (const input of period.querySelectorAll('input')) input.required=!period.hidden;
   };
   function addSlot(slot={day:0,start:'',end:''}) {
    const node=document.createElement('div');
    node.className='studio-slot';
    node.dataset.studioSlot='';
    node.innerHTML=`${selectField('day','Dia',weekdays.map((day,index)=>[String(index),day]),String(slot.day),'')}
     ${field('start','Início',slot.start,'time','required data-start')}${field('end','Término',slot.end,'time','required data-end')}
     <button class="btn" type="button" aria-label="Remover horário">Remover</button>`;
    node.querySelector('button').addEventListener('click',()=>node.remove());
    slots.append(node);
   }
   row.slots.forEach(addSlot);
   form.querySelector('[data-studio-add-slot]').addEventListener('click',()=>addSlot());
   form.elements.type.addEventListener('change',togglePeriod);
   form.elements.room.addEventListener('change',()=>{
    const room=find('rooms',form.elements.room.value);
    if(!form.elements.capacity.value && room) form.elements.capacity.value=room.capacity;
   });
   function updateTeachers(selected='') {
    const choices = form.elements.modality.value ? teacherOptions(form.elements.modality.value) : [];
    const hint = !form.elements.modality.value ? 'Escolha a modalidade primeiro' :
     choices.length ? 'Selecione' : 'Nenhum professor vinculado a esta modalidade';
    form.elements.teacher.innerHTML = `<option value="">${hint}</option>`+optionTags(choices,selected);
   }
   form.elements.modality.addEventListener('change',()=>updateTeachers(form.elements.teacher.value));
   updateTeachers(row.teacher);
   togglePeriod();
  }
  function roster(item,value,start) {
   const trials = value ? item.trials.filter(trial=>atSession(trial,value,start) && trialStatus(trial)!=='Cancelada') :
    [...item.trials].sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
   const enrolled = [...item.enrolled].sort((a,b)=>studentName(a).localeCompare(studentName(b),'pt-BR'));
   const cards = cardBookings(item).filter(booking=>!value || atSession(booking,value,start));
   const marked = new Map((value ? occurrence(item,value,start).attendance || [] : []).map(row=>[row.student,row.status]));
   const attendanceText = student => marked.has(student) ? `<small>${attendanceLabel[marked.get(student)]}</small>` : '';
   const people = (rows,kind) => rows.length ? `<ul class="studio-roster">${rows.map(entry=>{
    const id = kind==='trial' ? entry.student : entry;
    const detail = kind==='trial' ? `<small>${fullDate(entry.date)} · ${entry.start} · ${trialStatus(entry)}</small>` : '';
    const action = kind==='trial' ? (pending(entry)?button('trial-status','Registrar resultado',entry.id):'') :
     (value?'':button('remove-enrolled','Remover',id));
    return `<li><span><strong>${clean(studentName(id))}</strong>${detail}${kind==='trial'?'':attendanceText(id)}</span>${action}</li>`;
   }).join('')}</ul>` : empty(kind==='trial'?'Nenhuma aula experimental agendada.':'Nenhum aluno matriculado.');
   return section('Matriculados',people(enrolled,'enrolled'))+
    (item.type==='regular' || trials.length ? section('Experimentais',people(trials,'trial')):'')+
    (cards.length ? section('Reservas de card',`<ul class="studio-roster">${cards.map(booking=>
     `<li><span><strong>${clean(studentName(booking.student))}</strong><small>${fullDate(booking.date)} · ${booking.start}</small>${attendanceText(booking.student)}</span></li>`).join('')}</ul>`) : '');
  }

  function details(id,value='',start='') {
   const item = find('classes',id);
   if (!item) return;
   const slot = value && item.slots.find(row=>row.day===weekday(value) && row.start===start);
   const record = value ? occurrence(item,value,start) : null;
   const controls = value ? button('attendance',record.attendance || value>iso(new Date())?'Ver chamada':'Fazer chamada',id,true)+
    button('manage-class','Gerenciar turma',id)+
    (value>=iso(new Date()) ? button('assign-cover',record.request?.status==='pending'?'Revisar pedido de substituição':'Definir substituto',id) : '')+
    (item.type==='regular' && value>=iso(new Date()) ? button('trial','Agendar experimental',id,true) : '') :
    button('edit-class','Editar turma',id)+button('enroll','Vincular aluno',id,true)+
    (item.type==='regular'?button('trial','Agendar experimental',id):'');
   const scheduleText = slot ? `${fullDate(value)} · ${slot.start}–${slot.end}` :
    schedule(item).map(row=>`${weekdays[row.day]} ${row.start}–${row.end}`).join(' · ');
   const total = value ? occupied(item,value,start) : item.enrolled.length;
   const teacher = value ? sessionTeacher(item,value,start) : item.teacher;
   const {dialog} = modal(item.name,`<p class="studio-muted">${clean([scheduleText,modalityName(item),venue(item.room),name('teachers',teacher)].join(' · '))}</p>
    <p class="studio-muted">${value ? `${total}/${item.capacity} lugares ocupados` :
     `${clean(projectPeriod(item))} · ${total}/${item.capacity} matriculados`}</p>
    ${record?.substitute ? `<p class="studio-muted">Substituição confirmada · Titular: ${clean(name('teachers',item.teacher))}</p>` : ''}
    ${record?.note ? `<p class="studio-note"><strong>Recado para a recepção</strong><br>${clean(record.note)}</p>` : ''}
    ${record?.attendance ? `<p class="studio-muted">${record.attendance.filter(row=>row.status==='present').length} presentes ·
     ${record.attendance.filter(row=>row.status==='absent').length} faltas</p>` : ''}
    <div class="studio-tools">${controls}</div>${value?'<h3 class="studio-roster-heading">Alunos da aula</h3>':''}${roster(item,value,start)}`,null);
   if(value) dialog.classList.add('hub-drawer');
   dialog.addEventListener('click',event=>{
    const target = event.target.closest('[data-studio-action]');
    if (!target) return;
    const action = target.dataset.studioAction;
    const targetId = target.dataset.studioId;
    dialog.close();
    if(action==='attendance') attendanceForm(item,value,start,()=>details(id,value,start));
    if(action==='manage-class') details(id);
    if(action==='assign-cover') assignCover(item,value,start);
    if(action==='edit-class') classForm(id);
    if(action==='enroll' || action==='trial') registration(id,action==='trial',value,start);
    if(action==='trial-status') editTrial(item,targetId,()=>details(id,value,start));
    if(action==='remove-enrolled') {
     modal('Remover matrícula','<p>Confirme a retirada do aluno desta turma.</p>','Remover matrícula',
      ()=>save('classes',{...item,enrolled:item.enrolled.filter(entry=>entry!==targetId)}),()=>details(id));
    }
   });
  }

  function requestCover(item,value,start) {
   const record = occurrence(item,value,start);
   if (item.teacher!==teacherId || record.substitute || record.request?.status==='pending' ||
       value<iso(new Date()) || !slotOn(item,value,start)) return;
   modal('Pedir substituição',`<p class="studio-muted">${clean(item.name)} · ${fullDate(value)} · ${start}</p>
    <div class="studio-fields">${selectField('suggested','Sugestão de substituto',teacherOptions(item.modality).filter(([id])=>id!==item.teacher),'','Sem sugestão')}
    <label>Recado para a administração<input name="reason" maxlength="250"></label></div>`,'Enviar pedido',
    values=>save('sessions',{...record,request:{status:'pending',suggested:values.suggested,reason:values.reason}}));
  }

  function assignCover(item,value,start) {
   const slot = slotOn(item,value,start);
   if (!slot || value<iso(new Date())) return;
   const record = occurrence(item,value,start);
   const pendingRequest = record.request?.status==='pending';
   const eligible = teacherOptions(item.modality).filter(([id])=>id!==item.teacher);
   const choices = record.substitute || pendingRequest ? [[item.teacher,'Manter professor titular'],...eligible] : eligible;
   const initial = record.substitute || record.request?.suggested;
   modal('Substituição da aula',`<p class="studio-muted">${clean(item.name)} · ${fullDate(value)} · ${start}</p>
    ${pendingRequest ? `<p class="studio-note">${clean(record.request.reason || 'Pedido de substituição recebido.')}</p>` : ''}
    ${selectField('teacher','Professor da aula *',choices,initial,'Selecione',true)}`,'Confirmar decisão',values=>{
     if (!choices.some(([id])=>id===values.teacher)) return 'Selecione um professor habilitado.';
     const substitute = values.teacher===item.teacher ? '' : values.teacher;
     const conflict = state.classes.some(other=>inPeriod(other,value) && other.slots.some(entry=>
      (other.id!==item.id || entry.start!==start) && entry.day===slot.day && entry.start<slot.end && slot.start<entry.end &&
      sessionTeacher(other,value,entry.start)===values.teacher));
     if (conflict) return 'Esse professor já tem outra aula nesse horário.';
     const request = record.request && {...record.request,status:substitute?'approved':'declined'};
     return save('sessions',{...record,substitute,request});
    },route==='minhas-aulas'?undefined:()=>details(item.id,value,start));
  }

  function attendanceForm(item,value,start,onClose) {
   const slot = slotOn(item,value,start);
   if (!slot || (route==='minhas-aulas' && sessionTeacher(item,value,start)!==teacherId)) return;
   const record = occurrence(item,value,start);
   const editable = value<=iso(new Date());
   const trials = item.trials.filter(row=>atSession(row,value,start) && trialStatus(row)!=='Cancelada');
   const booked = cardBookings(item).filter(row=>atSession(row,value,start));
   const expected = new Map([
    ...booked.map(row=>[row.student,{student:row.student,kind:'Card'}]),
    ...trials.map(row=>[row.student,{student:row.student,kind:'Experimental',trial:row.id}]),
    ...item.enrolled.map(student=>[student,{student,kind:''}])
   ]);
   const previous = new Map((record.attendance || []).map(row=>[row.student,row]));
   if (value<iso(new Date()) && record.attendance) {
    expected.clear();
    previous.forEach((row,student)=>expected.set(student,row));
   }
   const rows = [...expected.values()].sort((a,b)=>studentName(a.student).localeCompare(studentName(b.student),'pt-BR'));
   const checkedIn=arrivals();
   const arrivalFor=row=>JSON.stringify([row.student,item.id,value,start]);
   const arrivalControl=(row,index)=>{
    const active=Boolean(checkedIn[arrivalFor(row)]);
    if (value!==iso(new Date()) || !demoAccess.allows('alunos')) return active?'<small>Check-in na escola</small>':'';
    return `<button type="button" class="btn" data-checkin="${index}">${active?'Desfazer check-in':'Confirmar check-in'}</button>`;
   };
   const statusOf = row => {
    const trial = trials.find(entry=>entry.id===row.trial);
    if (trial && trialStatus(trial)==='Compareceu') return 'present';
    if (trial && trialStatus(trial)==='Faltou') return 'absent';
    return previous.get(row.student)?.status || 'pending';
   };
   const {form} = modal(`Chamada · ${item.name}`,`
    <p class="studio-muted">${fullDate(value)} · ${start}–${slot.end} · ${clean(venue(item.room))}</p>
    ${editable && rows.length ? '<div class="studio-tools"><button class="btn" type="button" data-mark-present>Marcar todos presentes</button></div>' : ''}
    ${rows.length ? `<ul class="studio-roster studio-attendance">${rows.map((row,index)=>`<li><span><strong>${clean(studentName(row.student))}</strong>
     ${row.kind?`<small>${row.kind}</small>`:''}${arrivalControl(row,index)}</span>${editable ? `<label class="studio-attendance-toggle">
     <input type="checkbox" role="switch" name="attendance-${index}" value="present"
      aria-label="Presença de ${clean(studentName(row.student))}"${statusOf(row)==='present'?' checked':''}>
     <span class="studio-attendance-track" aria-hidden="true"></span>
     <span class="studio-attendance-off" aria-hidden="true">Faltou</span>
     <span class="studio-attendance-on" aria-hidden="true">Presente</span>
     </label>` : `<small>${attendanceLabel[statusOf(row)]}</small>`}</li>`).join('')}</ul>` : empty('Nenhum aluno nesta aula.')}
    ${editable ? `<label class="studio-attendance-note">Recado para a recepção <textarea name="note" rows="2" maxlength="500">${clean(record.note || '')}</textarea></label>` : ''}`,
    editable ? 'Salvar chamada' : null,values=>{
     const attendance = rows.map((row,index)=>({...row,status:values[`attendance-${index}`]==='present'?'present':'absent'}));
     const markedTrials = new Map(attendance.filter(row=>row.trial).map(row=>[row.trial,row.status]));
     const classes = state.classes.map(other=>other.id===item.id ? {...other,trials:other.trials.map(trial=>{
      const status = markedTrials.get(trial.id);
      if (!status || trialStatus(trial)==='Cancelada') return trial;
      return {...trial,status:status==='present'?'Compareceu':'Faltou'};
     })} : other);
     return save('sessions',{...record,attendance,note:values.note},{classes});
    },onClose);
   for (const control of form.querySelectorAll('[data-checkin]')) control.onclick=()=>{
    const row=rows[control.dataset.checkin], key=arrivalFor(row);
    const confirmed=!checkedIn[key];
    if (!arrive(row.student,key,confirmed)) return notify('Aula indisponível para check-in.');
    checkedIn[key]=confirmed;
    control.textContent=confirmed?'Desfazer check-in':'Confirmar check-in';
   };
   const drawer=form.closest('dialog');
   drawer.classList.add('hub-drawer');
   const tools=document.createElement('div');
   tools.className='call-tools';
   tools.innerHTML=`<strong>${clean(name('teachers',sessionTeacher(item,value,start)))}</strong>
    ${route==='agenda'?'<button class="btn" type="button" data-more>Opções da aula</button>':''}
    <b aria-live="polite"></b>`;
   form.prepend(tools);
   const initial=new URLSearchParams(new FormData(form)).toString();
   const canLeave=()=>initial===new URLSearchParams(new FormData(form)).toString() || confirm('Descartar as alterações da chamada?');
   drawer.addEventListener('cancel',event=>{if(!canLeave())event.preventDefault();});
   drawer.addEventListener('click',event=>{
    if(event.target.closest('[data-studio-close]') && !canLeave())event.stopPropagation();
   },true);
   tools.querySelector('[data-more]')?.addEventListener('click',()=>{
    if(!canLeave()) return;
    drawer.close();
    details(item.id,value,start);
   });
   const count=()=>tools.querySelector('b').textContent=editable?
    `${form.querySelectorAll('input[type=checkbox]:checked').length} de ${rows.length} presentes`:
    `${rows.length} alunos`;
   form.addEventListener('change',count);
   count();
   form.querySelector('[data-mark-present]')?.addEventListener('click',()=>{
    for (const control of form.querySelectorAll('input[type="checkbox"]')) control.checked=true;
    count();
   });
  }

  function editTrial(item,id,onClose) {
   const trial = item?.trials.find(entry=>entry.id===id);
   if (!trial || !pending(trial)) return;
   const outcomes = trial.date>iso(new Date()) ? ['Cancelada'] : trialStatuses.slice(1);
   modal('Registrar resultado da experimental',
    `<p class="studio-muted">${clean(item.name)} · ${fullDate(trial.date)} · ${trial.start}</p>`+
    selectField('status','Resultado *',outcomes.map(status=>[status,status]),'','Selecione',true),'Salvar resultado',values=>{
     if (!outcomes.includes(values.status)) return 'Selecione um resultado.';
     return save('classes',{...item,trials:item.trials.map(entry=>entry.id===id?{...entry,status:values.status}:entry)});
    },onClose);
  }

  function registration(id,experimental,value='',start='',studentId='') {
   const item = find('classes',id);
   const eligible = studentId ? state.classes.filter(row=>row.type==='regular' && !row.enrolled.includes(studentId)) : [];
   if (studentId && !eligible.length) return notify('Nenhuma turma regular disponível para este aluno.');
   if (!studentId && (!item || (experimental && item.type==='project'))) return;
   const candidates = studentId ? [] : students.filter(student=>!item.enrolled.includes(student.id));
   if(!studentId && !candidates.length) {
    notify('Cadastre um aluno disponível no menu Alunos antes de fazer o vínculo.');
    details(id,value,start);
    return;
   }
   const body = `<p class="studio-muted">${clean(studentId ? studentName(studentId) : item.name)}</p><div class="studio-fields">
    ${studentId ? selectField('classId','Turma *',eligible.sort(byName).map(row=>[row.id,`${row.name} · ${venue(row.room)}`]),'','Selecione',true) :
     selectField('student','Aluno *',optionsFor(candidates),'','Selecione',true)}
    ${experimental ? field('date','Data da aula *',value || iso(new Date()),'date',`required min="${iso(new Date())}"`)+
     selectField('start','Horário *',[],start,'Selecione',true) : ''}</div>`;
   const selectedClass = form => item || eligible.find(row=>row.id===form.elements.classId.value);
   const {form} = modal(experimental?'Agendar experimental':'Vincular aluno',body,experimental?'Agendar aula':'Salvar vínculo',(values,controls)=>{
    const item = selectedClass(controls);
    const student = studentId || values.student;
    if(!item) return 'Selecione uma turma.';
    if(!studentId && !candidates.some(row=>row.id===student)) return 'Selecione um aluno cadastrado.';
    if(experimental) {
     if(!date(values.date) || values.date<iso(new Date()) || !item.slots.some(slot=>slot.day===weekday(values.date) && slot.start===values.start)) return 'Escolha uma data e um horário da turma.';
     const slot = item.slots.find(row=>row.day===weekday(values.date) && row.start===values.start);
     if(studentBusy(state.classes,student,values.date,slot)) return 'O aluno já tem uma aula neste horário.';
     if(occupied(item,values.date,values.start)>=item.capacity) return 'A aula está lotada.';
     const trial = {id:uid(),student,date:values.date,start:values.start};
     return save('classes',{...item,trials:[...item.trials,trial]});
    }
    const remainingTrials = item.trials.map(trial=>trial.student===student && upcoming(trial) ? {...trial,status:'Cancelada'} : trial);
    const updated = {...item,enrolled:[...item.enrolled,values.student],trials:remainingTrials};
    const futureCards = planDirectory.bookings().filter(booking=>booking.date>=iso(new Date()));
    if (futureCards.some(booking=>booking.student===student && inPeriod(item,booking.date) && item.slots.some(slot=>{
     if (slot.day!==weekday(booking.date)) return false;
     const bookedSlot = find('classes',booking.classId)?.slots.find(row=>row.day===slot.day && row.start===booking.start);
     return bookedSlot && slot.start<bookedSlot.end && bookedSlot.start<slot.end;
    }))) return 'Cancele as reservas de card do aluno que coincidem com os horários desta turma antes de matricular.';
    const reservations = [...remainingTrials.filter(upcoming),...futureCards.filter(booking=>booking.classId===item.id)];
    if(updated.enrolled.length>item.capacity || reservations.some(entry=>
      occupied(updated,entry.date,entry.start)>item.capacity)) return 'A matrícula ultrapassa a capacidade da turma em pelo menos uma aula.';
    return save('classes',updated);
   },studentId ? undefined : ()=>details(id,value,start));
   if(!experimental) return;
   function updateTimes(selected='') {
    const chosen=form.elements.date.value;
    const item = selectedClass(form);
    const times=item && date(chosen) ? schedule(item).filter(row=>row.day===weekday(chosen))
     .map(row=>[row.start,`${row.start}–${row.end} · ${occupied(item,chosen,row.start)}/${item.capacity} ocupados`]) : [];
    form.elements.start.innerHTML=`<option value="">${times.length?'Selecione':'Nenhuma aula neste dia'}</option>`+optionTags(times,selected);
    if(times.length===1) form.elements.start.value=times[0][0];
   }
   form.elements.date.addEventListener('change',()=>updateTimes());
   form.elements.classId?.addEventListener('change',()=>updateTimes());
   updateTimes(start);
  }

  function resourceList(collection,meta) {
   const rows=[...state[collection]].sort(byName);
   return rows.length ? `<ul class="studio-list">${rows.map(row=>`<li><span><strong>${clean(row.name)}</strong>
    <small>${clean(meta(row))}</small></span>${button(collection,'Editar',row.id)}</li>`).join('')}</ul>` : empty('Nenhum cadastro ainda.');
  }
  const visible = (item,teacher=item.teacher) => (!filters.unit || roomUnit(item.room)===filters.unit) &&
   (!filters.room || item.room===filters.room) && (!filters.teacher || teacher===filters.teacher);
  const filterBar = () => `<div class="studio-filters">
    ${selectField('unit','Unidade',optionsFor(state.units),filters.unit,'Todas')}
    ${selectField('room','Sala',roomOptions(filters.unit),filters.room,'Todas')}
    ${selectField('teacher','Professor',teacherOptions(),filters.teacher,'Todos')}</div>`;
  function classList() {
   const classes=state.classes.filter(item=>visible(item)).sort(byName);
   if (!classes.length) return empty(state.classes.length?'Nenhuma turma com esses filtros.':'Cadastre uma turma para montar a grade do estúdio.');
   return `<div class="studio-class-grid">${classes.map(item=>`<article class="studio-card studio-class">
    <div class="studio-class-heading"><h2>${clean(item.name)}</h2><span class="studio-tag ${item.type==='project'?'project':''}">${item.type==='project'?'Projeto':'Regular'}</span></div>
    <p>${clean([modalityName(item),venue(item.room),name('teachers',item.teacher)].filter(Boolean).join(' · '))}</p>
    <p class="studio-muted">${clean(projectPeriod(item))}</p>
    <p class="studio-muted">${schedule(item).map(slot=>`${weekdays[slot.day]} ${slot.start}–${slot.end}`).join(' · ')}</p>
    <footer><span>${item.enrolled.length}/${item.capacity} matriculados</span>${button('class','Ver turma',item.id)}</footer>
    </article>`).join('')}</div>`;
  }
  function entries(day,value) {
   return state.classes.flatMap(item=>(!value || inPeriod(item,value)) ?
    item.slots.filter(slot=>slot.day===day && visible(item,value?sessionTeacher(item,value,slot.start):item.teacher))
     .map(slot=>({item,slot})) : []).sort((a,b)=>a.slot.start.localeCompare(b.slot.start) || byName(a.item,b.item));
  }
  function session({item,slot},value,compact=false) {
   const used=occupied(item,value,slot.start);
   const experimental=headcount(item,value,slot.start);
   const cards=used-item.enrolled.length-experimental;
   return `<button type="button" data-tone="${clean(item.modality)}" class="studio-session ${item.type==='project'?'project':''}"
    data-studio-action="session" data-studio-id="${clean(item.id)}" data-studio-date="${value}" data-studio-start="${slot.start}">
    <span class="studio-time">${slot.start}–${slot.end}${item.type==='project'?' · Projeto':''}</span>
    <strong>${clean(item.name)}</strong>${compact?'':`<small>${clean(venue(item.room))}</small>`}
    <small>${clean(name('teachers',sessionTeacher(item,value,slot.start)))}</small>
    <span class="studio-occupancy${used>=item.capacity?' full':''}">${used}/${item.capacity} ocupados</span>
    ${experimental?`<small class="studio-experimental">${experimental} ${experimental===1?'experimental':'experimentais'}</small>`:''}
    ${cards?`<small>${cards} ${cards===1?'reserva':'reservas'} de card</small>`:''}
    </button>`;
  }

  function dailyAgenda(value) {
   const sessions = entries(weekday(value),value);
   const rooms=state.rooms.filter(r=>(!filters.unit || r.unit===filters.unit) && (!filters.room || filters.room===r.id));
   if(!rooms.length) return empty('Nenhuma sala encontrada.');
   const times=[...new Set(sessions.map(e=>e.slot.start))].sort();
   if(!times.length) return empty('Nenhuma aula neste dia. Confira os filtros ou escolha outra data.');
   const firstHour=Number(times[0].slice(0,2));
   const lastHour=Math.max(...sessions.map(e=>Math.ceil(Number(e.slot.end.slice(0,2))+Number(e.slot.end.slice(3))/60)));
   for(let hour=firstHour;hour<lastHour;hour++){
    const label=String(hour).padStart(2,'0')+':00';
    if(!times.includes(label)) times.push(label);
   }
   times.sort();
   const now=new Date(),clock=now.toTimeString().slice(0,5);
   const current=value===iso(now);
   const free=(room,t)=>{
    const busy=state.classes.some(item=>item.room===room.id && inPeriod(item,value) &&
     item.slots.some(slot=>slot.day===weekday(value) && slot.start<=t && slot.end>t));
    if(busy) return '<small>Em uso</small>';
    return demoAccess.allows('turmas')?`<button class="slot-add" data-studio-action="slot" data-studio-id="${clean(room.id)}" data-studio-start="${t}" aria-label="Criar turma em ${clean(room.name)} às ${t}" title="Criar turma neste horário">+</button>`:'—';
   };
   return `<div class="hub-day-head"><strong>${weekdays[weekday(value)]}, ${fullDate(value)}</strong>
    <span>${sessions.length} ${sessions.length===1?'aula':'aulas'} · ${rooms.length} ${rooms.length===1?'sala':'salas'}</span></div>
    <div class="day-cards">${sessions.map(e=>session(e,value)).join('')}</div>
    <div class="hub-day" role="region" aria-label="Agenda por sala" tabindex="0">
    <table style="min-width:${rooms.length*219+83}px"><thead><tr><th>Hora</th>${rooms.map(r=>`<th scope="col">${clean(r.name)}${filters.unit?'':`<small>${clean(name('units',r.unit))}</small>`}</th>`).join('')}</tr></thead>
    <tbody>${times.map(t=>`<tr><th scope="row">${t}</th>${rooms.map(r=>{
     const matches=sessions.filter(e=>e.item.room===r.id && e.slot.start===t);
     return `<td>${matches.map(e=>`<div class="${current && t<=clock && clock<e.slot.end?'live':''}">${session(e,value,true)}</div>`).join('') || free(r,t)}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function week(view) {
   const current=iso(new Date());
   const days=weekdays.map((label,index)=>{
    const value=shift(agendaMonday,index);
    return {label,value,sessions:entries(index,value)};
   });
   const title=day=>`<span>${day.label}</span> <small>${shortDate(day.value)}</small>`;
   if (!days.some(day=>day.sessions.length)) return empty('Nenhuma aula nesta semana com os filtros selecionados.');
   if (view==='list') return `<div class="studio-agenda-list" aria-label="Aulas da semana">${days.filter(day=>day.sessions.length).map(day=>
    `<section class="studio-day${day.value===current?' today':''}"><h2>${title(day)}</h2>
     <div class="studio-list-sessions">${day.sessions.map(entry=>session(entry,day.value)).join('')}</div></section>`).join('')}</div>`;
   const times=[...new Set(days.flatMap(day=>day.sessions.map(entry=>entry.slot.start)))].sort();
   return `<div class="studio-calendar-scroll" tabindex="0" role="region" aria-label="Grade semanal por horário de início">
    <table class="studio-calendar"><thead><tr><th scope="col">Início</th>${days.map(day=>
     `<th scope="col"${day.value===current?' class="today" aria-current="date"':''}>${title(day)}</th>`).join('')}</tr></thead>
    <tbody>${times.map(start=>`<tr><th scope="row">${start}</th>${days.map(day=>
     `<td${day.value===current?' class="today"':''}>${day.sessions.filter(entry=>entry.slot.start===start)
      .map(entry=>session(entry,day.value)).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function grade() {
   const rows=weekdays.flatMap((day,index)=>entries(index).map(({item,slot})=>`<tr>
    <td>${day}</td><td>${slot.start}–${slot.end}</td><td>${button('class',clean(item.name),item.id)}</td>
    <td>${clean(venue(item.room))}</td><td>${clean(name('teachers',item.teacher))}</td><td>${clean(projectPeriod(item))}</td></tr>`));
   return rows.length ? `<div class="studio-table-wrap studio-card"><table class="studio-table"><thead><tr>
    <th>Dia</th><th>Horário</th><th>Turma</th><th>Unidade e sala</th><th>Professor</th><th>Vigência</th>
    </tr></thead><tbody>${rows.join('')}</tbody></table></div>` : empty('Nenhum horário encontrado.');
  }
  function teacherAgenda() {
   teacherDate ??= iso(new Date());
   if (demoAccess.user?.role==='teacher') teacherId=demoAccess.user.id;
   if (!find('teachers',teacherId)) teacherId = find('teachers','bella')?.id || state.teachers[0]?.id;
   const sessions = Array.from({length:7},(_,offset)=>shift(teacherDate,offset)).flatMap(value=> state.classes.filter(item=>inPeriod(item,value)).flatMap(item=>item.slots
    .filter(slot=>slot.day===weekday(value) && (item.teacher===teacherId || sessionTeacher(item,value,slot.start)===teacherId))
    .map(slot=>({item,slot,value}))).sort((a,b)=>a.slot.start.localeCompare(b.slot.start) || byName(a.item,b.item)));
   return `<div class="studio-filters studio-teacher-filters">
    ${demoAccess.user?.role==='teacher'?'':selectField('teacher-profile','Professor de demonstração',teacherOptions(),teacherId,'')}
    <label>Semana a partir de<input id="studio-teacher-date" type="date" value="${teacherDate}"></label>
    </div>${sessions.length?`<ul class="studio-card studio-teacher-list">${sessions.map(({item,slot,value})=>{
     const record = occurrence(item,value,slot.start);
     const assigned = sessionTeacher(item,value,slot.start)===teacherId;
     const canRequest = assigned && item.teacher===teacherId && value>=iso(new Date()) && record.request?.status!=='pending';
     const status = !assigned ? `Substituição confirmada · ${name('teachers',record.substitute)}` :
      record.request?.status==='pending' ? 'Substituição aguardando administração' :
      record.substitute ? 'Aula como substituto' : record.request?.status==='declined' ? 'Pedido encerrado · Professor titular mantido' : '';
     const count = occupied(item,value,slot.start);
     return `<li data-date="${value}" data-start="${slot.start}"><div class="studio-teacher-lesson">
      <span class="studio-teacher-time">${shortDate(value)}<br>${slot.start}–${slot.end}</span><div>
      <strong>${clean(item.name)}</strong>
      <small>${clean(venue(item.room))} · ${count} ${count===1?'aluno':'alunos'} na aula</small>
      ${status?`<small>${clean(status)}</small>`:''}</div></div><div class="studio-tools">
      ${assigned?button('attendance',record.attendance || value>iso(new Date())?'Ver chamada':'Fazer chamada',item.id,true):''}
      ${assigned && item.teacher===teacherId && value>=iso(new Date())?button('teacher-cover','Definir substituto',item.id):''}
      ${canRequest?button('request-cover','Pedir substituição',item.id):''}</div></li>`;
    }).join('')}</ul>` : empty('Nenhuma aula para este professor na data selecionada.')}`;
  }

  function pendingCoverRequests() {
   const requests = state.sessions.filter(record=>record.request?.status==='pending').filter(record=>{
    const item = find('classes',record.classId);
    return item && record.date>=iso(new Date()) && slotOn(item,record.date,record.start);
   }).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
   return requests.length ? section('Pedidos de substituição',`<ul class="studio-list">${requests.map(record=>{
    const item = find('classes',record.classId);
    return `<li data-date="${record.date}" data-start="${record.start}"><span><strong>${clean(item.name)}</strong>
     <small>${fullDate(record.date)} · ${record.start} · ${clean(name('teachers',item.teacher))}</small></span>
     ${button('review-cover','Revisar pedido',item.id)}</li>`;
   }).join('')}</ul>`) : '';
  }

  function draw() {
   const [title,subtitle]=sections[route];
   let content;
   let actions='';
   if(route==='estrutura') {
    actions=button('units','+ Nova unidade')+ (state.units.length ? button('rooms','+ Nova sala','',true) : '');
    content=`<div class="studio-resource-grid">${section('Unidades',resourceList('units',row=>row.address || 'Endereço não informado'))}
     ${section('Salas',resourceList('rooms',row=>`${name('units',row.unit)} · ${row.capacity} lugares`))}</div>`;
   } else if(route==='modalidades') {
    actions=button('areas','+ Nova área de ensino')+button('modalities','+ Nova modalidade','',true);
    content=`<div class="studio-resource-grid">${section('Modalidades',resourceList('modalities',areaName))}
     ${section('Áreas de ensino',resourceList('areas',row=>{
      const count=state.modalities.filter(item=>areaId(item)===row.id).length;
      return count===1?'1 modalidade':`${count} modalidades`;
     }))}</div>`;
   } else if(route==='professores') {
    actions=button('teachers','+ Novo professor','',true);
    content=section('Equipe',resourceList('teachers',row=>[row.modalities?.map(id=>name('modalities',id)).join(', ') || row.specialty,row.email,row.phone,
     state.classes.filter(item=>item.teacher===row.id).map(item=>item.name).join(', ')].filter(Boolean).join(' · ')));
   } else if(route==='turmas') {
    actions=button('new-class','+ Nova turma','',true);
    content=filterBar()+classList()+(!state.rooms.length || !state.teachers.length || !state.modalities.length ?
     '<p class="studio-muted">Para começar, cadastre uma sala em <a href="#estrutura">Unidades e salas</a>, uma <a href="#modalidades">modalidade</a> e um <a href="#professores">professor vinculado</a>.</p>':'');
   } else if(route==='minhas-aulas') {
    content=teacherAgenda();
   } else if(route==='grade') {
    actions=demoAccess.allows('turmas')?'<a class="btn studio-link" href="#turmas">Gerenciar turmas</a>':'';
    content=filterBar()+grade();
   } else {
    agendaDate ??= iso(new Date());
    agendaMonday ??= monday(agendaDate);
    actions='<a class="btn studio-link" href="#grade">Ver grade</a>'+(demoAccess.allows('turmas')?button('new-class','+ Nova turma','',true):'');
    if (demoAccess.user.role==='consultant') actions=
     '<a class="btn studio-link" href="#alunos/novo">+ Novo aluno</a>'+button('new-sale','+ Nova venda','',true);
    const daily = agendaView==='day';
    const viewButton=(value,label)=>`<button type="button" class="btn" data-studio-action="view-${value}" aria-pressed="${value===agendaView}">${label}</button>`;
    content=(demoAccess.management()?pendingCoverRequests():'')+filterBar()+`<div class="studio-weekbar">
     ${daily ? `<label class="studio-agenda-date">Data<input id="studio-agenda-date" type="date" value="${agendaDate}"></label>` :
      `<strong>${fullDate(agendaMonday)} a ${fullDate(shift(agendaMonday,6))}</strong>`}
     <div class="studio-tools">${daily?button('day-prev','Dia anterior'):button('week-prev','Semana anterior')}
      ${button('agenda-today','Hoje')}${daily?button('day-next','Próximo dia'):button('week-next','Próxima semana')}</div>
     <div class="studio-tools studio-view" role="group" aria-label="Visualização da agenda">${viewButton('day','Dia')}${viewButton('calendar','Semana')}${viewButton('list','Lista semanal')}</div>
    </div>`+(daily ? dailyAgenda(agendaDate) : week(agendaView));
   }
   root.innerHTML=`<div class="studio-page"><div class="studio-heading"><div><h1 class="page-title">${uiIcon(pageIcon)}<span>${title}</span></h1><p>${subtitle}</p></div><div class="studio-tools">${actions}</div></div>
    ${content}<p class="demo">Protótipo · Cadastros e agenda salvos neste navegador.</p></div>`;
   const filterControls=root.querySelector('.studio-filters');
   filterControls?.addEventListener('change',event=>{
    const field=event.target.name;
    if (event.target.id==='studio-teacher-date' || field==='teacher-profile') {
     if (field==='teacher-profile') teacherId=event.target.value;
     else if (date(event.target.value)) teacherDate=event.target.value;
     draw();
     root.querySelector(field==='teacher-profile'?'[name="teacher-profile"]':'#studio-teacher-date')?.focus();
     return;
    }
    if(field==='unit') filters.room='';
    filters[field]=event.target.value;
    draw();
    root.querySelector(`.studio-filters select[name="${field}"]`)?.focus();
   });
   root.querySelector('#studio-agenda-date')?.addEventListener('change',event=>{
    if (!date(event.target.value)) { event.target.value=agendaDate; return; }
    agendaDate=event.target.value;
    agendaMonday=monday(agendaDate);
    draw();
    root.querySelector('#studio-agenda-date').focus();
   });
   root.querySelector('.studio-page').addEventListener('click',event=>{
    const target=event.target.closest('[data-studio-action]');
    if(!target) return;
    const action=target.dataset.studioAction;
    const id=target.dataset.studioId;
    if(['units','rooms','teachers','modalities','areas'].includes(action)) resourceForm(action,id);
    if(action==='new-sale' && demoAccess.allows('produtos')) commerce.agendaSale(filters.unit,notify);
    if(action==='new-class') classForm();
    if(action==='class') details(id);
    if(action==='slot'){
     const start=target.dataset.studioStart;
     const end=Number(start.slice(0,2))+1;
     classForm(null,{room:id,day:weekday(agendaDate),start,end:end<24?String(end).padStart(2,'0')+start.slice(2):'23:59'});
    }
    if(action==='session'){
     const {studioDate:value,studioStart:start}=target.dataset;
     if(value===iso(new Date())) attendanceForm(find('classes',id),value,start);
     else details(id,value,start);
    }
    if (['attendance','request-cover','review-cover','teacher-cover'].includes(action)) {
     const row = target.closest('[data-date]');
     const item = find('classes',id);
     if (!row || !item) return;
     const {date:value,start} = row.dataset;
     if (action==='attendance') attendanceForm(item,value,start);
     if (action==='request-cover') requestCover(item,value,start);
     if (action==='teacher-cover' && route==='minhas-aulas' && item.teacher===teacherId && sessionTeacher(item,value,start)===teacherId) assignCover(item,value,start);
     if (action==='review-cover') assignCover(item,value,start);
    }
    if(action.startsWith('view-')) {
     agendaView=action.slice(5);
     draw();
     root.querySelector(`[data-studio-action="${action}"]`)?.focus();
    }
    if(action==='agenda-today' || action.startsWith('day-') || action.startsWith('week-')) {
     if (action==='agenda-today') agendaDate=iso(new Date());
     else if (action.startsWith('day-')) agendaDate=shift(agendaDate,action==='day-prev'?-1:1);
     else agendaDate=shift(agendaDate,action==='week-prev'?-7:7);
     agendaMonday=monday(agendaDate);
     draw();
     root.querySelector(`[data-studio-action="${action}"]`)?.focus();
    }
   });
  }
  if (studentAction?.kind==='schedule') registration('',true,'','',studentAction.student);
  else if (studentAction?.kind==='result') editTrial(find('classes',studentAction.classId),studentAction.trialId);
  else draw();
 }

 function studentClasses(student) {
  return load().classes.filter(item=>item.enrolled.includes(student) || item.trials.some(trial=>trial.student===student))
   .map(item=>({id:item.id,name:item.name,enrolled:item.enrolled.includes(student),
    trials:item.trials.filter(trial=>trial.student===student).map(trial=>({...trial,status:trialStatus(trial)}))}));
 }
 const arrivalKey=demoData.key('kpopk-school-arrivals-v1');
 function arrivals() { return JSON.parse(localStorage.getItem(arrivalKey) || '{}'); }
 function studentAgenda(student) {
  const state=load(), bookings=planDirectory.bookings().filter(b=>b.student===student);
  const checked=arrivals();
  return Array.from({length:7},(_,i)=>shift(iso(new Date()),i)).flatMap((value,i)=>
   state.classes.filter(item=>inPeriod(item,value)).flatMap(item=>item.slots.filter(slot=>
    slot.day===weekday(value) && (item.enrolled.includes(student) ||
     bookings.some(b=>b.classId===item.id && atSession(b,value,slot.start)) ||
     item.trials.some(t=>t.student===student && trialStatus(t)!=='Cancelada' && atSession(t,value,slot.start))))
    .map(slot=>{
     const key=JSON.stringify([student,item.id,value,slot.start]);
     const room=state.rooms.find(r=>r.id===item.room);
     const unit=state.units.find(u=>u.id===room?.unit);
     return {key,date:value,today:i===0,start:slot.start,end:slot.end,name:item.name,venue:[unit?.name,room?.name].filter(Boolean).join(' · '),checked:Boolean(checked[key])};
    })).sort((a,b)=>a.start.localeCompare(b.start)));
 }
 function arrive(student,key,confirmed=true) {
  if (!studentAgenda(student).some(row=>row.today && row.key===key)) return false;
  const updated=arrivals();
  if (confirmed) updated[key]=true;
  else if (demoAccess.allows('alunos')) delete updated[key];
  else return false;
  localStorage.setItem(arrivalKey,JSON.stringify(updated));
  return true;
 }
 return {render,studentAgenda,arrive,teachers:()=>load().teachers,rooms:()=>load().rooms,studentClasses,cardSessions,classes:()=>load().classes,units:()=>load().units,hasRoute:route=>Object.hasOwn(sections,route),
  studentAction:(notify,action)=>render(null,null,notify,null,action)};
})();
