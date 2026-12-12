'use strict';

const studentPortal = (() => {
 const storageKey = demoData.key('kpopk-portal-payments-v1');
 const discountKey = demoData.key('kpopk-portal-discounts-v1');
 const demoAdminPassword = 'KpopK-Demo';
 const examples = {
  clara: {className:'K-pop Fundamentos',amount:180},
  pedro: {className:'Hip-hop Iniciante',amount:160},
  'demo-lia': {className:'K-pop Fundamentos',amount:180}
 };
 const portalStudent = student => ({
  id:student.id==='demo-lia' ? 'lia' : student.id,
  recordId:student.id,
  name:student.name,
  ...examples[student.id]
 });
 function getProfiles() {
  const students = studentDirectory.list();
  const profiles = studentDirectory.guardians(students).map(guardian=>({
   id:guardian.id,name:guardian.name,role:'Responsável',
   students:students.filter(student=>student.guardianId===guardian.id).map(portalStudent)
  }));
  for (const student of students.filter(s=>s.status==='Matriculado').sort((a,b)=>Number(b.id==='demo-lia')-Number(a.id==='demo-lia'))) {
   profiles.push({id:student.id,name:student.name,role:'Aluno(a)',students:[portalStudent(student)]});
  }
  return profiles;
 }
 const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
 const month = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
 const date = new Intl.DateTimeFormat('pt-BR');
 const methods = ['Pix', 'Cartão', 'Boleto', 'Isenção'];
 let profileId = 'demo-marina-duarte';
 let studentIndex = 0;

 function readRecord(key) {
  try {
   const record = JSON.parse(localStorage.getItem(key));
   return record && typeof record === 'object' && !Array.isArray(record) ? record : {};
  } catch {
   return {};
  }
 }
 const readPayments = () => readRecord(storageKey);
 const readDiscounts = () => ({limit:10,siblingRate:5,monthly:{},recurring:{},...readRecord(discountKey)});
 const periodKey = due => due.getFullYear() * 12 + due.getMonth();
 const discountValue = (amount, type, value) =>
  Math.round((type==='percent' ? amount * value / 100 : value) * 100) / 100;

 function chargesFor(student, payments, discounts) {
  if (!student.amount) return [];
  const now = new Date();
  return [0, -1].map(offset => {
   const due = new Date(now.getFullYear(), now.getMonth() + offset, 10);
   const id = [student.id, due.getFullYear(), due.getMonth() + 1].join('-');
   const payment = payments[id];
   const method = typeof payment==='string' ? payment : payment?.method;
   const recurring = discounts.recurring[student.id];
   const rule = discounts.monthly[id] ?? (recurring?.from <= periodKey(due) ? recurring : undefined);
   const discount = payment?.discount ?? (method ? 0 : rule?.amount ?? 0);
   const amount = payment?.amount ?? Math.round((student.amount - discount) * 100) / 100;
   const paid = offset === -1 || methods.includes(method);
   return {id,due,amount,original:student.amount,discount,paid,method,rule};
  });
 }

 function downloadNote(profile, student, charge) {
  const content = [
   'KpopK — Demonstração de nota fiscal',
   'Documento simulado, sem validade fiscal.',
   '',
   'Aluno: ' + student.name,
   'Pagador no exemplo: ' + profile.name,
   'Serviço: aulas de dança',
   'Competência: ' + month.format(charge.due),
   'Valor: ' + currency.format(charge.amount)
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'nota-demonstracao-' + charge.id + '.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
 }

 function render(root, notify, focusSelector) {
  const personal=['student','guardian'].includes(demoAccess.user?.role);
  const profiles = getProfiles().filter(p=>!personal || p.id===demoAccess.user.id);
  const profile = profiles.find(item=>item.id===profileId) || profiles[0];
  if (!profile) {
   root.innerHTML = '<h1>Área do aluno</h1><p>Nenhuma conta de demonstração disponível.</p>';
   return;
  }
  profileId = profile.id;
  if (!profile.students[studentIndex]) studentIndex = 0;
  const student = profile.students[studentIndex];
  const payments = readPayments();
  const discounts = readDiscounts();
  const financial = profile.role!=='Aluno(a)' || !studentDirectory.list().find(s=>s.id===student.recordId)?.guardianId;
  const agenda=studioDirectory.studentAgenda(student.recordId);
  const charges = financial?chargesFor(student, payments, discounts):[];
  const total = profile.students.flatMap(item => chargesFor(item, payments, discounts))
   .filter(charge => !charge.paid).reduce((sum, charge) => sum + charge.amount, 0);

  root.innerHTML = `
   <div class="student-portal">
    <div class="title portal-heading">
     <div><h1 class="page-title">${uiIcon('users')}<span>Área do aluno</span></h1>
      <p>${clean(profile.name)} · ${profile.role}</p></div>
     <label class="portal-field" ${personal?'hidden':''}>Conta de demonstração
      <select id="portal-profile">${profiles.map((item, index) =>
       `<option value="${index}"${item.id === profileId ? ' selected' : ''}>${item.role} — ${clean(item.name)}</option>`
      ).join('')}</select>
     </label>
    </div>
    <p class="portal-demo">Demonstração · pagamentos e notas simulados</p>
    <section class="portal-summary" aria-label="Aluno selecionado">
     ${profile.students.length > 1 ? `<label class="portal-field">Aluno
      <select id="portal-student">${profile.students.map((item, index) =>
       `<option value="${index}"${index === studentIndex ? ' selected' : ''}>${clean(item.name)}</option>`
      ).join('')}</select></label>` : `<strong>${clean(student.name)}</strong>`}
     ${financial?`<div><span>${profile.students.length > 1 ? 'Em aberto de todos os filhos' : 'Em aberto'}</span>
      <strong>${currency.format(total)}</strong></div>`:''}
    </section>
    <section class="panel"><h2>Minha agenda · próximos 7 dias</h2>
    ${agenda.length?`<ul class="student-history">${agenda.map((row,i)=>`<li><div><strong>${clean(row.name)}</strong>
    <small>${row.today?'Hoje':row.date.split('-').reverse().join('/')} · ${row.start}–${row.end} · ${clean(row.venue)}</small></div>
    ${row.checked?'Check-in confirmado':row.today?`<button class="btn primary" data-arrival="${i}">Check-in na escola</button>`:''}</li>`).join('')}</ul>`:'<p>Nenhuma aula prevista nesta semana.</p>'}</section>
    <section class="panel" data-portal-card></section>
    ${financial?`
    <section class="portal-finance" aria-labelledby="portal-finance-title">
     <h2 id="portal-finance-title">Financeiro de ${clean(student.name)}</h2>
     ${student.className ? `<p class="portal-class">${student.className}</p>` : ''}
     ${charges.length ? `<ul class="portal-charges">${charges.map(charge => `
      <li class="portal-charge">
       <div><strong>Mensalidade · ${month.format(charge.due)}</strong>
        <span>Vencimento em ${date.format(charge.due)}${charge.method ? ' · ' + charge.method : ''}</span>
        ${charge.discount ? `<span>${currency.format(charge.original)} − ${currency.format(charge.discount)} de desconto</span>` : ''}</div>
       <div class="portal-amount"><strong>${currency.format(charge.amount)}</strong>
        <span class="portal-status ${charge.paid ? 'portal-paid' : ''}">${charge.paid ? 'Paga' : 'Em aberto'}</span></div>
       ${charge.paid
        ? `<button type="button" class="btn" data-portal-note="${charge.id}">Baixar nota de exemplo</button>`
        : `<button type="button" class="btn primary" data-portal-pay="${charge.id}">${charge.amount ? 'Simular pagamento' : 'Confirmar isenção'}</button>`}
      </li>`).join('')}</ul>` : '<p>Nenhuma cobrança disponível.</p>'}
    </section>
    <section class="panel" data-portal-contracts></section>
    <dialog class="portal-dialog" aria-labelledby="portal-payment-title">
     <form method="dialog">
      <h2 id="portal-payment-title">Simular pagamento</h2>
      <p class="portal-payment-details"></p>
      <label class="portal-field">Unidade
       <select name="unit" required>${studioDirectory.units().map(u=>`<option value="${clean(u.id)}">${clean(u.name)}</option>`).join('')}</select>
      </label>
      <label class="portal-field">Forma de pagamento
       <select name="method">${methods.slice(0,3).map(method => `<option>${method}</option>`).join('')}</select>
      </label>
      <div class="portal-dialog-actions">
       <button type="submit" class="btn" value="cancel">Voltar</button>
       <button type="submit" class="btn primary" value="confirm">Confirmar simulação</button>
      </div>
     </form>
    </dialog>`:''}
   </div>`;

  const refresh = ()=>render(root,notify);
  for (const button of root.querySelectorAll('[data-arrival]')) button.onclick=()=>{
   try {
    const ok=studioDirectory.arrive(student.recordId,agenda[Number(button.dataset.arrival)].key);
    refresh();
    notify(ok?'Check-in na escola confirmado.':'A aula mudou. Confira sua agenda.');
   } catch { notify('Não foi possível salvar o check-in.'); }
  };
  if (financial) commerce.renderPortal(root.querySelector('[data-portal-contracts]'),student.recordId,notify,refresh);
  planDirectory.renderStudent(root.querySelector('[data-portal-card]'),{id:student.recordId},notify,refresh,true);
  root.querySelector('#portal-profile').addEventListener('change', event => {
   profileId = profiles[Number(event.target.value)].id;
   studentIndex = 0;
   render(root, notify, '#portal-profile');
  });
  root.querySelector('#portal-student')?.addEventListener('change', event => {
   studentIndex = Number(event.target.value);
   render(root, notify, '#portal-student');
  });

  if (!financial) return;
  const dialog = root.querySelector('.portal-dialog');
  let selectedCharge;
  for (const button of root.querySelectorAll('[data-portal-pay]')) {
   button.addEventListener('click', () => {
    selectedCharge = charges.find(charge => charge.id === button.dataset.portalPay);
    dialog.returnValue = '';
    dialog.querySelector('form').reset();
    dialog.querySelector('[name="method"]').closest('label').hidden = !selectedCharge.amount;
    dialog.querySelector('.portal-payment-details').textContent =
     student.name + ' · ' + currency.format(selectedCharge.amount);
    dialog.showModal();
   });
  }
  dialog.addEventListener('close', () => {
   if (dialog.returnValue !== 'confirm') return;
   const method = selectedCharge.amount ? dialog.querySelector('[name="method"]').value : 'Isenção';
   try {
    const latestPayments = readPayments();
    const latest = chargesFor(student,latestPayments,readDiscounts()).find(charge=>charge.id===selectedCharge.id);
    if (!latest || latest.paid || latest.amount!==selectedCharge.amount || latest.discount!==selectedCharge.discount) {
     render(root,notify);
     notify('A cobrança mudou. Confira o valor atualizado.');
     return;
    }
    localStorage.setItem(storageKey,JSON.stringify({...latestPayments,
     [latest.id]:{method,paidAt:new Date().toLocaleDateString('sv-SE'),unit:dialog.querySelector('[name="unit"]').value,student:student.name,amount:latest.amount,discount:latest.discount}}));
   } catch {
    notify('O navegador não conseguiu salvar o pagamento simulado.');
    return;
   }
   render(root, notify, `[data-portal-note="${selectedCharge.id}"]`);
   notify('Pagamento simulado. A nota de exemplo está disponível.');
  });
  for (const button of root.querySelectorAll('[data-portal-note]')) {
   button.addEventListener('click', () => {
    downloadNote(profile, student, charges.find(charge => charge.id === button.dataset.portalNote));
   });
  }
  if (focusSelector) root.querySelector(focusSelector)?.focus();
 }

 function renderDiscounts(root, notify, selectedId) {
  const students = studentDirectory.list();
  const eligible = students.filter(student=>examples[student.id]?.amount);
  const selected = eligible.find(student=>student.id===selectedId);
  const settings = readDiscounts();
  const charge = selected && chargesFor(portalStudent(selected),readPayments(),settings)[0];
  const siblings = selected?.guardianId && selected.status==='Matriculado' && students.some(student=>
   student.id!==selected.id && student.guardianId===selected.guardianId && student.status==='Matriculado');
  root.innerHTML = `<div class="student-portal">
   ${selectedId ? '' : `<div class="title"><h1 class="page-title">${uiIcon('wallet')}Política de descontos</h1></div>
   <p class="portal-demo">Demonstração · Senha de superadmin: <code>${demoAdminPassword}</code></p>
   <section class="portal-finance">
    <form id="discount-settings" class="portal-discount-form">
     <label class="portal-field">Limite sem aprovação (%)<input name="limit" type="number" min="0" max="100" step="0.01" required value="${settings.limit}"></label>
     <label class="portal-field">Desconto sugerido para irmãos (%)<input name="siblingRate" type="number" min="0" max="100" step="0.01" required value="${settings.siblingRate}"></label>
     <label class="portal-field">Senha de superadmin<input name="password" type="password" autocomplete="off" required></label>
     <button class="btn primary" type="submit">Salvar configuração</button>
    </form>
   </section>`}
   ${selectedId ? `<section class="portal-finance">
    <h2>Desconto na mensalidade</h2>
    <p>Até ${settings.limit.toLocaleString('pt-BR')}% sem aprovação. Um desconto por mensalidade.</p>
    ${selected ? `
    <p>${month.format(charge.due)} · Mensalidade de ${currency.format(charge.original)}
     ${charge.discount ? ` · Desconto aplicado de ${currency.format(charge.discount)}` : ''}</p>
    ${charge.paid ? '<p>Mensalidade paga. O valor está fechado.</p>' : `
     <form id="discount-rule" class="portal-discount-form">
      <label class="portal-field">Tipo<select name="kind"><option value="manual">Manual</option>
       ${siblings ? '<option value="siblings">Irmãos</option>' : ''}</select></label>
      <label class="portal-field">Formato<select name="format"><option value="percent">Porcentagem (%)</option><option value="fixed">Valor em reais (R$)</option></select></label>
      <label class="portal-field">Desconto<input name="value" type="number" min="0" step="0.01" required></label>
      <label class="portal-field">Validade<select name="scope"><option value="monthly">Só neste mês</option><option value="recurring">Todo mês</option></select></label>
      <label class="portal-field">Motivo<input name="reason" maxlength="150" required></label>
      <label class="portal-field" hidden>Senha de superadmin<input name="password" type="password" autocomplete="off"></label>
      <p class="portal-discount-total" role="status"></p>
      <button class="btn primary" type="submit">Aplicar desconto</button>
     </form>`}` : '<p>Nenhuma mensalidade de demonstração disponível.</p>'}
   </section>` : ''}
  </div>`;
  function save(next,message) {
   try { localStorage.setItem(discountKey,JSON.stringify(next)); }
   catch { notify('O navegador não conseguiu salvar a alteração.'); return; }
   renderDiscounts(root,notify,selectedId);
   notify(message);
  }
  root.querySelector('#discount-settings')?.addEventListener('submit',event=>{
   event.preventDefault();
   const fields = event.currentTarget.elements;
   if (fields.password.value!==demoAdminPassword) return notify('Senha de superadmin incorreta.');
   save({...readDiscounts(),limit:fields.limit.valueAsNumber,siblingRate:fields.siblingRate.valueAsNumber},
    'Configuração de descontos salva.');
  });
  const form = root.querySelector('#discount-rule');
  if (!form) return;
  const fields = form.elements;
  function updatePreview() {
   const amount = discountValue(charge.original,fields.format.value,fields.value.valueAsNumber || 0);
   const approval = amount * 100 > charge.original * settings.limit + 1e-8;
   fields.password.closest('label').hidden = !approval;
   fields.password.required = approval;
   fields.value.max = fields.format.value==='percent' ? 100 : charge.original;
   form.querySelector('.portal-discount-total').textContent = amount > charge.original
    ? 'O desconto deve ser menor ou igual ao valor da mensalidade.'
    : 'Total a pagar: ' + currency.format(charge.original - amount) +
     (approval ? ' · Requer aprovação de superadmin' : '');
  }
  fields.kind.addEventListener('change',()=>{
   if (fields.kind.value==='siblings') {
    fields.format.value = 'percent';
    fields.value.value = settings.siblingRate;
    fields.reason.value = 'Desconto para irmãos';
   }
   updatePreview();
  });
  form.addEventListener('input',updatePreview);
  updatePreview();
  form.addEventListener('submit',event=>{
   event.preventDefault();
   const latestSettings = readDiscounts();
   const latest = chargesFor(portalStudent(selected),readPayments(),latestSettings)[0];
   if (latest.id!==charge.id || latest.paid || latestSettings.limit!==settings.limit) {
    renderDiscounts(root,notify,selected.id);
    return notify('A mensalidade ou o limite mudou. Confira os dados atualizados.');
   }
   const amount = discountValue(charge.original,fields.format.value,fields.value.valueAsNumber);
   if (!Number.isFinite(amount) || amount < 0 || amount > charge.original) return notify('Informe um desconto válido.');
   const reason = fields.reason.value.trim();
   if (!reason) return notify('Informe o motivo do desconto.');
   const approved = amount * 100 > charge.original * settings.limit + 1e-8;
   if (approved && fields.password.value!==demoAdminPassword) return notify('Senha de superadmin incorreta.');
   const rule = {amount,reason,kind:fields.kind.value,approved,from:periodKey(charge.due)};
   if (fields.scope.value==='recurring') {
    latestSettings.recurring[portalStudent(selected).id] = rule;
    delete latestSettings.monthly[charge.id];
   } else {
    latestSettings.monthly[charge.id] = rule;
   }
   save(latestSettings,approved ? 'Desconto aprovado e aplicado.' : 'Desconto aplicado.');
  });
 }

 return { readPayments,profiles:getProfiles,render,renderDiscounts,discountLimit:()=>readDiscounts().limit,approveDiscount:password=>password===demoAdminPassword };
})();
