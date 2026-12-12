'use strict';

const balance = (() => {
 const lessonTypes=['Mensalidades','Cards','Planos anuais','Projetos','Outras aulas'];
 let filter;
 const sum=(entries,kind)=>entries.reduce((n,e)=>n+(e.kind===kind?e.amount:0),0);

 function ledger(state,{rows,cents,isAnnual,studentName},units){
  const entries=[...(state.movements || [])];
  const income=(unit,date,category,name,amount)=>{
   if(amount>0) entries.push({unit:unit || 'unknown',date,category,name,amount,kind:'Receita'});
  };
  for(const s of state.sales) if(!s.cancelled) income(s.unit,s.date,'Produtos',
   studentName(s)+' · '+s.items.map(i=>i.quantity+' × '+i.name).join(', '),s.total);
  for(const s of planDirectory.sales()){
   if(!s.payment) continue;
   income(s.payment.unit,s.payment.paidAt || s.month+'-01',
    {monthly:'Mensalidades',annual:'Planos anuais',card:'Cards'}[s.type],studentName(s)+' · '+s.name,s.payment.total);
  }
  for(const c of state.contracts){
   const category=c.model.type==='Projeto'?'Projetos':isAnnual(c.model)?'Planos anuais':'Mensalidades';
   const label=studentName(c)+' · '+c.model.name;
   if(c.model.monthly){
    for(const p of c.charges || []) if(p.status==='Pago') income(c.unit,p.paidAt || p.due,category,label,p.amount);
   } else if(c.status==='Pago') income(c.unit,c.paidAt || c.start,category,label,c.total);
  }
  for(const [key,p] of Object.entries(studentPortal.readPayments())){
   const [year,month]=key.split('-').slice(-2);
   income(p.unit,p.paidAt || year+'-'+month.padStart(2,'0')+'-10','Mensalidades',p.student || key,cents(p.amount));
  }
  for(const {row:r,paidAt} of rows){
   const unit=units.find(u=>u.name===r[7])?.id || 'legacy-'+r[7];
   if(r[6]==='Recebido') income(unit,paidAt || r[0],r[1]==='Mensalidades - Turma iniciante'?'Mensalidades':categoriesForRules.includes(r[2])?r[2]:'Outras receitas',r[1],cents(r[5]));
   if(r[6]==='Pago') entries.push({unit,date:paidAt || r[0],category:r[2],name:r[1],amount:cents(r[5]),kind:'Despesa'});
  }
  return entries.sort((a,b)=>b.date.localeCompare(a.date));
 }

 const categoriesForRules=[...lessonTypes,'Produtos','Outras receitas'];
 const rulesOf=state=>state.transferRules ?? [{
  key:'original',name:'Parceiro de ensino',rate:3000,units:null,categories:lessonTypes,
  start:'0001-01-01',end:'',day:10
 }];
 const percent=r=>(r.rate/100).toLocaleString('pt-BR')+'%';
 const beneficiaries=rules=>[...new Set(rules.map(r=>r.key))];
 function active(rules,key,day){
  const latest=rules.findLast(r=>r.key===key && r.start<=day);
  return latest && (!latest.end || latest.end>=day)?latest:null;
 }
 function deadline(month,day){
  const [year,m]=month.split('-').map(Number);
  const last=new Date(year,m+1,0,12);
  last.setDate(Math.min(day,last.getDate()));
  return last.toLocaleDateString('sv-SE');
 }
 function account(history,key,start,rules){
  const payments=history.filter(e=>e.kind==='Repasse' && (e.beneficiary || 'original')===key);
  const paid=sum(payments.filter(e=>e.date>=start),'Repasse');
  let credit=sum(payments,'Repasse'),due=0,base=0;
  const buckets=new Map();
  for(const e of history){
   if(e.kind!=='Receita') continue;
   const r=active(rules,key,e.date);
   if(!r || (r.units && !r.units.includes(e.unit)) || !r.categories.includes(e.category)) continue;
   const month=e.date.slice(0,7), ref=month+r.start;
   if(!buckets.has(ref)) buckets.set(ref,{r,month,amount:0,before:0});
   const bucket=buckets.get(ref);
   bucket.amount+=e.amount;
   if(e.date<start) bucket.before+=e.amount;
   else base+=e.amount;
  }
  let pending=0,next='';
  const rates=new Set();
  for(const {r,month,amount,before} of [...buckets.values()].reverse()){
   const value=Math.round(amount*r.rate/10000);
   due+=value-Math.round(before*r.rate/10000);
   const used=Math.min(credit,value);
   credit-=used;
   pending+=value-used;
   if(value>used && !next) next=deadline(month,r.day);
   if(amount>before) rates.add(percent(r));
  }
  return {key,base,due,paid,pending:pending-credit,next,rates:[...rates].join(' / ')};
 }
 function totals(entries,unit,start,end,rules){
  const history=entries.filter(e=>e.unit===unit && e.date<=end);
  const period=history.filter(e=>e.date>=start);
  const accounts=beneficiaries(rules).map(key=>({...account(history,key,start,rules),unit,
   name:rules.findLast(r=>r.key===key && r.start<=end)?.name}));
  const add=field=>accounts.reduce((n,row)=>n+row[field],0);
  const due=add('due'),paid=add('paid'),pending=add('pending');
  const revenue=sum(period,'Receita'), expense=sum(period,'Despesa');
  return {unit,accounts,due,paid,pending,revenue,expense,cash:revenue-expense-paid,net:revenue-expense-due};
 }

 function settings(root,h,units,rules){
  const {heading,section,table,button,html,date,today,dialog,input,load,finish,id,cents}=h;
  const now=today(), keys=beneficiaries(rules);
  const latest=keys.map(key=>rules.findLast(r=>r.key===key));
  const unitLabel=r=>r.units?r.units.map(key=>units.find(u=>u.id===key)?.name || 'Unidade anterior').join(', '):'Todas';
  const range=(r,end=r.end)=>`${r.start==='0001-01-01'?'Desde o início':date(r.start)} · ${end?'até '+date(end):'sem término'}`;
  const details=r=>[html(r.name),percent(r),html(unitLabel(r)),html(r.categories.join(', ')),'Dia '+r.day];
  const columns=['Beneficiário','Percentual','Unidades','Receitas','Vencimento'];
  const history=rules.map((r,i)=>{
   const next=rules.slice(i+1).find(n=>n.key===r.key);
   let end=r.end;
   if(next && (!end || next.start<=end)){
    const last=new Date(next.start+'T12:00:00');
    last.setDate(last.getDate()-1);
    end=last.toLocaleDateString('sv-SE');
   }
   return [r.saved?date(r.saved):'Inicial',...details(r),end && end<r.start?'Substituída':range(r,end)];
  }).reverse();
  root.innerHTML=heading('Configuração de repasses','Percentuais aplicados sobre os valores recebidos após descontos.',
   button('new-rule','Novo beneficiário','',true))+
   `<div class="section-tools"><a class="btn" href="#balanco">Voltar ao balanço</a></div>`+
   section('Beneficiários',`<p>O repasse vence no mês seguinte ao recebimento. Se o dia escolhido não existir, vale o último dia do mês.</p>`+
    table([...columns,'Vigência',''],latest.map((r,i)=>[...details(r),range(r)+'<br><b>'+
     (r.start>now?'Agendada':r.end && r.end<now?'Encerrada':'Ativa')+'</b>',button('edit-rule','Editar regra',i)])))+
   section('Histórico de alterações',table(['Registro',...columns,'Vigência efetiva'],history));
  function edit(old){
   const r=old || {name:'',rate:0,units:null,categories:lessonTypes,day:10};
   const start=old?.start>now?old.start:now;
   const check=(field,value,label,checked)=>`<label class="commerce-check"><input type="checkbox" name="${field}" value="${html(value)}" ${checked?'checked':''}>${html(label)}</label>`;
   const popup=dialog(old?'Editar regra':'Novo beneficiário',
    input('name','Beneficiário',r.name,'text','required maxlength="100"')+
    `<div class="commerce-fields">${input('rate','Percentual (%)',r.rate?r.rate/100:'','number','required min="0.01" max="100" step="0.01"')}
     ${input('day','Dia do vencimento',r.day,'number','required min="1" max="31"')}
     ${input('start','Início da vigência',start,'date',`required min="${start}"`)}
     ${input('end','Fim (opcional)',r.end>=start?r.end:'','date','')}</div>
     <p>O novo percentual vale a partir da data escolhida, inclusive. Recebimentos anteriores mantêm a regra original.</p>
     <fieldset><legend>Unidades</legend>${check('all','1','Todas, inclusive futuras',!r.units)}
     <div data-units>${units.map(u=>check('units',u.id,u.name,r.units?.includes(u.id) ?? true)).join('')}</div></fieldset>
     <fieldset><legend>Receitas incluídas</legend><div class="commerce-fields">${categoriesForRules.map(c=>check('categories',c,c,r.categories.includes(c))).join('')}</div></fieldset>`,
    'Salvar regra',data=>{
     const state=load();
     if(JSON.stringify(rulesOf(state))!==JSON.stringify(rules)) return 'As regras mudaram. Atualize a página.';
     const item={key:old?.key || id(),name:data.get('name').trim(),rate:cents(data.get('rate')),day:Number(data.get('day')),
      units:data.has('all')?null:data.getAll('units'),categories:data.getAll('categories'),
      start:data.get('start'),end:data.get('end'),saved:now};
     if(!item.name || latest.some(n=>n.key!==item.key && n.name.toLowerCase()===item.name.toLowerCase())) return 'Informe um nome de beneficiário único.';
     if(!item.categories.length || !item.units?.length && item.units!==null) return 'Selecione ao menos uma unidade e uma receita.';
     if(item.start<start || item.end && item.end<item.start) return 'Confira as datas de vigência.';
     const updated=[...rules,item];
     const dates=new Set(updated.map(n=>n.start).filter(d=>d>=item.start && (!item.end || d<=item.end)));
     for(const d of dates){
      const applicable=beneficiaries(updated).map(k=>active(updated,k,d)).filter(Boolean);
      for(const unit of units) for(const c of item.categories){
       const rate=applicable.filter(n=>(!n.units || n.units.includes(unit.id)) && n.categories.includes(c)).reduce((v,n)=>v+n.rate,0);
       if(rate>10000) return `Os repasses de ${c} ultrapassam 100% em ${unit.name} em ${date(d)}.`;
      }
     }
     const entries=ledger(state,h,units);
     for(const unit of new Set(entries.map(e=>e.unit))){
      const paid=entries.filter(e=>e.unit===unit && e.date<=now);
      if(account(paid,item.key,'',updated).pending<0) return 'Já existe pagamento acima do novo saldo. Escolha uma data de início posterior.';
     }
     state.transferRules=updated;
     finish(state,'Regra de repasse salva.');
    });
   const all=popup.querySelector('[name="all"]');
   all.onchange=()=>{popup.querySelector('[data-units]').hidden=all.checked;};
   all.onchange();
  }
  root.querySelector('[data-commerce="new-rule"]').onclick=()=>edit();
  for(const btn of root.querySelectorAll('[data-commerce="edit-rule"]')) btn.onclick=()=>edit(latest[Number(btn.dataset.item)]);
 }

 function render(root,helpers){
  const {load,finish,heading,button,section,table,select,options,input,dialog,money,html,date,today,id,cents}=helpers;
  const units=studioDirectory.units(), state=load(), rules=rulesOf(state), entries=ledger(state,helpers,units);
  if(location.hash==='#balanco/repasses') return settings(root,helpers,units,rules);
  const groups=new Map(units.map(u=>[u.id,u.name]));
  for(const e of entries) if(!groups.has(e.unit)) groups.set(e.unit,e.unit.startsWith('legacy-')?e.unit.slice(7):'Sem unidade identificada');
  const choices=[...groups].map(([id,name])=>({id,name}));
  const now=today(), month=now.slice(0,7);
  filter ??= {unit:'',mode:'month',month,start:month+'-01',end:now};
  if(!groups.has(filter.unit)) filter.unit='';
  const custom=filter.mode==='range';
  const start=custom?filter.start:filter.month+'-01', end=custom?filter.end:filter.month+'-31';
  const selected=choices.filter(u=>!filter.unit || u.id===filter.unit);
  const period=entries.filter(e=>(!filter.unit || e.unit===filter.unit) && e.date>=start && e.date<=end);
  const stats=selected.map(u=>totals(entries,u.id,start,end,rules))
   .filter(s=>filter.unit || units.some(u=>u.id===s.unit) || s.pending || s.revenue || s.expense || s.paid);
  const accounts=stats.flatMap(s=>s.accounts).filter(a=>a.base || a.paid || a.pending);
  const total=key=>stats.reduce((n,s)=>n+s[key],0);
  const metrics=[['Receitas', 'revenue'],['Despesas sem repasses','expense'],['Repasses gerados','due'],['Resultado após repasses','net']];
  const filters=`<form class="section-tools balance-filter">
   <label>Unidade<select name="unit"><option value="">Todas as unidades</option>${options(choices,filter.unit)}</select></label>
   <label>Visualização<select name="mode">${options([{id:'month',name:'Mês'},{id:'range',name:'Período'}],filter.mode)}</select></label>
   ${custom?input('start','De',start,'date')+input('end','Até',end,'date'):input('month','Mês de referência',filter.month,'month')}
   ${button('current','Mês atual')}</form>`;
  const categories=[...new Set([...lessonTypes,'Produtos',...period.filter(e=>e.kind==='Receita').map(e=>e.category)])];
  const breakdown=(kind,names)=>table(['Categoria','Valor'],names.map(name=>[html(name),money(sum(period.filter(e=>e.category===name),kind))]));
  root.innerHTML=heading('Balanço geral','Demonstração · inclui lançamentos fictícios por unidade',
   `<div class="commerce-header-actions">${button('income','Nova receita')}${button('expense','Nova despesa','',true)}</div>`)+
   section('Resumo do período',filters+`<div class="commerce-day-totals">${metrics.map(([label,key])=>
    `<div><span>${label}</span><strong>${money(total(key))}</strong></div>`).join('')}</div>
    <p>Variação de caixa <b>${money(total('cash'))}</b> · Desconta os repasses pagos (${money(total('paid'))}). O resultado acima desconta os gerados.</p>`)+
   section('Repasses',`<div class="section-tools"><a class="btn" href="#balanco/repasses">Configurar repasses</a>
    <span>Pagamentos abatem primeiro os valores mais antigos de cada beneficiário.</span></div>`+
    table(['Unidade','Beneficiário','Base','Taxa','Gerado','Pago','Saldo acumulado','Vencimento',''],accounts.map((a,i)=>[
     html(groups.get(a.unit)),html(a.name),money(a.base),a.rates || '—',money(a.due),money(a.paid),money(a.pending),
     a.next?date(a.next)+(a.next<now?' · Vencido':''):'—',
     a.pending>0?button('pay','Registrar repasse',i):'']))+
    `<p>Em aberto até o fim do período, incluindo meses anteriores <b>${money(total('pending'))}</b></p>`)+
   `<div class="balance-pair">${section('Receitas',breakdown('Receita',categories))}
    ${section('Despesas',breakdown('Despesa',[...new Set(period.filter(e=>e.kind==='Despesa').map(e=>e.category))]))}</div>`+
   section('Resultado por unidade',table(['Unidade','Receitas','Despesas','Repasses gerados','Resultado'],stats.map(s=>[
    html(groups.get(s.unit)),...[s.revenue,s.expense,s.due,s.net].map(money)])))+
   section('Movimentações',table(['Data','Unidade','Tipo','Categoria','Descrição','Valor'],period.map(e=>[
    date(e.date),html(groups.get(e.unit)),e.kind,html(e.category),html(e.name),money(e.amount)]))+
    '<p class="muted">Registros antigos sem data de pagamento usam a data de referência. Contas em aberto e vendas canceladas ficam de fora.</p>');
  const panels=root.querySelectorAll('.commerce-panel');
  const layout=document.createElement('div');
  layout.className='hub-finance';
  const chart=document.createElement('section');
  chart.className='panel commerce-panel hub-chart';
  const series=['Receita','Despesa'].map(kind=>{
   const values=period.filter(e=>e.kind===kind);
   return {kind,items:[...new Set(values.map(e=>e.category))].map(name=>({
    name,amount:sum(values.filter(e=>e.category===name),kind)
   })).sort((a,b)=>b.amount-a.amount)};
  });
  const max=Math.max(1,...series.flatMap(group=>group.items.map(e=>e.amount)));
  chart.innerHTML='<h2>Principais receitas e despesas</h2>'+series.map(({kind,items})=>
   `<h3>${kind==='Receita'?'Receitas':'Despesas'}</h3>`+(items.slice(0,4).map(item=>
    `<div class="hub-row"><span>${html(item.name)}</span><b>${money(item.amount)}</b></div>
     <div class="hub-bar"><i class="${kind==='Despesa'?'out':''}" style="width:${item.amount*100/max}%"></i></div>`).join('')||'<p>Sem movimentações.</p>')).join('');
  const side=document.createElement('section');
  side.className='hub-dark';
  const paid=total('paid'),remaining=total('pending');
  side.innerHTML=`<h2>Repasses</h2>
   <p class="hub-row">Gerado no período <b>${money(total('due'))}</b></p>
   <p class="hub-row">Pago no período <b>${money(paid)}</b></p>
   <div class="hub-remaining">Saldo acumulado em aberto<strong>${money(remaining)}</strong></div>
   ${accounts.filter(a=>a.pending>0).map(a=>`<div class="hub-row"><span>${html(a.name)}<small>${html(groups.get(a.unit))} · ${date(a.next)}</small></span><b>${money(a.pending)}</b></div>`).join('')}
   <a class="btn" href="#balanco/repasses">Configurar repasses</a>
   <button type="button" class="btn primary">Ver repasses por unidade ↓</button>`;
  side.querySelector('button').onclick=()=>panels[1].scrollIntoView({block:'center'});
  panels[0].after(layout);
  layout.append(chart,side);
  const form=root.querySelector('.balance-filter');
  form.onsubmit=e=>e.preventDefault();
  form.onchange=()=>{
   const next=Object.fromEntries(new FormData(form));
   const until=form.elements.end;
   if(until) until.setCustomValidity(next.start>next.end?'A data final deve ser igual ou posterior à inicial.':'');
   if(!form.reportValidity()) return;
   Object.assign(filter,next);
   render(root,helpers);
  };
  root.querySelector('[data-commerce="current"]').onclick=()=>{
   Object.assign(filter,{mode:'month',month});render(root,helpers);
  };
  function register(kind,row){
   const unit=row?.unit;
   const payout=kind==='Repasse', income=kind==='Receita';
   const available=payout?account(entries.filter(e=>e.unit===unit && e.date<=now),row.key,'',rules).pending:0;
   const suggested=payout?Math.min(available,row.pending):0;
   const categories=income?[...lessonTypes,'Produtos','Outras receitas']:['Aluguel','Equipe','Fornecedores','Estoque','Serviços','Impostos','Outras despesas'];
   const title=payout?'Registrar repasse':income?'Nova receita':'Nova despesa';
   dialog(title,(payout?`<p>${html(row.name)} · ${html(groups.get(unit))} · Em aberto hoje <b>${money(available)}</b></p>
    <p>Registre um pagamento já realizado. Nenhuma transferência bancária será feita.</p>`:
    select('unit','Unidade',units,filter.unit || units[0]?.id)+
    select('category','Categoria',categories.map(name=>({id:name,name}))))+
    input('name',payout?'Comprovante ou observação':'Descrição','','text','required maxlength="120"')+
    input('amount','Valor (R$)',suggested?suggested/100:'','number','required step="0.01" min="0.01" max="99999999"')+
    input('date',income?'Data do recebimento':'Data do pagamento',now,'date',`required max="${now}"`),
    'Salvar',data=>{
     const state=load(), amount=cents(data.get('amount')), day=data.get('date'), name=data.get('name').trim();
     if(!name) return 'Preencha a descrição ou o destinatário.';
     if(payout){
      const latest=ledger(state,helpers,units);
      const dates=[day,...latest.filter(e=>e.unit===unit && e.kind==='Repasse' && e.date>day).map(e=>e.date)];
      if(dates.some(d=>amount>account(latest.filter(e=>e.unit===unit && e.date<=d),row.key,'',rulesOf(state)).pending)) return 'Valor acima do saldo disponível. Confira a data e os repasses já pagos.';
     }
     const target=unit || data.get('unit');
     (state.movements ??=[]).push({id:id(),kind,unit:target,date:day,name,amount,beneficiary:row?.key,category:payout?'Repasse · '+row.name:data.get('category')});
     if(day<start || day>end) Object.assign(filter,{mode:'month',month:day.slice(0,7)});
     if(filter.unit) filter.unit=target;
     finish(state,'Lançamento registrado.');
    });
  }
  root.querySelector('[data-commerce="income"]').onclick=()=>register('Receita');
  root.querySelector('[data-commerce="expense"]').onclick=()=>register('Despesa');
  for(const btn of root.querySelectorAll('[data-commerce="pay"]')) btn.onclick=()=>register('Repasse',accounts[Number(btn.dataset.item)]);
 }
 return {render};
})();
