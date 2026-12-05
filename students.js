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
  try {
   const items = JSON.parse(localStorage.getItem(key));
   return Array.isArray(items) ? items : structuredClone(demoData.students || []);
  } catch { return structuredClone(demoData.students || []); }
 };
 const digits = value => value.replace(/\D/g,'');
 const telephone = 'inputmode="tel" autocomplete="off"';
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
     button.addEventListener('click',()=>editor(student));
     results.append(button);
    }
   }
   root.querySelector('#new-student').addEventListener('click',()=>editor());
   query.addEventListener('input',refresh);
   filter.addEventListener('change',refresh);
   refresh();
   if (moveFocus) root.querySelector('h1').focus();
  }

  function editor(student = {}) {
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
     <div class="student-fields">${input('guardianName','Nome do responsável')}${input('guardianPhone','Telefone do responsável','tel',telephone)}
     ${choice('guardianRelation','Vínculo',['Mãe','Pai','Tutor(a)','Outro'])}</div></fieldset>
     <fieldset class="student-wide student-group"><legend>Contato de emergência</legend><div class="student-fields">
     ${input('emergencyName','Nome do contato')}${input('emergencyPhone','Telefone de emergência','tel',telephone)}</div></fieldset>`)}
    ${card(3,`<fieldset class="student-wide student-group"><legend>Modalidades de interesse</legend><div class="student-chips">
     ${styles.map(style=>`<label><input type="checkbox" name="interests" value="${style}"><span>${style}${uiIcon('check')}</span></label>`).join('')}</div></fieldset>`+
     choice('experience','Experiência',['Primeiro contato','Iniciante','Intermediário','Avançado'])+
     choice('discovery','Como conheceu o estúdio',['Instagram / TikTok','Indicação','Evento','Pesquisa na internet','Outro'])+
     input('goal','Objetivo principal','text','maxlength="150"')+input('availability','Disponibilidade','text','placeholder="Ex.: noites e sábados" maxlength="150"')+
     '<label class="student-wide">Observações<textarea name="notes" rows="3" maxlength="1000"></textarea></label>')}
    ${card(4,input('consultant','Consultor *','text','required maxlength="150"')+
     input('teacher','Professor','text','maxlength="150"')+input('referral','Indicação','text','maxlength="150"'))}
    <div class="student-actions">
     <button class="btn" id="cancel-student" type="button">Cancelar</button>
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
   function syncGuardian() {
    const years = fields.birth.value && fields.birth.validity.valid ? age(fields.birth.value) : null;
    root.querySelector('#student-age').textContent = years === null ? '' : `${years} ${years===1?'ano':'anos'}`;
    const required = years !== null && years < 18;
    for (const name of ['guardianName','guardianPhone','guardianRelation']) {
     fields[name].required = required;
     const label = fields[name].parentElement.firstChild;
     label.textContent = label.textContent.replace(/ \*$/,'')+(required ? ' *' : '');
    }
   }
   fields.birth.addEventListener('input',syncGuardian);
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
    if (!values.consultant) return invalid('consultant','Informe o consultor.');
    if (fields.guardianName.required && !values.guardianName) return invalid('guardianName','Informe o nome do responsável.');
    for (const name of ['phone','guardianPhone','emergencyPhone']) {
     if (values[name] && !/^\d{10,11}$/.test(digits(values[name]))) return invalid(name,'Informe o telefone com DDD.');
    }
    if (!values.phone && !values.guardianPhone) return invalid('phone','Informe o celular do aluno ou o telefone do responsável.');
    if (values.cep && digits(values.cep).length!==8) return invalid('cep','Informe um CEP com oito dígitos.');
    if (Boolean(values.emergencyName)!==Boolean(values.emergencyPhone)) {
     return invalid(values.emergencyName?'emergencyPhone':'emergencyName','Informe o nome e o telefone do contato de emergência.');
    }
    const all = stored();
    const record = {...values,interests,id:student.id || (crypto.randomUUID?.() ?? String(Date.now()))};
    const updated = student.id ? all.map(item=>item.id===record.id?record:item) : [...all,record];
    try { localStorage.setItem(key,JSON.stringify(updated)); }
    catch { notify('Não foi possível salvar neste navegador.'); return; }
    listing(true);
    window.scrollTo(0,0);
    notify(student.id ? 'Cadastro atualizado.' : 'Aluno cadastrado.');
   });
   function cancel() {
    listing(true);
    window.scrollTo(0,0);
   }
   root.querySelector('#student-back').addEventListener('click',cancel);
   root.querySelector('#cancel-student').addEventListener('click',cancel);
   window.scrollTo(0,0);
   root.querySelector('h1').focus();
  }

  listing();
 }
 return {render,list:stored};
})();
