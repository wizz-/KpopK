'use strict';

const planDirectory = (() => {
 const key = demoData.key('kpopk-plans-v1');
 const types = {monthly:'Mensal',annual:'Anual',card:'Card'};
 const currency = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
 const money = cents => currency.format(cents/100);
 const monthLabel = month => month.slice(5)+'/'+month.slice(0,4);
 const dateLabel = date => date.split('-').reverse().join('/');
 const today = () => {
  const now = new Date();
  return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 };
 const uid = () => crypto.randomUUID?.() ?? Math.random().toString(36).slice(2);
 const monthIndex = value => Number(value.slice(0,4))*12+Number(value.slice(5,7))-1;
 const validMonth = value => /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value);
 const includesMonth = (sale,month) => validMonth(month) && month>=sale.month &&
  monthIndex(month)<monthIndex(sale.month)+(sale.type==='annual'?12:1);
 const lastMonth = sale => {
  const index = monthIndex(sale.month)+(sale.type==='annual'?11:0);
  return Math.floor(index/12)+'-'+String(index%12+1).padStart(2,'0');
 };
 const examples = [
  {id:'demo-monthly',name:'Mensal regular',type:'monthly',price:18000},
  {id:'demo-annual',name:'Anual regular',type:'annual',price:180000},
  {id:'demo-card',name:'Card Flex',type:'card',price:15000,credits:4}
 ];

 function load() {
  let saved;
  try {
   saved = JSON.parse(localStorage.getItem(key));
  } catch { /* Use the sample catalog. */ }
  const month = today().slice(0,7);
  const sales = ['demo-lia','demo-caio','demo-noah'].map((student,index)=>({
   ...examples[index],id:`demo-sale-${student}`,plan:examples[index].id,student,month
  }));
  const state = saved || {plans:examples,sales,bookings:[]};
  for (const student of ['clara','pedro','demo-lia']) {
   const id='demo-flex-'+student+'-'+month;
   if (!state.sales.some(sale=>sale.id===id)) state.sales.push({...examples[2],id,plan:examples[2].id,student,month});
  }
  const date = demoData.agendaExampleDate;
  if (date && !state.bookings.some(booking=>booking.id==='demo-agenda-card')) {
   const card = { ...examples[2],id:'demo-agenda-sale',plan:examples[2].id,student:'demo-yuna',month:date.slice(0,7) };
   state.sales.push(card);
   state.bookings.push({id:'demo-agenda-card',sale:card.id,student:card.student,classId:'demo-agenda-kpop',
    className:'K-pop Fundamentos',date,start:'10:00'});
  }
  return state;
 }

 function save(state,notify,update,message) {
  try { localStorage.setItem(key,JSON.stringify(state)); }
  catch { notify('Não foi possível salvar neste navegador.'); return false; }
  update();
  notify(message);
  return true;
 }

 function modal(title,body,label,handler) {
  const dialog = document.createElement('dialog');
  dialog.className = 'studio-dialog';
  dialog.setAttribute('aria-label',title);
  dialog.innerHTML = `<div class="studio-dialog-title"><h2>${title}</h2></div>
   <form>${body}<p class="studio-error" role="alert" hidden></p><div class="dialog-actions">
   <button class="btn" type="button">Cancelar</button><button class="btn primary" type="submit">${label}</button></div></form>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form');
  const error = dialog.querySelector('.studio-error');
  dialog.querySelector('button[type=button]').onclick = ()=>dialog.close();
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  form.addEventListener('submit',event=>{
   event.preventDefault();
   const values = Object.fromEntries([...new FormData(form)].map(([name,value])=>[name,value.trim()]));
   const message = handler(values,()=>dialog.close());
   if (message) { error.textContent=message; error.hidden=false; }
  });
  dialog.showModal();
  return form;
 }

 const summary = plan => `${types[plan.type]} · ${money(plan.price)}${plan.type==='card'?` · ${plan.credits} aulas`:''}`;

 function render(root,notify) {
  const {plans} = load();
  root.innerHTML = `<div class="studio-page"><div class="studio-heading"><div>
    <h1 class="page-title">${uiIcon('wallet')}<span>Planos</span></h1>
    <p>Cadastre os planos disponíveis para os alunos.</p></div>
    <button class="btn primary" type="button" id="new-plan">Novo plano</button></div>
    <section class="studio-card"><h2>Catálogo</h2><ul class="studio-list">${plans.map(plan=>`<li>
     <span><strong>${clean(plan.name)}</strong><small>${summary(plan)}</small></span>
     <button class="btn" type="button" data-plan="${clean(plan.id)}">Editar</button>
    </li>`).join('')}</ul></section><p class="demo">Protótipo · Planos e valores de exemplo.</p></div>`;
  function edit(plan) {
   const form = modal(plan?'Editar plano':'Novo plano',`<div class="studio-fields">
    <label>Nome *<input name="name" required maxlength="100" value="${clean(plan?.name || '')}"></label>
    <label>Tipo *<select name="type">${Object.entries(types).map(([id,label])=>
     `<option value="${id}"${plan?.type===id?' selected':''}>${label}</option>`).join('')}</select></label>
    <label>Valor do plano (R$) *<input name="price" type="number" min="0.01" max="999999.99" step="0.01" required value="${plan?plan.price/100:''}"></label>
    <label>Aulas por card *<input name="credits" type="number" min="1" step="1" value="${plan?.credits || ''}"></label>
    </div>`,'Salvar plano',(values,close)=>{
    const state = load();
    if (!values.name) return 'Informe o nome do plano.';
    if (state.plans.some(item=>item.id!==plan?.id && normalize(item.name)===normalize(values.name))) return 'Já existe um plano com esse nome.';
    const record = {id:plan?.id || uid(),name:values.name,type:values.type,price:Math.round(Number(values.price)*100)};
    if (record.type==='card') record.credits = Number(values.credits);
    state.plans = plan ? state.plans.map(item=>item.id===plan.id?record:item) : [...state.plans,record];
    save(state,notify,()=>{close();render(root,notify);},'Plano salvo.');
   });
   function syncCredits() {
    const credits = form.elements.credits;
    credits.required = form.elements.type.value==='card';
    credits.disabled = !credits.required;
    credits.closest('label').hidden = credits.disabled;
   }
   form.elements.type.addEventListener('change',syncCredits);
   syncCredits();
  }
  root.querySelector('#new-plan').onclick = ()=>edit();
  root.querySelectorAll('[data-plan]').forEach(button=>button.onclick = ()=>edit(plans.find(plan=>plan.id===button.dataset.plan)));
 }

 const bookings = () => load().bookings.filter(booking=>!booking.cancelled);
 const balance = (sale,state) => sale.credits-state.bookings.filter(booking=>booking.sale===sale.id && !booking.cancelled).length;

 function renderStudent(root,student,notify,refresh,selfService=false) {
  const state = load();
  const currentMonth = today().slice(0,7);
  const sales = state.sales.filter(sale=>sale.student===student.id && (!selfService || sale.type==='card')).sort((a,b)=>b.month.localeCompare(a.month));
  root.innerHTML = `<div class="student-profile-heading"><h2>${selfService?'Check-in do Card':'Planos do aluno'}</h2>
   ${selfService?'':'<button class="btn" id="assign-plan" type="button">Vincular plano</button>'}</div>
   ${sales.length ? `<ul class="student-history">${sales.map(sale=>{
    const valid = includesMonth(sale,currentMonth);
    const available = sale.type==='card' ? balance(sale,state) : 0;
    const reservations = state.bookings.filter(booking=>booking.sale===sale.id);
    const period = sale.type==='annual' ? `${monthLabel(sale.month)} a ${monthLabel(lastMonth(sale))}` : monthLabel(sale.month);
    return `<li><div><strong>${clean(sale.name)}</strong><small>${summary(sale)} · ${period}
     · ${valid?'Vigente':sale.month>currentMonth?'Futuro':'Encerrado'}</small>
     ${sale.payment && !selfService?`<p>Pago ${money(sale.payment.total)}${sale.payment.discount?` · Desconto ${money(sale.payment.discount)}`:''}<br>${commerce.paymentLabel(sale.payment)}</p>`:''}
     ${sale.type==='card'?`<p>${available} de ${sale.credits} créditos disponíveis</p>`:''}
     ${reservations.length?`<ul class="student-history">${reservations.map(booking=>`<li><div>${clean(booking.className)}
      <small>${dateLabel(booking.date)} · ${clean(booking.start)}${booking.cancelled?' · Cancelada':''}</small></div>
     ${!booking.cancelled && booking.date>=today()?`<button class="btn" type="button" data-cancel-card="${clean(booking.id)}">Cancelar reserva</button>`:''}
      </li>`).join('')}</ul>`:''}</div>
     ${sale.type==='card' && available>0 && sale.month>=currentMonth?`<button class="btn primary" type="button" data-book-card="${clean(sale.id)}">${selfService?'Fazer check-in':'Reservar aula'}</button>`:''}
     ${!selfService && !sale.payment?`<button class="btn" type="button" data-pay-plan="${clean(sale.id)}">Registrar pagamento</button>`:''}</li>`;
   }).join('')}</ul>` : `<p class="muted">${selfService?'Nenhum Card vinculado.':'Nenhum plano vinculado.'}</p>`}`;
  const finish = (updated,close,message)=>save(updated,notify,()=>{close();refresh();},message);
  if (!selfService) root.querySelector('#assign-plan').onclick = ()=>modal('Vincular plano',`<div class="studio-fields">
   <label>Plano *<select name="plan" required><option value="">Selecione</option>${state.plans.map(plan=>
    `<option value="${clean(plan.id)}">${clean(plan.name)} · ${summary(plan)}</option>`).join('')}</select></label>
   <label>Mês de início *<input name="month" type="month" required value="${currentMonth}"></label></div>`,'Vincular plano',(values,close)=>{
    const updated = load();
    const plan = updated.plans.find(item=>item.id===values.plan);
    if (!plan || !validMonth(values.month)) return 'Selecione um plano e informe um mês válido.';
    const sale = {...plan,id:uid(),plan:plan.id,student:student.id,month:values.month};
    const alreadyLinked = updated.sales.some(item=>item.student===student.id &&
     (item.type==='card' ? sale.type==='card' && item.plan===sale.plan : sale.type!=='card') &&
     (includesMonth(item,sale.month) || includesMonth(sale,item.month)));
    if (alreadyLinked) return 'O aluno já tem um plano desse tipo no período.';
    updated.sales.push(sale);
    finish(updated,close,'Plano vinculado.');
   });
  for (const control of root.querySelectorAll('[data-pay-plan]')) control.onclick = ()=>{
   const sale = sales.find(item=>item.id===control.dataset.payPlan);
   commerce.planPayment(sale,payment=>{
    const updated = load(), current = updated.sales.find(item=>item.id===sale.id);
    if (!current || current.payment) return 'Este plano já foi atualizado.';
    current.payment=payment;
    if (!save(updated,notify,refresh,'Pagamento do plano registrado.')) return 'Não foi possível registrar o pagamento.';
   });
  };
  root.querySelectorAll('[data-book-card]').forEach(button=>button.onclick = ()=>{
   const sale = sales.find(item=>item.id===button.dataset.bookCard);
   const minimum = sale.month===currentMonth?today():sale.month+'-01';
   const nextMonth = new Date(Number(sale.month.slice(0,4)),Number(sale.month.slice(5)),0).getDate();
   const form = modal('Reservar aula com o card',`<div class="studio-fields">
    <label>Data *<input name="date" type="date" required min="${minimum}" max="${sale.month}-${nextMonth}" value="${minimum}"></label>
    <label>Aula *<select name="session" required></select></label></div>`,'Usar 1 crédito',(values,close)=>{
     const updated = load();
     if (values.date<today() || !includesMonth(sale,values.date.slice(0,7))) return 'Escolha uma data dentro do mês do card.';
     if (balance(sale,updated)<=0) return 'O card está sem créditos.';
     const session = studioDirectory.cardSessions(student.id,values.date).find(item=>item.id===values.session);
     if (!session) return 'Esse horário ficou indisponível. Escolha outra aula.';
     updated.bookings.push({id:uid(),sale:sale.id,student:student.id,classId:session.classId,
      className:session.name,date:values.date,start:session.start});
     finish(updated,close,'Aula reservada com 1 crédito.');
    });
   function syncSessions() {
    const sessions = studioDirectory.cardSessions(student.id,form.elements.date.value);
    form.elements.session.innerHTML = `<option value="">${sessions.length?'Selecione':'Nenhuma aula disponível'}</option>`+
     sessions.map(item=>`<option value="${clean(item.id)}">${clean(item.label)}</option>`).join('');
   }
   form.elements.date.addEventListener('change',syncSessions);
   syncSessions();
  });
  root.querySelectorAll('[data-cancel-card]').forEach(button=>button.onclick = ()=>modal('Cancelar reserva',
   '<p>O crédito volta para o card após o cancelamento.</p>','Cancelar reserva',(_values,close)=>{
    const updated = load();
    const booking = updated.bookings.find(item=>item.id===button.dataset.cancelCard && item.student===student.id);
    if (!booking || booking.cancelled || booking.date<today()) return 'Esta reserva não pode mais ser cancelada.';
    booking.cancelled = true;
    finish(updated,close,'Reserva cancelada e crédito devolvido.');
   }));
 }

 return {render,renderStudent,bookings,sales:()=>load().sales};
})();
