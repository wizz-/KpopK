'use strict';

const studioDirectory = (() => {
 const storageKey = demoData.key('kpopk-studio-v1');
 const weekdays = ['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo'];
 const sections = {
  agenda: ['Agenda do estúdio','Veja as aulas da semana em todas as unidades.'],
  grade: ['Grade de horários','Consulte os horários recorrentes e os períodos dos projetos.'],
  turmas: ['Turmas','Organize horários, matrículas e aulas experimentais.'],
  estrutura: ['Unidades e salas','Cadastre os espaços e a capacidade de cada sala.'],
  professores: ['Professores','Cadastre os professores e consulte suas turmas.'],
  modalidades: ['Modalidades','Cadastre os tipos de aula do estúdio.']
 };
 const initialAreas = [{id:'dança',name:'Dança'},{id:'música',name:'Música'},{id:'outra',name:'Outra'}];
 const filters = {unit:'',room:'',teacher:''};
 let agendaMonday;
 let agendaView;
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
  `<button type="button" class="btn${primary?' primary':''}" data-studio-action="${action}" data-studio-id="${clean(id)}">${label}</button>`;
 const empty = message => `<p class="studio-empty">${message}</p>`;
 const section = (title,content) => `<section class="studio-card"><h2>${title}</h2>${content}</section>`;

 function load() {
  const initial = {units:[],rooms:[],teachers:[],areas:initialAreas,modalities:[],classes:[]};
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
  if (item.type==='project' && item.trials.length) return 'Cancele os agendamentos experimentais antes de transformar a turma em projeto.';
  for (const trial of item.trials) {
   if (!item.slots.some(slot=>slot.day===weekday(trial.date) && slot.start===trial.start) ||
       !inPeriod(item,trial.date)) return 'Há uma experimental vinculada a um horário alterado. Cancele ou reagende antes de salvar.';
   if (occupied(item,trial.date,trial.start)>item.capacity) return 'Há uma aula experimental que ultrapassa a capacidade informada.';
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

 function occupied(item,value,start) {
  return item.enrolled.length+item.trials.filter(trial=>trial.date===value && trial.start===start).length;
 }

 function render(root,route,notify,pageIcon) {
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

  function save(collection,item) {
   const current = state[collection];
   const items = current.some(row=>row.id===item.id) ? current.map(row=>row.id===item.id?item:row) : [...current,item];
   const updated = {...state,[collection]:items};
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
    draw();
    notify('Alterações salvas.');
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

  function classForm(id) {
   const item = find('classes',id);
   if (!state.rooms.length || !state.teachers.length || !state.modalities.length) {
    notify('Cadastre uma sala, uma modalidade e um professor vinculado para criar uma turma.');
    return;
   }
   const row = item || {type:'regular',slots:[{day:0,start:'',end:''}],enrolled:[],trials:[]};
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
   const trials = value ? item.trials.filter(trial=>trial.date===value && trial.start===start) :
    [...item.trials].sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
   const enrolled = [...item.enrolled].sort((a,b)=>studentName(a).localeCompare(studentName(b),'pt-BR'));
   const people = (rows,kind) => rows.length ? `<ul class="studio-roster">${rows.map(entry=>{
    const id = kind==='trial' ? entry.student : entry;
    const detail = kind==='trial' && !value ? `<small>${fullDate(entry.date)} · ${entry.start}</small>` : '';
    return `<li><span><strong>${clean(studentName(id))}</strong>${detail}</span>${value?'':button(kind==='trial'?'remove-trial':'remove-enrolled','Remover',kind==='trial'?entry.id:id)}</li>`;
   }).join('')}</ul>` : empty(kind==='trial'?'Nenhuma aula experimental agendada.':'Nenhum aluno matriculado.');
   return section('Matriculados',people(enrolled,'enrolled'))+
    (item.type==='regular'?section('Experimentais',people(trials,'trial')):'');
  }

  function details(id,value='',start='') {
   const item = find('classes',id);
   if (!item) return;
   const slot = value && item.slots.find(row=>row.day===weekday(value) && row.start===start);
   const controls = value ? button('manage-class','Gerenciar turma',id)+
    (item.type==='regular' && value>=iso(new Date()) ? button('trial','Agendar experimental',id,true) : '') :
    button('edit-class','Editar turma',id)+button('enroll','Vincular aluno',id,true)+
    (item.type==='regular'?button('trial','Agendar experimental',id):'');
   const scheduleText = slot ? `${fullDate(value)} · ${slot.start}–${slot.end}` :
    schedule(item).map(row=>`${weekdays[row.day]} ${row.start}–${row.end}`).join(' · ');
   const total = value ? occupied(item,value,start) : item.enrolled.length;
   const {dialog} = modal(item.name,`<p class="studio-muted">${clean([scheduleText,modalityName(item),venue(item.room),name('teachers',item.teacher)].join(' · '))}</p>
    <p class="studio-muted">${clean(projectPeriod(item))} · ${total}/${item.capacity} ${value?'lugares ocupados':'matriculados'}</p>
    <div class="studio-tools">${controls}</div>${roster(item,value,start)}`,null);
   dialog.addEventListener('click',event=>{
    const target = event.target.closest('[data-studio-action]');
    if (!target) return;
    const action = target.dataset.studioAction;
    const targetId = target.dataset.studioId;
    dialog.close();
    if(action==='manage-class') details(id);
    if(action==='edit-class') classForm(id);
    if(action==='enroll' || action==='trial') registration(id,action==='trial',value,start);
    if(action==='remove-enrolled' || action==='remove-trial') {
     const experimental = action==='remove-trial';
     modal(experimental?'Cancelar experimental':'Remover matrícula',`<p>Confirme a retirada do aluno desta ${experimental?'aula experimental':'turma'}.</p>`,
      experimental?'Cancelar experimental':'Remover matrícula',()=>{
       const updated = experimental ? {...item,trials:item.trials.filter(entry=>entry.id!==targetId)} :
        {...item,enrolled:item.enrolled.filter(entry=>entry!==targetId)};
       return save('classes',updated);
      },()=>details(id));
    }
   });
  }

  function registration(id,experimental,value='',start='') {
   const item = find('classes',id);
   if (!item || (experimental && item.type==='project')) return;
   const candidates = students.filter(student=>!item.enrolled.includes(student.id));
   if(!candidates.length) {
    notify('Cadastre um aluno disponível no menu Alunos antes de fazer o vínculo.');
    details(id,value,start);
    return;
   }
   const body = `<p class="studio-muted">${clean(item.name)}</p><div class="studio-fields">
    ${selectField('student','Aluno *',optionsFor(candidates),'','Selecione',true)}
    ${experimental ? field('date','Data da aula *',value || iso(new Date()),'date',`required min="${iso(new Date())}"`)+
     selectField('start','Horário *',[],start,'Selecione',true) : ''}</div>`;
   const {form} = modal(experimental?'Agendar experimental':'Vincular aluno',body,'Salvar vínculo',values=>{
    if(!candidates.some(student=>student.id===values.student)) return 'Selecione um aluno cadastrado.';
    if(experimental) {
     if(!date(values.date) || values.date<iso(new Date()) || !item.slots.some(slot=>slot.day===weekday(values.date) && slot.start===values.start)) return 'Escolha uma data e um horário da turma.';
     if(item.trials.some(trial=>trial.student===values.student && trial.date===values.date && trial.start===values.start)) return 'O aluno já tem experimental neste horário.';
     if(occupied(item,values.date,values.start)>=item.capacity) return 'A aula está lotada.';
     return save('classes',{...item,trials:[...item.trials,{id:uid(),...values}]});
    }
    const remainingTrials = item.trials.filter(trial=>trial.student!==values.student);
    const updated = {...item,enrolled:[...item.enrolled,values.student],trials:remainingTrials};
    if(updated.enrolled.length>item.capacity || remainingTrials.some(trial=>trial.date>=iso(new Date()) &&
      occupied(updated,trial.date,trial.start)>item.capacity)) return 'A matrícula ultrapassa a capacidade da turma em pelo menos uma aula.';
    return save('classes',updated);
   },()=>details(id,value,start));
   if(!experimental) return;
   function updateTimes(selected='') {
    const chosen=form.elements.date.value;
    const times=date(chosen) ? schedule(item).filter(row=>row.day===weekday(chosen))
     .map(row=>[row.start,`${row.start}–${row.end} · ${occupied(item,chosen,row.start)}/${item.capacity} ocupados`]) : [];
    form.elements.start.innerHTML=`<option value="">${times.length?'Selecione':'Nenhuma aula neste dia'}</option>`+optionTags(times,selected);
    if(times.length===1) form.elements.start.value=times[0][0];
   }
   form.elements.date.addEventListener('change',()=>updateTimes());
   updateTimes(start);
  }

  function resourceList(collection,meta) {
   const rows=[...state[collection]].sort(byName);
   return rows.length ? `<ul class="studio-list">${rows.map(row=>`<li><span><strong>${clean(row.name)}</strong>
    <small>${clean(meta(row))}</small></span>${button(collection,'Editar',row.id)}</li>`).join('')}</ul>` : empty('Nenhum cadastro ainda.');
  }
  const visible = item => (!filters.unit || roomUnit(item.room)===filters.unit) &&
   (!filters.room || item.room===filters.room) && (!filters.teacher || item.teacher===filters.teacher);
  const filterBar = () => `<div class="studio-filters">
    ${selectField('unit','Unidade',optionsFor(state.units),filters.unit,'Todas')}
    ${selectField('room','Sala',roomOptions(filters.unit),filters.room,'Todas')}
    ${selectField('teacher','Professor',teacherOptions(),filters.teacher,'Todos')}</div>`;
  function classList() {
   const classes=state.classes.filter(visible).sort(byName);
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
   return state.classes.filter(visible).flatMap(item=>(!value || inPeriod(item,value)) ?
    item.slots.filter(slot=>slot.day===day).map(slot=>({item,slot})) : []).sort((a,b)=>a.slot.start.localeCompare(b.slot.start) || byName(a.item,b.item));
  }
  function session({item,slot},value) {
   const used=occupied(item,value,slot.start);
   const experimental=used-item.enrolled.length;
   return `<button type="button" class="studio-session ${item.type==='project'?'project':''}"
    data-studio-action="session" data-studio-id="${clean(item.id)}" data-studio-date="${value}" data-studio-start="${slot.start}">
    <span class="studio-time">${slot.start}–${slot.end}${item.type==='project'?' · Projeto':''}</span>
    <strong>${clean(item.name)}</strong><small>${clean(venue(item.room))}</small>
    <small>${clean(name('teachers',item.teacher))}</small>
    <span class="studio-occupancy${used>=item.capacity?' full':''}">${used}/${item.capacity} ocupados</span>
    ${experimental?`<small class="studio-experimental">${experimental} ${experimental===1?'experimental':'experimentais'}</small>`:''}
    </button>`;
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
   } else if(route==='grade') {
    actions='<a class="btn studio-link" href="#turmas">Gerenciar turmas</a>';
    content=filterBar()+grade();
   } else {
    agendaMonday ??= monday(iso(new Date()));
    actions='<a class="btn studio-link" href="#grade">Ver grade</a>';
    const view=agendaView ?? (typeof matchMedia==='function' && matchMedia('(max-width:760px)').matches?'list':'calendar');
    const viewButton=(value,label)=>`<button type="button" class="btn" data-studio-action="view-${value}" aria-pressed="${value===view}">${label}</button>`;
    content=filterBar()+`<div class="studio-weekbar"><strong>${fullDate(agendaMonday)} a ${fullDate(shift(agendaMonday,6))}</strong>
     <div class="studio-tools">${button('week-prev','Semana anterior')}${button('week-today','Hoje')}${button('week-next','Próxima semana')}</div>
     <div class="studio-tools studio-view" role="group" aria-label="Visualização da agenda">${viewButton('calendar','Semana')}${viewButton('list','Lista')}</div></div>`+week(view);
   }
   root.innerHTML=`<div class="studio-page"><div class="studio-heading"><div><h1 class="page-title">${uiIcon(pageIcon)}<span>${title}</span></h1><p>${subtitle}</p></div><div class="studio-tools">${actions}</div></div>
    ${content}<p class="demo">Protótipo · Cadastros e agenda salvos neste navegador.</p></div>`;
   const filterControls=root.querySelector('.studio-filters');
   filterControls?.addEventListener('change',event=>{
    const field=event.target.name;
    if(field==='unit') filters.room='';
    filters[field]=event.target.value;
    draw();
    root.querySelector(`.studio-filters select[name="${field}"]`)?.focus();
   });
   root.querySelector('.studio-page').addEventListener('click',event=>{
    const target=event.target.closest('[data-studio-action]');
    if(!target) return;
    const action=target.dataset.studioAction;
    const id=target.dataset.studioId;
    if(['units','rooms','teachers','modalities','areas'].includes(action)) resourceForm(action,id);
    if(action==='new-class') classForm();
    if(action==='class') details(id);
    if(action==='session') details(id,target.dataset.studioDate,target.dataset.studioStart);
    if(action==='view-calendar' || action==='view-list') {
     agendaView=action.slice(5);
     draw();
     root.querySelector(`[data-studio-action="${action}"]`)?.focus();
    }
    if(action.startsWith('week-')) {
     agendaMonday=action==='week-today'?monday(iso(new Date())):shift(agendaMonday,action==='week-prev'?-7:7);
     draw();
     root.querySelector(`[data-studio-action="${action}"]`)?.focus();
    }
   });
  }
  draw();
 }

 return {render,hasRoute:route=>Object.hasOwn(sections,route)};
})();
