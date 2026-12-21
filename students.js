'use strict';

const studentDirectory = (() => {
 const key = demoData.key('kpopk-students-v1');
 const statuses = ['Interessado', 'Em aula experimental', 'Matriculado', 'Inativo'];
 const styles = ['K-pop', 'Hip-hop', 'Jazz Funk', 'Jazz', 'Dança contemporânea', 'Outra'];
 const states = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
 const today = () => {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
 };
 const age = birth => {
  const current = today();
  return Number(current.slice(0,4))-Number(birth.slice(0,4))-(current.slice(5)<birth.slice(5)?1:0);
 };
 const stored = () => {
  let items;
  try {
   items = JSON.parse(localStorage.getItem(key));
  } catch { /* Use the demonstration records if storage is unavailable. */ }
  const students = Array.isArray(items) ? items : structuredClone(demoData.students || []);
  return students.map(student=>student.guardianId===undefined && student.guardianName && student.guardianPhone
   ? {...student,guardianId:'responsavel-'+student.id} : student);
 };
 const digits = value => value.replace(/\D/g,'');
 function guardians(students = stored()) {
  return [...new Map(students.filter(item=>item.guardianId && item.guardianName && item.guardianPhone)
   .map(item=>[item.guardianId,{id:item.guardianId,name:item.guardianName,phone:item.guardianPhone}])).values()]
   .sort((first,second)=>first.name.localeCompare(second.name,'pt-BR'));
 }
 const telephone = 'inputmode="tel" autocomplete="off"';
 const channels = ['WhatsApp','Telefone','E-mail','Instagram','Presencial','Outro'];
 const displayDate = value => value.split('-').reverse().join('/');
 const sections = [
  ['identificacao','Dados do aluno','Identificação e situação no estúdio.'],
  ['contato','Contato e endereço','Canais para falar com o aluno e dados de localização.'],
  ['responsavel','Responsável e emergência','Contatos de referência para o estúdio.'],
  ['danca','Perfil de dança','Interesses, experiência e disponibilidade.'],
  ['acompanhamento','Acompanhamento','Equipe de referência e indicação.']
 ];

 function render(root, notify) {
  function listing(moveFocus = false) {
   root.innerHTML = `<div class="students">
    <div class="student-heading"><div><h1 class="page-title" tabindex="-1">${uiIcon('users')}<span>Alunos</span></h1><p>Gerencie os cadastros do estúdio de dança.</p></div>
    <button class="btn primary" type="button" id="new-student">${uiIcon('plus')} Novo aluno</button></div>
    <section class="student-card" aria-label="Diretório de alunos">
     <div class="student-filters">
      <label>Buscar aluno<input type="search" id="student-query" placeholder="Nome, e-mail ou telefone"></label>
      <label>Situação<select id="student-filter"><option value="">Todas</option>${statuses.map(value=>`<option>${value}</option>`).join('')}</select></label>
     </div>
     <p id="student-count" class="muted" role="status"></p><div id="student-results"></div>
    </section><p class="demo">Protótipo · Cadastros salvos neste navegador. Use dados fictícios.</p></div>`;
   const query = root.querySelector('#student-query');
   const filter = root.querySelector('#student-filter');
   const results = root.querySelector('#student-results');
   function refresh() {
    const all = stored();
    const term = normalize(query.value.trim());
    const number = /^[+()\d.\s-]+$/.test(term) ? digits(term) : '';
    const visible = all.filter(student => (!filter.value || filter.value===student.status) &&
     (!term || normalize([student.name,student.email,student.phone,student.guardianPhone].join(' ')).includes(term) ||
      (number && [student.phone,student.guardianPhone].some(phone=>digits(phone || '').includes(number)))))
     .sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
    root.querySelector('#student-count').textContent = visible.length === 1 ? '1 aluno' : `${visible.length} alunos`;
    results.replaceChildren();
    if (!visible.length) {
     results.innerHTML = `<div class="student-empty"><h2>${all.length ? 'Nenhum aluno encontrado' : 'Cadastre o primeiro aluno'}</h2>
      <p>${all.length ? 'Experimente outro termo ou ajuste a situação.' : 'Use Novo aluno para adicionar alguém ao estúdio.'}</p></div>`;
     return;
    }
    for (const student of visible) {
     const button = document.createElement('button');
     button.type = 'button';
     button.className = 'student-row';
     button.innerHTML = `<span class="student-initials" aria-hidden="true"></span><span><strong></strong><small></small></span><span class="student-status"></span>${uiIcon('chevron-right')}`;
     button.querySelector('.student-initials').textContent = student.name.split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase();
     button.querySelector('strong').textContent = student.name;
     button.querySelector('small').textContent = student.interests?.join(', ') || student.phone || student.guardianPhone;
     button.querySelector('.student-status').textContent = student.status;
     button.addEventListener('click',()=>{ location.hash='alunos/'+encodeURIComponent(student.id); });
     results.append(button);
    }
   }
   root.querySelector('#new-student').addEventListener('click',()=>editor());
   query.addEventListener('input',refresh);
   filter.addEventListener('change',refresh);
   refresh();
   if (moveFocus) root.querySelector('h1').focus();
  }

  function profile(id, focus = true) {
   const student = stored().find(item=>item.id===id);
   if (!student) { history.replaceState(null,'','#alunos'); return listing(true); }
   const team = staffDirectory.list();
   const consultant=team.find(member=>member.id===student.consultantId);
   const attending=team.find(member=>member.active && member.id===demoAccess.user?.id);
   const classes = studioDirectory.studentClasses(id);
   const trials = classes.flatMap(item=>item.trials.map(trial=>({...trial,classId:item.id,className:item.name})))
    .sort((a,b)=>(b.date+b.start).localeCompare(a.date+a.start));
   const base='#alunos/'+encodeURIComponent(id);
   const tabKeys=['resumo','aulas','atendimento','planos','vendas'];
   const requested=location.hash.split('/')[2];
   const tab=tabKeys.includes(requested)?requested:'resumo';
   const nextTrial=trials.filter(t=>t.status==='Agendada' && t.date>=today()).at(-1);
   const contacts = student.contacts || [];
   const orderedContacts = [...contacts].reverse().sort((a,b)=>b.date.localeCompare(a.date));
   const memberships = classes.filter(item=>item.enrolled);
   const clock=new Date().toTimeString().slice(0,5);
   const upcoming=studioDirectory.studentAgenda(id).filter(a=>!a.today || a.end>clock);
   const next=upcoming[0];
   const contactText = [student.phone,student.email,student.guardianPhone && `Responsável: ${student.guardianPhone}`].filter(Boolean).join(' · ');
   root.innerHTML = `<div class="students">
    <button class="student-back" type="button">${uiIcon('arrow-left')} Voltar para alunos</button>
    <div class="student-heading"><div><h1 class="page-title" tabindex="-1"><span class="hub-initial">${clean(student.name.split(' ').slice(0,2).map(p=>p[0]).join('').toUpperCase())}</span><span>${clean(student.name)}</span></h1>
    <p>${clean([student.status,contactText].filter(Boolean).join(' · '))}</p></div>
    <button class="btn" type="button" id="edit-student">Editar cadastro</button></div>
    ${sectionLinks(['Resumo','Aulas','Atendimento','Planos e contratos','Vendas'].map((label,i)=>[base+'/'+tabKeys[i],label]),tabKeys.indexOf(tab))}
    <div class="hub-profile" data-pane="resumo"><div>
    <div class="hub-classes">${memberships.map(item=>`<a href="${base}/aulas">${uiIcon('calendar-days')}<strong>${clean(item.name)}</strong><span>Ver turma →</span></a>`).join('')}</div>
    <section data-pane="resumo" class="student-card student-profile-card"><h2>Perfil de dança</h2>
     <dl class="student-profile-data">
     ${[['Responsável',student.guardianName],['Próxima experimental',nextTrial && displayDate(nextTrial.date)+' · '+nextTrial.start+' · '+nextTrial.className],['Interesses',student.interests?.join(', ')],['Objetivo',student.goal],['Disponibilidade',student.availability],
      ['Consultor',consultant?.name || student.consultant],['Matrículas',memberships.map(item=>item.name).join(', ')],['Observações',student.notes]]
      .map(([label,value])=>`<div><dt>${label}</dt><dd>${clean(value || '—')}</dd></div>`).join('')}
     </dl></section></div>
     <section class="hub-dark"><h2>Próxima aula</h2>
     ${next?`<div class="next-class"><b>${next.start}</b><strong>${next.today?'Hoje':displayDate(next.date)} · ${clean(next.name)}</strong><span>${clean(next.venue)}</span></div>
     ${next.today?`<button class="btn primary" id="hub-arrive"> ${next.checked?'Desfazer check-in':'Confirmar check-in'}</button>`:''}
     <h3>Próximos 7 dias</h3>${upcoming.slice(1,5).map(a=>`<p class="hub-row">${displayDate(a.date)} · ${a.start} <b>${clean(a.name)}</b></p>`).join('')||'<p>Sem outras aulas.</p>'}`:'<p>Sem aulas nos próximos 7 dias.</p>'}
     <a class="btn" href="${base}/atendimento">Histórico de contatos →</a></section></div>
    <section class="student-card student-profile-card" data-pane="planos" id="student-plans"></section>
    <section class="student-card student-profile-card" data-pane="${tab==='vendas'?'vendas':'planos'}" id="student-commerce"></section>
    <section class="student-card" data-pane="planos" id="student-discount"></section>
    <section data-pane="aulas" class="student-card student-profile-card"><h2>Turmas do aluno</h2><p>${clean(memberships.map(item=>item.name).join(', ') || 'Sem matrícula em turma.')}</p>
     <div class="student-profile-heading"><h2>Aulas experimentais</h2><button class="btn primary" type="button" id="schedule-trial">Agendar experimental</button></div>
     ${trials.length ? `<ul class="student-history">${trials.map(trial=>`<li><div><strong>${clean(trial.className)}</strong>
      <small>${displayDate(trial.date)} · ${clean(trial.start)} · ${clean(trial.status)}</small></div>
      ${trial.status==='Agendada' ? `<button class="btn" type="button" data-trial="${clean(trial.id)}">Registrar resultado</button>` : ''}</li>`).join('')}</ul>` :
      '<p class="muted">Nenhuma aula experimental registrada.</p>'}
    </section>
    <section data-pane="atendimento" class="student-card student-profile-card">
     <div class="student-profile-heading"><h2>Histórico de contatos</h2><button class="btn" type="button" id="new-contact" aria-expanded="false" aria-controls="contact-form">Registrar contato</button></div>
     <form id="contact-form" hidden>
      <div class="student-fields">
       <label>Data do contato *<input name="date" type="date" required max="${today()}" value="${today()}"></label>
       <label>Atendido por *<select name="staffId" required><option value="">Selecione</option>${staffDirectory.options(attending?[attending]:team,attending?.id || (consultant?.active?consultant.id:''))}</select></label>
       <label>Canal *<select name="channel" required><option value="">Selecione</option>${channels.map(channel=>`<option>${channel}</option>`).join('')}</select></label>
       <label class="student-wide">Assunto ou material enviado *<input name="subject" required maxlength="150" placeholder="Tabela de preços, confirmação da aula..."></label>
       <label class="student-wide">Resumo do contato<textarea name="notes" rows="2" maxlength="1000"></textarea></label>
       <label>Próxima ação<input name="nextAction" maxlength="150" placeholder="Perguntar se quer se matricular"></label>
       <label>Data do retorno<input name="followUp" type="date"></label>
      </div>
      <div class="student-profile-heading"><button class="btn primary" type="submit">Salvar contato</button></div>
     </form>
     ${orderedContacts.length ? `<ul class="student-history">${orderedContacts.map(contact=>`<li><div>
      <strong>${clean(contact.subject)}</strong><small>${displayDate(contact.date)} · ${clean(contact.channel)}${contact.staffId ? ` · Atendido por ${clean(team.find(member=>member.id===contact.staffId)?.name || contact.staffName)}` : ''}</small>
      ${contact.notes ? `<p>${clean(contact.notes)}</p>` : ''}
      ${contact.nextAction ? `<p><strong>${contact.completed?'Retorno concluído':'Próxima ação'}</strong> ${clean(contact.nextAction)}
       ${contact.followUp ? `· ${displayDate(contact.followUp)}` : ''}</p>` : ''}</div>
      ${contact.nextAction && !contact.completed ? `<button class="btn" type="button" data-follow-up="${clean(contact.id)}">Concluir retorno</button>` : ''}
     </li>`).join('')}</ul>` : '<p class="muted">Nenhum contato registrado.</p>'}
    </section><p class="demo">Protótipo · Dados salvos neste navegador. Use dados fictícios.</p></div>`;

   root.querySelectorAll('[data-pane]').forEach(panel=>panel.hidden=panel.dataset.pane!==tab);
   root.querySelector('#hub-arrive')?.addEventListener('click',()=>{
    if(studioDirectory.arrive(id,next.key,!next.checked)) notify(next.checked?'Check-in desfeito.':'Check-in confirmado.');
    else notify('A aula já não está disponível.');
    profile(id,false);
   });
   if (tab==='planos') {
    studentPortal.renderDiscounts(root.querySelector('#student-discount'),notify,id);
    planDirectory.renderStudent(root.querySelector('#student-plans'),student,notify,()=>profile(id,false));
   }
   if (tab==='planos' || tab==='vendas') {
    commerce.renderStudent(root.querySelector('#student-commerce'),student,notify,()=>profile(id,false),renderNav,tab);
   }

   function saveContacts(update,message) {
    const updated = stored().map(item=>item.id===id ? {...item,contacts:update(item.contacts || [])} : item);
    try { localStorage.setItem(key,JSON.stringify(updated)); }
    catch { notify('Não foi possível salvar neste navegador.'); return; }
    profile(id,false);
    root.querySelector('#new-contact').focus({preventScroll:true});
    notify(message);
   }
   root.querySelector('.student-back').addEventListener('click',()=>{location.hash='alunos';});
   root.querySelector('#edit-student').addEventListener('click',()=>editor(student));
   const schedule = root.querySelector('#schedule-trial');
   schedule.addEventListener('click',()=>studioDirectory.studentAction(notify,{
    kind:'schedule',student:id,refresh:()=>profile(id,false)
   }));
   root.querySelectorAll('[data-trial]').forEach(button=>button.addEventListener('click',()=>{
    const trial = trials.find(item=>item.id===button.dataset.trial);
    studioDirectory.studentAction(notify,{kind:'result',classId:trial.classId,trialId:trial.id,refresh:()=>profile(id,false)});
   }));
   const contactForm = root.querySelector('#contact-form');
   const newContact = root.querySelector('#new-contact');
   newContact.addEventListener('click',()=>{
    contactForm.hidden = !contactForm.hidden;
    newContact.setAttribute('aria-expanded',String(!contactForm.hidden));
    if (!contactForm.hidden) contactForm.elements.date.focus();
   });
   contactForm.addEventListener('input',event=>event.target.setCustomValidity(''));
   contactForm.addEventListener('submit',event=>{
    event.preventDefault();
    const values = Object.fromEntries([...new FormData(contactForm)].map(([name,value])=>[name,value.trim()]));
    if (!values.subject || (values.followUp && !values.nextAction)) {
     const field = contactForm.elements[values.subject?'nextAction':'subject'];
     field.setCustomValidity(values.subject?'Informe a próxima ação.':'Informe o assunto do contato.');
     field.reportValidity();
     return;
    }
    const member=staffDirectory.list().find(item=>item.active && item.id===values.staffId);
    if (!member) return notify('Selecione um integrante ativo da equipe.');
    saveContacts(items=>[...items,{...values,staffName:member.name,id:crypto.randomUUID?.() ?? String(Date.now())}],'Contato registrado.');
   });
   root.querySelectorAll('[data-follow-up]').forEach(button=>button.addEventListener('click',()=>{
    saveContacts(items=>items.map(contact=>contact.id===button.dataset.followUp ? {...contact,completed:true} : contact),'Retorno concluído.');
   }));
   if (focus && tab==='atendimento' && location.hash.endsWith('/contato')) { newContact.click(); return; }
   if (focus) {
    window.scrollTo(0,0);
    root.querySelector('h1').focus();
   }
  }

  function editor(student = {}) {
   const availableGuardians = guardians();
   const input = (name,label,type='text',attributes='') => `<label>${label}<input name="${name}" type="${type}" ${attributes}></label>`;
   const choice = (name,label,items) => `<label>${label}<select name="${name}"><option value="">Selecione</option>${items.map(item=>`<option>${item}</option>`).join('')}</select></label>`;
   const card = (index,fields) => {
    const [id,title,hint] = sections[index];
    return `<section id="student-${id}" class="student-card student-step" aria-labelledby="student-title-${id}"><div class="student-card-title"><h2 id="student-title-${id}" tabindex="-1">${title}</h2><p>${hint}</p></div><div class="student-fields">${fields}</div></section>`;
   };
   root.innerHTML = `<div class="students">
    <button class="student-back" id="student-back" type="button">${uiIcon('arrow-left')} Voltar para alunos</button>
    <div class="student-hero">
     <h1 class="page-title" tabindex="-1">${uiIcon(student.id ? 'users' : 'user-plus')}<span>${student.id ? 'Editar aluno' : 'Novo aluno'}</span></h1>
     <p>Campos com * são obrigatórios.</p>
    </div>
    <form id="student-form" novalidate>
    ${card(0,input('name','Nome completo *','text','required maxlength="150" autocomplete="name"')+
     input('preferredName','Nome de preferência','text','maxlength="100"')+
     `<div>${input('birth','Data de nascimento *','date',`required max="${today()}"`)}<output id="student-age" class="muted"></output></div>`+
     choice('status','Situação *',statuses))}
    ${card(1,input('phone','Celular do aluno','tel',telephone)+input('email','E-mail','email','autocomplete="email" maxlength="150"')+
     input('cep','CEP','text','inputmode="numeric" autocomplete="postal-code" maxlength="9"')+
     input('street','Rua ou avenida','text','autocomplete="address-line1"')+input('number','Número')+
     input('complement','Complemento','text','autocomplete="address-line2"')+input('district','Bairro')+
     input('city','Cidade','text','autocomplete="address-level2"')+choice('state','UF',states))}
    ${card(2,`<fieldset class="student-wide student-group"><legend>Responsável pelo aluno</legend>
     <p id="guardian-hint" class="muted">Para menores de 18 anos, informe nome, vínculo e telefone do responsável.</p>
     <div class="student-fields">
     <label class="student-wide">Responsável<select name="guardianMode">
      <option value="new">Cadastrar responsável</option>
      <option value="existing">Vincular responsável existente</option>
     </select></label>
     <div id="guardian-existing" class="student-wide student-fields" hidden>
      <label>Buscar responsável<input id="guardian-search" type="search" placeholder="Nome ou telefone"></label>
      <label>Responsável encontrado *<select name="guardianId"></select></label>
     </div>
     <div id="guardian-new" class="student-wide student-fields">
      ${input('guardianName','Nome do responsável')}${input('guardianPhone','Telefone do responsável','tel',telephone)}
     </div>
     ${choice('guardianRelation','Vínculo',['Mãe','Pai','Tutor(a)','Outro'])}</div></fieldset>
     <fieldset class="student-wide student-group"><legend>Contato de emergência</legend><div class="student-fields">
     ${input('emergencyName','Nome do contato')}${input('emergencyPhone','Telefone de emergência','tel',telephone)}</div></fieldset>`)}
    ${card(3,`<fieldset class="student-wide student-group"><legend>Modalidades de interesse</legend><div class="student-chips">
     ${styles.map(style=>`<label><input type="checkbox" name="interests" value="${style}"><span>${style}${uiIcon('check')}</span></label>`).join('')}</div></fieldset>`+
     choice('experience','Experiência',['Primeiro contato','Iniciante','Intermediário','Avançado'])+
     choice('discovery','Como conheceu o estúdio',['Instagram / TikTok','Indicação','Evento','Pesquisa na internet','Outro'])+
     input('goal','Objetivo principal','text','maxlength="150"')+input('availability','Disponibilidade','text','placeholder="Ex.: noites e sábados" maxlength="150"')+
     '<label class="student-wide">Observações<textarea name="notes" rows="3" maxlength="1000"></textarea></label>')}
    ${card(4, `<label>Consultor *<select name="consultantId" required><option value="">Selecione</option>
      ${!student.consultantId && student.consultant?`<option value="legacy" selected>${clean(student.consultant)} (cadastro anterior)</option>`:''}
      ${staffDirectory.options(staffDirectory.list(),student.consultantId)}</select></label>`+
     input('teacher','Professor','text','maxlength="150"')+input('referral','Indicação','text','maxlength="150"'))}
    <div class="student-actions">
     <button class="btn" id="cancel-student" type="button">Cancelar</button>
     ${student.id?'':'<button class="btn" type="submit" value="schedule">Salvar e agendar experimental</button>'}
     <button class="btn primary" type="submit">Salvar cadastro</button>
    </div>
    </form></div>`;
   const form = root.querySelector('form');
   const fields = form.elements;
   fields.status.required = true;
   fields.status.value = student.status || statuses[0];
   for (const control of form.querySelectorAll('[name]')) {
    if (control.type==='checkbox') control.checked = student.interests?.includes(control.value) || false;
    else if (student[control.name] !== undefined) control.value = student[control.name];
   }
   if (!student.consultantId && student.consultant) fields.consultantId.value='legacy';
   const guardianSearch = root.querySelector('#guardian-search');
   function showGuardians(selected = fields.guardianId.value) {
    const query = guardianSearch.value.trim();
    const matching = availableGuardians.filter(item=>item.id===selected ||
     normalize(item.name).includes(normalize(query)) ||
     (digits(query) && digits(item.phone).includes(digits(query))));
    fields.guardianId.replaceChildren(new Option(matching.length ? 'Selecione' : 'Nenhum responsável encontrado',''),
     ...matching.map(item=>new Option(`${item.name} · ${item.phone}`,item.id)));
    fields.guardianId.value = selected;
   }
   showGuardians(student.guardianId || '');
   fields.guardianMode.value = fields.guardianId.value ? 'existing' : 'new';
   function syncGuardian() {
    const years = fields.birth.value && fields.birth.validity.valid ? age(fields.birth.value) : null;
    root.querySelector('#student-age').textContent = years === null ? '' : `${years} ${years===1?'ano':'anos'}`;
    const required = years !== null && years < 18;
    const existing = fields.guardianMode.value === 'existing';
    root.querySelector('#guardian-existing').hidden = !existing;
    root.querySelector('#guardian-new').hidden = existing;
    fields.guardianId.disabled = !existing;
    fields.guardianId.required = existing;
    for (const name of ['guardianName','guardianPhone','guardianRelation']) {
     const relation = name==='guardianRelation';
     fields[name].disabled = existing && !relation;
     fields[name].required = relation ? required || existing : required && !existing;
     const label = fields[name].parentElement.firstChild;
     label.textContent = label.textContent.replace(/ \*$/,'')+(fields[name].required ? ' *' : '');
    }
   }
   fields.birth.addEventListener('input',syncGuardian);
   fields.guardianMode.addEventListener('change',syncGuardian);
   guardianSearch.addEventListener('input',()=>showGuardians());
   syncGuardian();
   form.addEventListener('input',()=>{
    for (const control of form.querySelectorAll('[name]')) control.setCustomValidity('');
   });
   form.addEventListener('submit',event=>{
    event.preventDefault();
    const invalidControl = [...form.querySelectorAll('input,select,textarea')].find(control=>!control.validity.valid);
    if (invalidControl) return invalidControl.reportValidity();
    const data = new FormData(form);
    const interests = data.getAll('interests');
    data.delete('interests');
    const values = Object.fromEntries(Array.from(data,([name,value])=>[name,value.trim()]));
    function invalid(name,message) {
     fields[name].setCustomValidity(message);
     fields[name].reportValidity();
    }
    if (!values.name) return invalid('name','Informe o nome do aluno.');
    const consultant=staffDirectory.list().find(member=>member.id===values.consultantId && (member.active || member.id===student.consultantId));
    if (consultant) values.consultant=consultant.name;
    else if (values.consultantId==='legacy' && student.consultant && !student.consultantId) {
     values.consultantId='';
     values.consultant=student.consultant;
    } else return invalid('consultantId','Selecione um integrante ativo da equipe.');
    if (fields.guardianName.required && !values.guardianName) return invalid('guardianName','Informe o nome do responsável.');
    const all = stored();
    const current = all.find(item=>item.id===student.id);
    if (values.guardianMode==='existing') {
     const guardian = guardians(all).find(item=>item.id===values.guardianId);
     if (!guardian) return invalid('guardianId','Selecione um responsável cadastrado.');
     values.guardianName = guardian.name;
     values.guardianPhone = guardian.phone;
    } else if (values.guardianName || values.guardianPhone || values.guardianRelation) {
     if (!values.guardianName) return invalid('guardianName','Informe o nome do responsável.');
     if (!values.guardianPhone) return invalid('guardianPhone','Informe o telefone do responsável.');
     if (!values.guardianRelation) return invalid('guardianRelation','Informe o vínculo com o aluno.');
     values.guardianId = crypto.randomUUID?.() ?? String(Date.now());
    } else {
     values.guardianId = '';
    }
    delete values.guardianMode;
    for (const name of ['phone','guardianPhone','emergencyPhone']) {
     if (values[name] && !/^\d{10,11}$/.test(digits(values[name]))) return invalid(name,'Informe o telefone com DDD.');
    }
    if (!values.phone && !values.guardianPhone) return invalid('phone','Informe o celular do aluno ou o telefone do responsável.');
    if (values.cep && digits(values.cep).length!==8) return invalid('cep','Informe um CEP com oito dígitos.');
    if (Boolean(values.emergencyName)!==Boolean(values.emergencyPhone)) {
     return invalid(values.emergencyName?'emergencyPhone':'emergencyName','Informe o nome e o telefone do contato de emergência.');
    }
    const record = {...current,...values,interests,id:student.id || (crypto.randomUUID?.() ?? String(Date.now()))};
    const updated = student.id ? all.map(item=>item.id===record.id?record:item) : [...all,record];
    try { localStorage.setItem(key,JSON.stringify(updated)); }
    catch { notify('Não foi possível salvar neste navegador.'); return; }
    const scheduleAfterSave=event.submitter?.value==='schedule';
    history.replaceState(null,'','#alunos/'+encodeURIComponent(record.id)+(scheduleAfterSave?'/aulas':'/resumo'));
    profile(record.id);
    notify(student.id ? 'Cadastro atualizado.' : 'Aluno cadastrado.');
    if (scheduleAfterSave) root.querySelector('#schedule-trial').click();
   });
   function cancel() {
    if (student.id) return profile(student.id);
    listing(true);
    window.scrollTo(0,0);
   }
   root.querySelector('#student-back').addEventListener('click',cancel);
   root.querySelector('#cancel-student').addEventListener('click',cancel);
   window.scrollTo(0,0);
   root.querySelector('h1').focus();
  }

  const id=location.hash.split('/')[1];
  if (id==='novo') { history.replaceState(null,'','#alunos'); editor(); }
  else if (id) profile(id);
  else listing();
 }
 function attendance(root,notify) {
  const team=staffDirectory.list();
  const trialsView=location.hash.split('/')[1]==='experimentais';
  const students=stored();
  const units=studioDirectory.units();
  const rooms=studioDirectory.rooms();
  const classes=studioDirectory.classes();
  const options=items=>items.map(item=>`<option value="${clean(item.id)}">${clean(item.name)}</option>`).join('');
  const title=trialsView?'Experimentais':'Retornos';
  const contacts=students.flatMap(student=>(student.contacts || []).filter(c=>c.nextAction && !c.completed).map(contact=>({student,contact})))
   .sort((a,b)=>(a.contact.followUp || '9999').localeCompare(b.contact.followUp || '9999'));
  function owner(student,contact) {
   const id=contact.staffId || student.consultantId;
   const name=team.find(member=>member.id===id)?.name || contact.staffName || student.consultant || 'Sem responsável';
   return {id:id || 'anterior:'+name,name};
  }
  const owners=[...new Map(contacts.map(({student,contact})=>{
   const member=owner(student,contact);
   return [member.id,member];
  })).values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
  const trials=classes.flatMap(item=>item.trials.map(trial=>({item,trial})))
   .sort((a,b)=>(a.trial.date+a.trial.start).localeCompare(b.trial.date+b.trial.start));
  const trialStatuses=['Agendada','Compareceu','Faltou','Cancelada'];
  root.innerHTML=`<div class="students"><h1 class="page-title">${uiIcon('contact-round')}Atendimento</h1>
   ${sectionLinks([['#atendimento','Retornos'],['#atendimento/experimentais','Experimentais']],trialsView?1:0)}
   <section class="student-card"><h2>${title}</h2>
   ${trialsView?`<div class="section-tools"><label>Unidade <select name="unit"><option value="">Todas</option>${options(units)}</select></label>
    <label>Data <input type="date" name="date"></label><label>Situação <select name="status"><option value="">Todas</option>${trialStatuses.map(x=>`<option>${x}</option>`).join('')}</select></label></div>
    <form class="section-tools" id="trial-book"><label>Aluno <select required name="student"><option value="">Selecione</option>${options(students)}</select></label><button class="btn primary">Agendar experimental</button></form>`:
    `<div class="section-tools"><label>Responsável pelo retorno <select name="consultant"><option value="">Todos</option>${options(owners)}</select></label></div>`}
   <ul class="student-history" data-results></ul></section></div>`;
  const results=root.querySelector('[data-results]');
  function list() {
   const value=name=>root.querySelector('[name="'+name+'"]').value;
   const row=(student,detail,actions)=>`<li><div><strong>${clean(student?.name || 'Aluno')}</strong><p>${clean(detail)}</p></div><div class="section-tools">${actions}</div></li>`;
   const link=(id,tab,label)=>`<a class="btn" href="#alunos/${encodeURIComponent(id)}/${tab}">${label}</a>`;
   const entries=trialsView?trials.map(({item,trial},i)=>{
    const unit=rooms.find(r=>r.id===item.room)?.unit;
    const status=trial.status || 'Agendada';
    if ((value('unit') && value('unit')!==unit) || (value('date') && value('date')!==trial.date) || (value('status') && value('status')!==status)) return '';
    const detail=[displayDate(trial.date),trial.start,item.name,units.find(u=>u.id===unit)?.name,status].filter(Boolean).join(' · ');
    return row(students.find(s=>s.id===trial.student),detail,link(trial.student,'aulas','Abrir ficha')+
     (status==='Agendada'?`<button class="btn" data-result="${i}">Registrar resultado</button>`:''));
   }):contacts.map(({student,contact},i)=>{
    const assigned=owner(student,contact);
    if (value('consultant') && assigned.id!==value('consultant')) return '';
    const due=contact.followUp;
    const when=!due?'Sem data':(due<today()?'Atrasado':due===today()?'Hoje':'Próximo')+' · '+displayDate(due);
    return row(student,[when,assigned.name,contact.nextAction].filter(Boolean).join(' · '),
     link(student.id,'atendimento/contato','Registrar contato')+`<button class="btn" data-done="${i}">Concluir retorno</button>`);
   });
   results.innerHTML=entries.join('') || '<li>Nenhum registro para esta seleção.</li>';
  }
  function refresh() {
   const filters=[...root.querySelectorAll('.section-tools:not(form) [name]')].map(field=>[field.name,field.value]);
   attendance(root,notify);
   for (const [name,value] of filters) root.querySelector('[name="'+name+'"]').value=value;
   root.querySelector('.section-tools [name]')?.dispatchEvent(new Event('change',{bubbles:true}));
  }
  root.querySelectorAll('.section-tools:not(form) [name]').forEach(field=>field.onchange=list);
  const book=root.querySelector('#trial-book');
  if (book) book.onsubmit=event=>{
   event.preventDefault();
   studioDirectory.studentAction(notify,{kind:'schedule',student:book.elements.student.value,refresh});
  };
  results.onclick=event=>{
   const target=event.target.closest('button');
   if (!target) return;
   if (target.dataset.result!==undefined) {
    const {item,trial}=trials[Number(target.dataset.result)];
    studioDirectory.studentAction(notify,{kind:'result',classId:item.id,trialId:trial.id,refresh});
   } else if (target.dataset.done!==undefined) {
    const {student,contact}=contacts[Number(target.dataset.done)];
    const records=stored();
    const current=records.find(s=>s.id===student.id)?.contacts?.find(c=>c.id===contact.id);
    if (current) {
     current.completed=true;
     try { localStorage.setItem(key,JSON.stringify(records)); }
     catch { return notify('Não foi possível salvar o retorno.'); }
    }
    refresh();
    notify('Retorno concluído.');
   }
  };
  list();
 }
 return {render,attendance,list:stored,guardians};
})();
