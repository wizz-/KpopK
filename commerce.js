'use strict';

const commerce = (() => {
 const key = demoData.key('kpopk-commerce-v1');
 const methods = ['Cartão de crédito','Pix','Cartão de débito','Dinheiro'];
 const today = () => new Date().toLocaleDateString('sv-SE');
 const money = cents => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(cents/100);
 const id = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
 const html = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const exampleTerms = {
  regular: `1. Partes e objeto
O estúdio oferece ao aluno identificado neste contrato aulas regulares de dança. O aluno ou seu responsável assina conforme a identificação indicada no contrato.

2. Frequência e turmas
O aluno participa das turmas fixas em que foi matriculado pela equipe, conforme a frequência semanal contratada. Trocas e retiradas são realizadas pela equipe do estúdio.

3. Vigência e pagamento
As datas, o valor e as condições de pagamento constam no resumo do contrato. Quando houver parcelamento, as parcelas correspondem ao valor do período contratado.

4. Faltas e reposições
O aluno deve avisar a recepção quando precisar faltar. Reposições dependem das regras informadas na matrícula e da disponibilidade de turma.

5. Alterações na programação
O estúdio comunica pelo contato cadastrado mudanças de horário, sala ou professor. Em caso de cancelamento de aula pelo estúdio, a recepção informa a alternativa prevista para a turma.

6. Renovação e cancelamento
A renovação segue a opção indicada no resumo. O aluno ou responsável pode solicitar o cancelamento à recepção, que registra a solicitação e informa as condições aplicáveis.

7. Ciência das condições
Ao assinar, o aluno ou responsável confirma que leu o resumo e as condições de participação nas aulas.`,
  project: `1. Partes e objeto
O estúdio oferece ao aluno identificado neste contrato participação em um projeto de dança, conforme a turma e a programação apresentadas na contratação.

2. Calendário e participação
Os encontros seguem o calendário do projeto e a frequência indicada no resumo. Ensaios extras, apresentações e atividades opcionais serão informados separadamente, quando previstos.

3. Vigência e pagamento
O resumo indica as datas da contratação, o valor total e as condições de pagamento. O parcelamento divide o valor do projeto ao longo das parcelas acordadas.

4. Faltas e alterações no calendário
O aluno deve comunicar faltas à recepção. Se o estúdio alterar um encontro, a equipe informa a nova programação e, quando couber, as opções de reposição.

5. Materiais e atividades opcionais
Caso haja figurino, material ou participação opcional com custo adicional, o estúdio apresenta os valores e condições antes de confirmar a adesão.

6. Encerramento e cancelamento
A participação se encerra ao fim da vigência indicada. Pedidos de desistência são registrados pela recepção, que informa as condições aplicáveis. A participação em um novo projeto depende de nova contratação.

7. Ciência das condições
Ao assinar, o aluno ou responsável confirma que leu o resumo e recebeu as informações de programação e participação do projeto.`
 };
 const previousExampleTerms = {
  regular:'O aluno tem direito à frequência semanal contratada durante a vigência do plano.',
  project:'As aulas seguem o calendário do projeto contratado.'
 };
 const seed = {
  products:[
   {id:'shirt-m',name:'Camiseta KpopK • M',price:6900,cost:3500,stock:3,minimum:3},
   {id:'shirt-g',name:'Camiseta KpopK • G',price:6900,cost:3500,stock:0,minimum:3},
   {id:'bottle',name:'Garrafa KpopK',category:'Acessórios',price:3900,cost:1900,stock:12,minimum:3},
   {id:'bag',name:'Ecobag KpopK',category:'Acessórios',price:3500,cost:1700,stock:8,minimum:2},
   {id:'water',name:'Água mineral',category:'Bebidas',price:400,cost:150,stock:30,minimum:5},
   {id:'soda',name:'Refrigerante',price:650,cost:350,stock:20,minimum:5}
  ],
  models:[
   {id:'regular',name:'Mensal • 1 aula por semana',type:'Regular',weekly:1,months:1,price:23900,active:true,online:true,renew:true,methods:['Pix',methods[0]],installments:1,classes:[],terms:exampleTerms.regular},
   {id:'project',name:'Projeto • 1 aula por semana',type:'Projeto',weekly:1,months:6,price:80700,active:true,online:false,renew:false,methods:[methods[0],'Pix'],installments:3,classes:[],terms:exampleTerms.project}
  ],
  sales:[],contracts:[]
 };
 function load() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); }
  catch { /* Use the demo records. */ }
  const state = saved || structuredClone(seed);
  const firstUnit = studioDirectory.units()[0]?.id;
  if (!state.catalogExpanded) {
   for (const product of seed.products.filter(p=>p.category)) {
    if (!state.products.some(p=>p.id===product.id || p.name===product.name)) {
     state.products.push(structuredClone(product));
    }
   }
   state.catalogExpanded=true;
  }
  for (const product of state.products) {
   product.category ??= product.id.startsWith('shirt-')?'Vestuário':product.id==='soda'?'Bebidas':'Geral';
   if (!product.stocks && product.category && ['bag','water','bottle'].includes(product.id)) product.stocks=Object.fromEntries(studioDirectory.units().map(u=>[u.id,product.stock]));
   product.stocks ??= firstUnit ? {[firstUnit]:product.stock || 0} : {};
  }
  demoData.financialExamples(state,studioDirectory.units());
  for (const sale of state.sales) sale.unit ??= firstUnit;
  const oldRegularTerms = exampleTerms.regular.replace('O aluno participa das turmas fixas em que foi matriculado pela equipe, conforme a frequência semanal contratada. Trocas e retiradas são realizadas pela equipe do estúdio.',
   'O aluno pode participar das turmas elegíveis conforme a frequência semanal indicada no contrato, mediante matrícula ou reserva e disponibilidade de vagas.');
  state.models = state.models.map(model=>Object.hasOwn(previousExampleTerms,model.id) &&
   (model.terms===previousExampleTerms[model.id] || (model.id==='regular' && model.terms===oldRegularTerms)) ?
   {...model,terms:exampleTerms[model.id]} : model);
  return state;
 }
 const stockAt = (product,unit) => Object.hasOwn(product.stocks,unit)?product.stocks[unit]:0;
 const alerts = () => load().products.filter(item=>studioDirectory.units().some(unit=>stockAt(item,unit.id)<=item.minimum)).length;
 let modelFilter = '', statusFilter = '', salesDate = '', salesUnit = '';
 const activeUnit = () => studioDirectory.units().find(unit=>unit.id===salesUnit) || studioDirectory.units()[0];
 function store(state) { localStorage.setItem(key,JSON.stringify(state)); }
 const button = (action,label,item='',primary=false) => `<button type="button" class="btn${primary?' primary':''}" data-commerce="${action}" data-item="${html(item)}">${label}</button>`;
 const input = (name,label,value='',type='text',attributes='required') =>
  `<label>${label}<input name="${name}" type="${type}" value="${html(value)}" ${attributes}></label>`;
 const check = (name,label,checked=false,value='1') =>
  `<label class="commerce-check"><input name="${name}" type="checkbox" value="${html(value)}"${checked?' checked':''}> ${html(label)}</label>`;
 const options = (items,selected) => items.map(item=>`<option value="${html(item.id)}"${item.id===selected?' selected':''}>${html(item.name)}</option>`).join('');
 const select = (name,label,items,selected='',placeholder='Selecione') => `<label>${label}<select name="${name}" required><option value="">${placeholder}</option>${options(items,selected)}</select></label>`;
 const choices = values => values.map(value=>({id:value,name:value}));
 const cents = value => Math.round(Number(value ?? 0)*100);
 const credit = methods[0];
 const payableMethods = (model,online) => (isAnnual(model)?[credit]:model.methods).filter(method=>!online || methods.slice(0,2).includes(method));
 const isAnnual = model => model.type==='Regular' && (model.annual ?? model.months===12);
 const cash = (name,label,value='') => input(name,label,value,'number','min="0" step="0.01" max="10000000"');
 function paymentFields(allowed,{pending=false,discount=true,maxInstallments=1,minInstallments=1}={}) {
  return `<fieldset><legend>Pagamento</legend>${discount?`<details><summary>Aplicar desconto ou abatimento</summary>
   ${select('discountType','Desconto em',choices(['R$','%']),'R$')}
   ${cash('discount','Valor do desconto',0)}${input('reason','Motivo do desconto','','text','maxlength="120"')}
   <label data-approval hidden>Senha de superadmin<input type="password" name="approval" autocomplete="off"></label></details>`:''}
   ${pending?select('paymentStatus','Situação do recebimento',choices(['Pago','Pendente']),'Pendente'):''}
   ${allowed.map((method,index)=>cash('payment'+index,method+' (R$)')).join('')}
   ${maxInstallments>1?input('installments','Parcelas no crédito',minInstallments,'number',`required min="${minInstallments}" max="${maxInstallments}" step="1"`):''}
   ${allowed.length>1?'<p class="muted">Preencha os valores nas formas de pagamento usadas. Você pode combinar duas ou mais.</p>':
    '<p class="muted">Deixe o valor em branco para usar o total nesta forma de pagamento.</p>'}
   <p data-payment-summary class="commerce-total" aria-live="polite"></p></fieldset>`;
 }
 function paymentAmounts(data,base,allowed) {
  const raw = Number(data.get('discount') || 0);
  const discount = data.get('discountType')==='%'?Math.round(base*raw/100):cents(raw);
  const total = base-discount;
  const single=data.get('singleMethod');
  const parts = allowed.includes(single) && total>0 ? [{method:single,amount:total}] : allowed.map((method,index)=>({method,amount:cents(data.get('payment'+index))})).filter(part=>part.amount>0);
  if (!parts.length && allowed.length===1 && total>0) parts.push({method:allowed[0],amount:total});
  return {discount,total,parts,allocated:parts.reduce((sum,part)=>sum+part.amount,0),raw};
 }
 function readPayment(data,base,allowed) {
  const {discount,total,parts,allocated,raw} = paymentAmounts(data,base,allowed);
  const reason = (data.get('reason') || '').trim();
  if (!Number.isSafeInteger(discount) || raw<0 || discount>base || (data.get('discountType')==='%' && raw>100)) return {error:'Informe um desconto válido até o valor da venda.'};
  if (discount && !reason) return {error:'Informe o motivo do desconto.'};
  if (discount*100>base*studentPortal.discountLimit() && !studentPortal.approveDiscount(data.get('approval'))) return {error:'Desconto acima do limite. Informe a senha de superadmin.'};
  if (allocated!==total) return {error:'Os valores das formas de pagamento precisam somar o total final.'};
  return {base,discount,total,parts,reason,status:total===0?'Pago':data.get('paymentStatus') || 'Pago'};
 }
 function trackPayment(form,getBase,getMethods,onUpdate=()=>{}) {
  function refreshPayment() {
   const data = new FormData(form), base=getBase(data);
   const {discount,total,allocated} = paymentAmounts(data,base,getMethods());
   const approval = form.querySelector('[data-approval]');
   if (approval) approval.hidden = discount*100<=base*studentPortal.discountLimit();
   form.querySelector('[data-payment-summary]').textContent =
    `Bruto ${money(base)} · Desconto ${money(discount)} · Total ${money(total)}`+
    (data.has('singleMethod')?'':` · ${allocated>total?'Excedente':'Falta distribuir'} ${money(Math.abs(total-allocated))}`);
   onUpdate();
  }
  form.addEventListener('input',refreshPayment);
  refreshPayment();
 }
 const paymentLabel = item => item.parts?.length ? item.parts.map(part=>`${html(part.method)} ${money(part.amount)}`).join('<br>') :
  item.parts ? 'Sem cobrança' : html(item.method);
 const date = value => value.split('-').reverse().join('/');
 const table = (headers,rows) => rows.length ? `<div class="scroll"><table class="movement"><thead><tr>${headers.map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${rows.map(cells=>`<tr>${cells.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="empty">Nenhum registro.</p>';
 const section = (title,content) => `<section class="panel commerce-panel"><h2>${title}</h2>${content}</section>`;
 const studentName = item => studentDirectory.list().find(student=>student.id===item.student)?.name || item.studentName || item.visitor || 'Visitante';
 const productStatus = (item,quantity) => quantity===0 ? '<span class="status late">Esgotado</span>' :
  quantity<=item.minimum ? '<span class="status wait">Estoque baixo</span>' : '<span class="status">Disponível</span>';
 const contractStatus = item => !item.signed ? 'Aguardando assinatura' : (item.model.type==='Projeto'?item.end<today():item.end<=today()) ? 'Encerrado' : item.start>today() ? 'A iniciar' : 'Ativo';
 const contractUrl = (kind,itemId) => new URL('#contratos/'+kind+'/'+encodeURIComponent(itemId),location.href).href;
 const contractActions = item => ['contract-view','collection',...(item.model.type==='Projeto'?['project-dates']:[]),
  ...(!item.signed?['signature-link','send-contract']:[])].map(action=>button(action,{
   'contract-view':'Ver contrato',collection:'Cobranças','project-dates':'Ajustar vigência',
   'signature-link':'Copiar link de assinatura','send-contract':'Enviar contrato'
  }[action],item.id)).join(' ');

 function dialog(title,body,label,submit) {
  const popup = document.createElement('dialog');
  popup.className = 'commerce-dialog';
  popup.setAttribute('aria-label',title);
  popup.innerHTML = `<h2>${title}</h2><form>${body}<p class="commerce-error" role="alert" hidden></p>
   <div class="dialog-actions"><button type="button" class="btn" data-close>${submit?'Cancelar':'Fechar'}</button>
   ${submit?`<button class="btn primary">${label}</button>`:''}</div></form>`;
  document.body.append(popup);
  popup.querySelector('[data-close]').onclick = ()=>popup.close();
  popup.addEventListener('close',()=>popup.remove(),{once:true});
  popup.querySelector('form').onsubmit = event=>{
   event.preventDefault();
   if (!submit) return;
   const error = popup.querySelector('[role="alert"]');
   let issue;
   try { issue = submit(new FormData(event.currentTarget)); }
   catch { issue = 'Não foi possível concluir a operação neste navegador.'; }
   if (!issue) popup.close();
   else { error.textContent = issue; error.hidden = false; }
  };
  popup.showModal();
  return popup;
 }

 function copyLink(kind,itemId,notify) {
  const url = contractUrl(kind,itemId);
  const popup = dialog('Compartilhar link',`<label>Link do protótipo<input data-link readonly value="${html(url)}"></label>
   <p class="muted">Contratos criados nesta demonstração ficam disponíveis no navegador em que foram registrados.</p>
   <div class="section-tools"><button type="button" class="btn primary" data-copy>Copiar</button><a href="${html(url)}" target="_blank" rel="noopener">Abrir link</a></div>`);
  popup.querySelector('[data-copy]').onclick = async ()=>{
   const field = popup.querySelector('[data-link]');
   try { await navigator.clipboard.writeText(url); notify('Link copiado.'); }
   catch { field.select(); notify('Link selecionado para copiar.'); }
  };
 }

 function editProduct(product,finish) {
  const unit = activeUnit();
  dialog(product?'Editar produto':'Novo produto',
   input('name','Nome do produto',product?.name,'text','required maxlength="100"')+
   input('category','Categoria',product?.category || 'Geral','text','required maxlength="50" list="product-types"')+
   `<datalist id="product-types">${[...new Set(load().products.map(p=>p.category))].map(c=>`<option value="${html(c)}"></option>`).join('')}</datalist>`+
   `<div class="commerce-fields">${input('price','Preço de venda (R$)',product?product.price/100:'','number','required min="0.01" max="100000" step="0.01"')}
   ${input('cost','Custo unitário (R$)',product?product.cost/100:'','number','required min="0" max="100000" step="0.01"')}
   ${product || !unit?'':input('stock','Estoque inicial • '+html(unit.name),0,'number','required min="0" max="100000" step="1"')}
   ${input('minimum','Avisar a partir de (unidades)',product?.minimum ?? 3,'number','required min="0" max="100000" step="1"')}</div>`,
   'Salvar produto',data=>{
    const state = load();
    const name = data.get('name').trim();
    if (!name) return 'Informe o nome do produto.';
    const current = state.products.find(item=>item.id===product?.id);
    const updated = {id:current?.id || id(),name,category:data.get("category").trim() || "Geral",price:Math.round(Number(data.get('price'))*100),
     cost:cents(data.get('cost')),stocks:current?.stocks || (unit?{[unit.id]:Number(data.get('stock'))}:{}),minimum:Number(data.get('minimum'))};
    state.products = current ? state.products.map(item=>item.id===current.id?updated:item) : [...state.products,updated];
    finish(state,'Produto salvo.');
   });
 }

 function replenish(product,finish) {
  const unit = activeUnit();
  if (!unit) return;
  dialog('Ajustar estoque',`<p>${html(product.name)} · ${html(unit.name)}</p>`+select('operation','Operação',choices(['Entrada','Definir saldo']),'Entrada')+input('quantity','Quantidade',1,'number','required min="0" max="100000" step="1"'),'Salvar estoque',data=>{
   const state = load();
   const current = state.products.find(item=>item.id===product.id);
   if (!current || stockAt(current,unit.id)!==stockAt(product,unit.id)) return 'Estoque alterado. Reabra o ajuste.';
   const quantity=Number(data.get('quantity'));
   current.stocks[unit.id] = data.get('operation')==='Entrada'?stockAt(current,unit.id)+quantity:quantity;
   finish(state,'Estoque atualizado.');
  });
 }

 function newSale(finish,selectedStudent,unit=activeUnit()) {
  const products = unit ? load().products.filter(item=>stockAt(item,unit.id)>0) : [];
  const gross = data=>products.reduce((total,item)=>total+Number(data.get('quantity-'+item.id) || 0)*item.price,0);
  const units = studioDirectory.units();
  if (!unit) {dialog('Nova venda','<p>Cadastre uma unidade antes de registrar vendas.</p>');return;}
  const unitPicker = select('unit','Unidade da venda',units,unit.id);
  const switchUnit = popup=>{
   popup.querySelector('form').elements.unit.onchange = event=>{
    const next = units.find(item=>item.id===event.target.value);
    if (!next) {event.target.value=unit.id;return;}
    if(popup.querySelector('[data-cart]')?.children.length && !confirm('Trocar de unidade e limpar o carrinho?')) {event.target.value=unit.id;return;}
    popup.close();
    newSale(finish,selectedStudent,next);
   };
  };
  if (!products.length) {
   switchUnit(dialog('Nova venda',unitPicker+'<p>Nenhum produto disponível nesta unidade.</p>'));
   return;
  }
  const popup = dialog('Nova venda',
   '<div class="shop"><div class="shop-fields">'+unitPicker+(selectedStudent?'':select('buyer','Comprador',choices(['Aluno','Visitante']),'Aluno'))+
   select('student','Aluno',studentDirectory.list(),selectedStudent)+input('visitor','Nome do visitante (opcional)','','text','maxlength="120"')+
   `</div><fieldset><legend>Catálogo</legend><div class="commerce-fields">
    <label>Buscar produto<input type="search" data-search placeholder="Digite parte do nome"></label>
    <label>Categoria<select data-type><option value="">Todas</option>${options(choices([...new Set(products.map(p=>p.category))].sort()))}</select></label></div>
    <div class="shop-cats"></div><div class="catalog-list"></div></fieldset></div>
    <div class="checkout hub-dark">
    <fieldset><legend data-count>Carrinho</legend><div data-cart></div></fieldset>`+
   paymentFields(methods)+'</div>','Finalizar venda',data=>{
    const state = load();
    const visitor = data.get('buyer')==='Visitante';
    const student = !visitor && studentDirectory.list().find(item=>item.id===data.get('student'));
    if (!visitor && !student) return 'Selecione um aluno.';
    const lines = products.map(item=>({product:state.products.find(entry=>entry.id===item.id),quantity:Number(data.get('quantity-'+item.id))})).filter(line=>line.quantity>0);
    if (!lines.length) return 'Informe a quantidade de pelo menos um produto.';
    if (lines.some(({product,quantity})=>!product || !Number.isSafeInteger(quantity) || quantity>stockAt(product,unit.id))) return 'O estoque mudou. Abra uma nova venda e confira as quantidades.';
    if (lines.some(({product})=>product.price!==products.find(item=>item.id===product.id).price)) return 'O preço mudou. Abra uma nova venda para conferir o total.';
    const items = lines.map(({product,quantity})=>({id:product.id,name:product.name,quantity,price:product.price,cost:product.cost}));
    const payment = readPayment(data,gross(data),methods);
    if (data.has('singleMethod') && !data.get('singleMethod') && payment.total>0) return 'Escolha uma forma de pagamento.';
    if (payment.error) return payment.error;
    for (const {product,quantity} of lines) product.stocks[unit.id] -= quantity;
    state.sales.unshift({id:id(),date:today(),unit:unit.id,student:student?.id || null,studentName:student?.name,
     visitor:visitor?(data.get('visitor') || '').trim() || 'Visitante':null,...payment,items});
    salesUnit = unit.id;
    finish(state,'Venda registrada e estoque atualizado.');
   });
  const form = popup.querySelector('form');
  switchUnit(popup);
  popup.classList.add('shop-dialog');
  const close=document.createElement('button');
  close.type='button';
  close.className='btn shop-close';
  close.textContent='Fechar ×';
  close.onclick=()=>popup.requestClose?popup.requestClose():popup.close();
  const shopHeading=document.createElement('div');
  shopHeading.className='shop-heading';
  shopHeading.append(popup.querySelector('h2'),close);
  form.querySelector('.shop').prepend(shopHeading);
  const checkout=form.querySelector('.checkout');
  checkout.append(form.querySelector('.commerce-error'),form.querySelector('.dialog-actions'));
  const search=form.querySelector('[data-search]'), type=form.querySelector('[data-type]');
  const list=form.querySelector('.catalog-list'), cart=form.querySelector('[data-cart]');
  const canClose=()=>!cart.children.length || confirm('Descartar os itens desta venda?');
  popup.addEventListener('cancel',event=>{if(!canClose()) event.preventDefault();});
  popup.addEventListener('click',event=>{
   if(event.target.closest('[data-close]') && !canClose())event.stopPropagation();
  },true);
  const normalize=value=>value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const quantity=p=>form.elements.namedItem('quantity-'+p.id);
  const cats=form.querySelector('.shop-cats');
  const symbols={'Vestuário':'M9 3 3 6 1 12 5 14 7 11 7 21 17 21 17 11 19 14 23 12 21 6 15 3 Q12 8 9 3Z',
   'Acessórios':'M5 8H19L21 21H3ZM9 9V6A3 3 0 0 1 15 6V9',
   'Bebidas':'M5 7H19L17 22H7ZM4 7H20M12 7L14 2H19'};
  function catalog() {
   cats.innerHTML=[...type.options].map(o=>`<button class="category-tile" type="button" data-cat="${html(o.value)}" aria-pressed="${type.value===o.value}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${Object.hasOwn(symbols,o.value)?symbols[o.value]:'M12 2 15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z'}"/></svg>${html(o.text)}</button>`).join('');
   list.innerHTML=products.filter(p=>(!type.value || p.category===type.value) && normalize(p.name).includes(normalize(search.value.trim())))
    .sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')).map(p=>`<div class="sale-line">
    <span>${html(p.name)}<small>${money(p.price)} · ${stockAt(p,unit.id)} em estoque</small></span>
    <button type="button" class="btn" data-add="${html(p.id)}">+ Adicionar</button></div>`).join('') || '<p>Nenhum produto encontrado.</p>';
   updateCart();
  }
  function updateCart(){
   let count=0;
   for(const row of cart.children){
    const field=row.querySelector('input'), q=Number(field.value);
    row.querySelector('[data-step="-1"]').disabled=q<=1;
    row.querySelector('[data-step="1"]').disabled=q>=Number(field.max);
    count+=q;
    row.querySelector('small').textContent=money(q*Number(row.dataset.price));
   }
   form.querySelector('[data-count]').textContent='Carrinho · '+count+' un.';
   for(const btn of list.querySelectorAll('[data-add]')){
    const field=form.elements.namedItem('quantity-'+btn.dataset.add);
    btn.disabled=!!field && Number(field.value)>=Number(field.max);
   }
  }
  cats.onclick=e=>{
   const tile=e.target.closest('[data-cat]');
   if(tile){type.value=tile.dataset.cat;catalog();}
  };
  search.oninput=type.onchange=catalog;
  const quick=document.createElement('div');
  quick.className='quick-pay';
  quick.innerHTML=methods.map(m=>`<button type="button" class="btn" data-pay="${html(m)}" aria-pressed="false">${html(m)}</button>`).join('')+
   '<input type="hidden" name="singleMethod"><button type="button" class="btn split-pay" data-pay="" aria-pressed="false">Dividir pagamento</button>';
  const fields=methods.map((_,i)=>form.elements['payment'+i]);
  fields[0].closest('label').before(quick);
  const hint=checkout.querySelector('fieldset p.muted');
  function chooseMethod(method) {
   const split=method==='';
   const single=form.elements.singleMethod;
   single.disabled=split;
   single.value=method || '';
   for(const field of fields) {
    field.disabled=!split;
    field.closest('label').hidden=!split;
   }
   hint.hidden=!split;
   for(const btn of quick.querySelectorAll('[data-pay]')) btn.setAttribute('aria-pressed',String(btn.dataset.pay===method));
   form.dispatchEvent(new Event('input'));
  }
  quick.onclick=e=>{
   if(e.target.matches('[data-pay]')) chooseMethod(e.target.dataset.pay);
  };
  chooseMethod(null);
  search.onkeydown=e=>{if(e.key==='Enter') e.preventDefault();};
  list.onclick=e=>{
   const p=products.find(p=>p.id===e.target.dataset.add);
   if(!p)return;
   if(quantity(p)) quantity(p).stepUp();
   else cart.insertAdjacentHTML('beforeend',`<div class="sale-line" data-price="${p.price}">
    <span>${html(p.name)}<small></small></span>
    <div class="quantity-step"><button type="button" data-step="-1" aria-label="Diminuir quantidade">−</button>
    <input type="number" aria-label="Quantidade de ${html(p.name)}" name="quantity-${html(p.id)}" min="1" max="${stockAt(p,unit.id)}" required value="1"><button type="button" data-step="1" aria-label="Aumentar quantidade">+</button></div>
    <button type="button" class="btn">Remover</button></div>`);
   form.dispatchEvent(new Event('input'));
  };
  cart.onclick=e=>{
   if(!e.target.matches('button'))return;
   const row=e.target.closest('.sale-line');
   if(e.target.dataset.step) row.querySelector('input').stepUp(Number(e.target.dataset.step));
   else row.remove();
   form.dispatchEvent(new Event('input'));
  };
  catalog();
  trackPayment(form,gross,()=>methods,()=>{
   updateCart();
   const values=new FormData(form);
   const due=paymentAmounts(values,gross(values),methods).total;
   checkout.querySelector('.primary').textContent='Finalizar venda · '+money(due);
   checkout.querySelector('.primary').disabled=!cart.children.length;
   const visitor = form.elements.buyer?.value==='Visitante';
   form.elements.student.disabled = visitor;
   form.elements.student.closest('label').hidden = visitor;
   form.elements.visitor.disabled = !visitor;
   form.elements.visitor.closest('label').hidden = !visitor;
  });
 }

 function cancelSale(sale,finish) {
  dialog('Cancelar venda','<p>Confirme o cancelamento após receber os produtos de volta. As unidades retornam ao estoque.</p>','Cancelar venda',()=>{
   const state = load();
   const current = state.sales.find(item=>item.id===sale.id);
   if (current.cancelled) return 'Esta venda já foi cancelada.';
   for (const item of current.items) {
    const product = state.products.find(product=>product.id===item.id);
    product.stocks[current.unit] = stockAt(product,current.unit)+item.quantity;
   }
   current.cancelled = today();
   finish(state,'Venda cancelada e estoque atualizado.');
  });
 }

 function salesTable(sales,manage) {
  return table(['Data',...(manage?['Comprador']:['Unidade']),'Itens','Pagamento','Total','Situação',...(manage?['Ações']:[])],sales.map(sale=>[
   date(sale.date),manage?html(studentName(sale)):html(studioDirectory.units().find(unit=>unit.id===sale.unit)?.name || 'Unidade anterior'),
   sale.items.map(item=>`${item.quantity} × ${html(item.name)}`).join('<br>'),paymentLabel(sale),
   money(sale.total)+(sale.discount?`<br><small>Desconto ${money(sale.discount)} · ${html(sale.reason)}</small>`:''),
   sale.cancelled?'<span class="status open">Cancelada</span>':'<span class="status">Confirmada</span>',
   ...(manage?[sale.cancelled?'':button('sale-cancel','Cancelar venda',sale.id)]:[])
  ]));
 }

 function editModel(model,finish) {
  const classes = studioDirectory.classes();
  dialog(model?'Editar modelo de contrato':'Novo modelo de contrato',
   input('name','Nome do modelo',model?.name,'text','required maxlength="120"')+
   `<div class="commerce-fields">${select('type','Tipo de aula',choices(['Regular','Projeto']),model?.type)}
   ${input('weekly','Aulas por semana',model?.weekly ?? 1,'number','required min="1" max="99" step="1"')}
   ${input('months','Validade em meses',model?.months ?? 1,'number','required min="1" max="120" step="1"')}
   ${input('price','Valor total do período (R$)',model?model.price/100:'','number','required min="0" max="100000" step="0.01"')}
   ${input('installments','Máximo de parcelas no crédito',model?.installments ?? 1,'number','required min="1" max="24" step="1"')}</div>
   <fieldset><legend>Formas de pagamento</legend>${methods.map(method=>check('method',method,model?.methods.includes(method),method)).join('')}</fieldset>
   ${check('annual','Plano anual (12 meses, somente crédito parcelado)',model && isAnnual(model))}
   ${check('monthly','Gerar cobranças mensais em aberto',model?.monthly)}
   ${check('active','Ativo para venda',model?.active ?? true)}${check('online','Disponível no autoatendimento',model?.online)}
   ${check('renew','Renovação automática',model?.renew)}
   <fieldset><legend>Turmas elegíveis</legend><p class="muted">Sem seleção, o plano contempla todas as turmas do tipo escolhido.</p>
   <div class="commerce-classes">${classes.map(item=>check('class',item.name,model?.classes.includes(item.id),item.id)).join('')}</div></fieldset>
   <label>Cláusulas do contrato<textarea name="terms" required maxlength="8000" rows="10">${html(model?.terms)}</textarea></label>
   <p class="muted">O contrato do aluno inclui estas cláusulas e um resumo com vigência, valor e pagamento.</p>`,
   'Salvar modelo',data=>{
    const state = load();
    const name = data.get('name').trim(), terms = data.get('terms').trim();
    const paymentMethods = data.getAll('method'), eligible = data.getAll('class');
    const type = data.get('type');
    if (!name || !terms) return 'Informe o nome e o texto do contrato.';
    const annual = type==='Regular' && (data.has('annual') || Number(data.get('months'))===12);
    if (data.has('annual') && type!=='Regular') return 'O plano anual é para aulas regulares.';
    if (!annual && !paymentMethods.length) return 'Escolha pelo menos uma forma de pagamento.';
    if (eligible.some(classId=>classes.find(item=>item.id===classId)?.type!==(type==='Projeto'?'project':'regular'))) return 'Selecione apenas turmas do tipo escolhido.';
    const updated = {id:model?.id || id(),name,terms,type,classes:eligible,methods:annual?[credit]:paymentMethods,
     annual,monthly:!annual && data.has('monthly'),weekly:Number(data.get('weekly')),months:annual?12:Number(data.get('months')),price:cents(data.get('price')),
     installments:annual?12:paymentMethods.includes(credit)?Number(data.get('installments')):1,
     active:data.has('active'),online:data.has('online'),renew:data.has('renew')};
    state.models = model ? state.models.map(item=>item.id===model.id?updated:item) : [...state.models,updated];
    finish(state,'Modelo salvo.');
   });
 }

 function addMonths(start,months) {
  const [year,month,day] = start.split('-').map(Number);
  const end = new Date(year,month-1+months,1);
  const lastDay = new Date(end.getFullYear(),end.getMonth()+1,0).getDate();
  end.setDate(Math.min(day,lastDay));
  return end.toLocaleDateString('sv-SE');
 }

 function installmentsFor(item) {
  const creditAmount = item.parts.find(part=>part.method===credit)?.amount || 0;
  const monthly = item.model.monthly;
  const amount = monthly ? item.total : creditAmount;
  const count = monthly ? item.model.months : item.installments;
  if (!amount || (!monthly && count<2)) return [];
  const share = Math.floor(amount/count), extra = amount%count;
  return Array.from({length:count},(_,index)=>({
   due:addMonths(item.start,index),amount:share+(index<extra?1:0),
   status:monthly?'Pendente':item.status==='Pago'?'No cartão':'Aguardando pagamento'
  })).filter(charge=>charge.amount>0);
 }

 function manageCollection(contract,finish) {
  const charges = contract.charges || [];
  const pending = charges.filter(charge=>charge.status==='Pendente');
  const purchasePending = !contract.model.monthly && contract.status==='Pendente';
  const action = pending.length ? 'Registrar recebimento da parcela' : purchasePending?'Confirmar pagamento':'';
  dialog('Cobranças do contrato',`<p><strong>${html(contract.model.name)}</strong> · ${money(contract.total ?? contract.model.price)}</p>
   <p>${html(contract.channel || 'Presencial')} · ${contract.model.monthly?'Cobrança mensal':html(contract.status || 'Situação não registrada')}</p>
   ${charges.length?table(['Vencimento','Valor','Situação'],charges.map(charge=>[date(charge.due),money(charge.amount),html(charge.status)])):''}
   ${pending.length?select('due','Parcela',pending.map(charge=>({id:charge.due,name:date(charge.due)+' · '+money(charge.amount)}))):''}`,action,
   action?data=>{
    const state = load(), current = state.contracts.find(item=>item.id===contract.id);
    if (current.model.monthly) {
     const charge = current.charges.find(item=>item.due===data.get('due') && item.status==='Pendente');
     if (!charge) return 'Esta parcela já foi atualizada.';
     charge.status = 'Pago'; charge.paidAt=today();
    } else {
     current.status='Pago'; current.paidAt=today();
     for (const charge of current.charges) charge.status='No cartão';
    }
    if (current.model.monthly && current.charges.every(charge=>charge.status==='Pago')) current.status='Pago';
    finish(state,'Recebimento registrado na demonstração.');
   }:undefined);
 }

 function adjustProject(contract,finish) {
  const project = studioDirectory.classes().find(item=>item.id===contract.classId);
  const popup = dialog('Ajustar vigência do projeto',
   `<p>${html(project?.name || contract.model.name)}</p>`+
   input('start','Início',contract.start,'date')+input('end','Fim',contract.end,'date')+
   input('reason','Motivo da alteração','','text','required maxlength="150"')+
   (project?'<button type="button" class="btn" data-project-dates>Usar datas atuais da turma</button>':''),
   'Salvar datas',data=>{
    const state = load(), current = state.contracts.find(item=>item.id===contract.id);
    const start=data.get('start'), end=data.get('end'), reason=data.get('reason').trim();
    if (!start || !end || end<start || !reason) return 'Confira as datas e o motivo.';
    if (start===current.start && end===current.end) return 'Altere pelo menos uma das datas.';
    (current.dateChanges ??= []).push({start:current.start,end:current.end,nextStart:start,nextEnd:end,date:today(),reason});
    current.start=start;
    current.end=end;
    finish(state,'Vigência atualizada. As datas anteriores ficaram no histórico.');
   });
  if (project) popup.querySelector('[data-project-dates]').onclick = ()=>{
   const {elements} = popup.querySelector('form');
   elements.start.value=project.from;
   elements.end.value=project.until;
  };
 }

 function sendContract(contract,finish) {
  const student = studentDirectory.list().find(item=>item.id===contract.student);
  const guardian = studentDirectory.guardians().find(item=>item.id===student?.guardianId);
  dialog('Enviar contrato',`<p class="muted">Demonstração de envio por e-mail e WhatsApp.</p>`+
   input('email','E-mail',student?.email,'email','')+
   input('phone','WhatsApp',guardian?.phone || student?.phone,'tel','')+
   `<p class="muted">Preencha um ou os dois destinos e confira se pertencem a quem vai assinar.</p>`,
   'Simular envio',data=>{
    const email=data.get('email').trim(), phone=data.get('phone').trim();
    if (!email && !phone) return 'Informe um destinatário.';
    if (phone && !/^\d{10,15}$/.test(phone.replace(/\D/g,''))) return 'Confira o número de WhatsApp.';
    const state = load(), current = state.contracts.find(item=>item.id===contract.id);
    (current.deliveries ??= []).push({date:today(),email,phone});
    finish(state,'Simulação de envio registrada.');
   });
 }

 function chooseContract(finish,notify,studentId) {
  const models = load().models.filter(model=>model.active);
  if (!models.length) return dialog('Gerar contrato','<p>Cadastre um modelo ativo para continuar.</p>');
  dialog('Escolher modelo de contrato',select('model','Modelo',models),'Continuar',data=>{
   newContract(models.find(model=>model.id===data.get('model')),finish,notify,false,studentId);
  });
 }
 function newContract(model,finish,notify,online=false,studentId) {
  const students = studentDirectory.list();
  const guards = studentDirectory.guardians(students);
  const projects = studioDirectory.classes().filter(item=>item.type==='project' && (!model.classes.length || model.classes.includes(item.id)));
  const project = model.type==='Projeto', annual = isAnnual(model);
  const allowed = payableMethods(model,online);
  if (!allowed.length) return dialog('Gerar contrato','<p>Nenhuma forma de pagamento disponível neste canal.</p>');
  const popup = dialog(online?'Contratar plano':'Gerar contrato',select('unit','Unidade',studioDirectory.units())+
   `<p><strong>${html(model.name)}</strong> · ${money(model.price)}</p>`+
   select('student','Aluno',students,studentId)+input('signer','Nome de quem vai assinar')+
   (project?select('project','Turma do projeto',projects):'')+
   input('start','Início da vigência',today(),'date')+
   (project?input('end','Fim da vigência','','date'):'')+
   (online?'':select('channel','Canal de pagamento',choices(['Presencial','Online']),'Presencial'))+
   (model.renew?check('renew','Autorizar renovação automática (demonstração)')+'<p class="muted">Quando integrada, a recorrência dependerá da autorização e do cadastro do cartão na plataforma de pagamento.</p>':'')+
   paymentFields(allowed,{pending:!model.monthly,discount:!online,maxInstallments:annual?12:model.installments,minInstallments:annual?2:1}),
   'Gerar contrato',data=>{
    const state = load();
    const current = state.models.find(item=>item.id===model.id);
    const student = students.find(item=>item.id===data.get('student'));
    const signer = data.get('signer').trim();
    if (!current?.active || (online && !current.online)) return 'Este plano está indisponível para contratação.';
    if (!student || !signer) return 'Informe o aluno e quem vai assinar.';
    if (JSON.stringify(current)!==JSON.stringify(model)) return 'O modelo mudou. Abra uma nova contratação.';
    const channel = online?'Online':data.get('channel');
    const payment = readPayment(data,current.price,allowed);
    if (payment.error) return payment.error;
    if (channel==='Online' && payment.parts.some(part=>!payableMethods(current,true).includes(part.method))) return 'No canal online, use Pix ou cartão de crédito.';
    const creditPart = payment.parts.find(part=>part.method===credit);
    const installments = creditPart?Number(data.get('installments') || 1):1;
    if (annual && (!creditPart || installments<2 || installments>12)) return 'O plano anual exige pagamento parcelado no crédito.';
    const start = data.get('start');
    const end = project?data.get('end'):addMonths(start,annual?12:current.months);
    const classId = project?data.get('project'):null;
    if (!start || !end || end<start || (project && !projects.some(item=>item.id===classId))) return 'Confira a turma e as datas de vigência.';
    const contract = {id:id(),unit:data.get("unit"),paidAt:payment.status==="Pago"?today():null,model:structuredClone(current),student:student.id,studentName:student.name,
     signer,installments,start,end,classId,channel,renew:current.renew && data.has('renew'),...payment};
    if (current.monthly && contract.total>0) contract.status='Pendente';
    contract.charges = installmentsFor(contract);
    state.contracts.unshift(contract);
    finish(state,'Contrato gerado.');
    popup.addEventListener('close',()=>copyLink('assinar',contract.id,notify),{once:true});
   });
  const form = popup.querySelector('form');
  form.elements.student.onchange = ()=>{
   const student = students.find(item=>item.id===form.elements.student.value);
   form.elements.signer.value = guards.find(item=>item.id===student?.guardianId)?.name || student?.name || '';
  };
  if (studentId) form.elements.student.onchange();
  if (project) form.elements.project.onchange = ()=>{
   const item = projects.find(entry=>entry.id===form.elements.project.value);
   form.elements.start.value = item?.from || '';
   form.elements.end.value = item?.until || '';
  };
  trackPayment(form,()=>model.price,()=>allowed);
 }

 function contractBody(item,internal=true) {
  const model = item.model;
  return `<p><strong>${html(model.name)}</strong></p><p>Aluno ${html(item.studentName)} · Assinante ${html(item.signer)}</p>
   <p>${html(model.type)} · ${model.weekly} aula(s) por semana · ${date(item.start)} até o vencimento em ${date(item.end)}</p>
   <p>${money(item.total ?? model.price)}${item.discount?` · Desconto de ${money(item.discount)} sobre ${money(item.base)}`:''}
    · ${item.installments>1?`Crédito em ${item.installments} parcelas · `:''}Renovação automática ${(item.renew ?? model.renew)?'autorizada':'desativada'}</p>
   <p>${paymentLabel(item)}</p>
   <p class="commerce-terms">${html(model.terms)}</p><p><strong>${contractStatus(item)}</strong></p>
   ${item.dateChanges?.length?'<h3>Histórico de vigência</h3>'+item.dateChanges.map(change=>`<p>${date(change.start)} a ${date(change.end)} → ${date(change.nextStart)} a ${date(change.nextEnd)} · ${html(change.reason)}</p>`).join(''):''}
   ${internal && item.deliveries?.length?`<p><strong>Envios simulados</strong></p>${item.deliveries.map(send=>`<p>${date(send.date)} · ${[send.email,send.phone].filter(Boolean).map(html).join(' · ')}</p>`).join('')}`:''}`;
 }

 function contractsTable(contracts,manage) {
  return table([...(manage?['Aluno']:[]),'Plano','Vencimento','Situação','Ações'],contracts.map(item=>[
   ...(manage?[html(studentName(item))]:[]),html(item.model.name),date(item.end),contractStatus(item),contractActions(item)
  ]));
 }

 function dailySales(sales,value) {
  const daySales = sales.filter(sale=>sale.date===value);
  const confirmed = daySales.filter(sale=>!sale.cancelled);
  const items = new Map();
  let revenue = 0, cost = 0, units = 0;
  for (const sale of confirmed) {
   revenue += sale.total;
   for (const item of sale.items) {
    const subtotal = items.get(item.id) || {name:item.name,quantity:0,total:0};
    subtotal.quantity += item.quantity;
    subtotal.total += item.price*item.quantity;
    items.set(item.id,subtotal);
    units += item.quantity;
    cost += item.cost*item.quantity;
   }
  }
  const totals = [['Vendas confirmadas',confirmed.length],['Unidades vendidas',units],
   ['Total vendido',money(revenue)],['Custo dos itens vendidos',money(cost)]];
  const summary = totals.map(([label,total])=>`<div><span>${label}</span><strong>${total}</strong></div>`).join('');
  return `<div class="commerce-day-totals">${summary}</div>
   <h3>Produtos vendidos</h3>${items.size?table(['Produto','Unidades vendidas','Subtotal sem descontos'],[...items.values()]
    .sort((a,b)=>b.quantity-a.quantity || a.name.localeCompare(b.name,'pt-BR'))
    .map(item=>[html(item.name),item.quantity,money(item.total)])):'<p class="empty">Nenhum produto vendido nesta data.</p>'}
   ${daySales.length?'<h3>Movimentações do dia</h3>'+salesTable(daySales,demoAccess.management()):''}`;
 }

 function render(root,route,notify,refresh,pageIcon) {
  const state = load();
  const [,flow,itemId] = location.hash.slice(1).split('/');
  const finish = (next,message)=>{store(next);refresh();notify(message);};
  const heading = (title,subtitle,action='')=>`<div class="title"><div><h1 class="page-title">${uiIcon(pageIcon)}${title}</h1><p>${subtitle}</p></div>${action}</div>`;
  if (route==='balanco') return balance.render(root,{load,finish,heading,button,section,table,select,options,input,dialog,money,html,date,today,id,cents,isAnnual,studentName,rows});
  if (route==='produtos') {
   const unit = activeUnit();
   const currentDate = today();
   const value = salesDate || currentDate;
   const stock = flow==='estoque';
   root.innerHTML = heading('Vendas e estoque','',stock?(demoAccess.management()?button('product-new','Novo produto','',true):''):button('sale-new','Registrar venda','',true))+
    sectionLinks([['#produtos','Vendas'],['#produtos/estoque','Estoque']],stock?1:0)+
    `<div class="section-tools"><label>Unidade <select data-sales-unit>${options(studioDirectory.units(),unit?.id)}</select></label></div>`+
    (stock ? section('Estoque',
    table(['Produto','Venda','Custo','Em estoque','Situação','Ações'],state.products.map(item=>[
     html(item.name)+"<br><small>"+html(item.category)+"</small>",money(item.price),money(item.cost),stockAt(item,unit?.id),productStatus(item,stockAt(item,unit?.id)),
     (demoAccess.management()?button('product-edit','Editar',item.id)+' ':'')+(unit?button('product-stock','Ajustar estoque',item.id):'')
    ]))) : section('Vendas do dia',`<p class="muted">Demonstração com vendas de exemplo.</p><div class="section-tools"><label>Data da venda <input data-sales-date type="date" value="${html(value)}" max="${currentDate}"></label>
     ${button('sales-today','Hoje')}</div>`+(unit?dailySales(state.sales.filter(sale=>sale.unit===unit.id),value):'<p>Cadastre uma unidade para registrar vendas.</p>')));
   const dateInput=root.querySelector('[data-sales-date]');
   if (dateInput) dateInput.onchange=()=>{
    salesDate=dateInput.validity.valid?dateInput.value:'';
    refresh();
    root.querySelector('[data-sales-date]').focus();
   };
   root.querySelector('[data-sales-unit]').onchange = event=>{
    salesUnit = event.target.value;
    refresh();
    root.querySelector('[data-sales-unit]').focus();
   };
  } else if (flow==='assinar') {
   const item = state.contracts.find(entry=>entry.id===itemId);
   root.innerHTML = heading('Assinatura de contrato','Demonstração de assinatura no navegador.')+
    (item?section('Contrato do aluno',contractBody(item,false)+(item.signed?'':`<form data-signature>
     ${check('agree','Li e concordo com as condições deste contrato.')}
     <button class="btn primary">Assinar contrato</button><p class="commerce-error" role="alert" hidden></p></form>`)):
     section('Contrato indisponível','<p>Abra o link no navegador em que o contrato foi gerado.</p>'));
   const form = root.querySelector('[data-signature]');
   if (form) form.onsubmit = event=>{
    event.preventDefault();
    const error = form.querySelector('[role="alert"]');
    if (!form.elements.agree.checked) {error.hidden=false;error.textContent='Confirme a leitura e a concordância.';return;}
    const latest = load(), contract = latest.contracts.find(entry=>entry.id===itemId);
    if (!contract) {refresh();return;}
    contract.signed ||= new Date().toISOString();
    try { finish(latest,'Assinatura registrada na demonstração.'); }
    catch {error.hidden=false;error.textContent='Não foi possível registrar a assinatura.';}
   };
  } else if (flow==='comprar') {
   const model = state.models.find(item=>item.id===itemId && item.active && item.online);
   const available = model && payableMethods(model,true).length;
   root.innerHTML = heading('Contratação online','Demonstração de autoatendimento para alunos cadastrados.')+
    (model?section(html(model.name),`<p>${money(model.price)} · ${model.weekly} aula(s) por semana · ${model.months} mês(es)</p>
     <p class="commerce-terms">${html(model.terms)}</p>${available?button('online-new','Contratar',model.id,true):'<p>Este plano não tem Pix ou crédito disponível para contratação online.</p>'}`):
     section('Plano indisponível','<p>Este modelo não está disponível para contratação online.</p>'));
  } else {
   const models = flow==='modelos';
   root.innerHTML = heading('Contratos','',models?button('model-new','Novo modelo','',true):button('choose-contract','Gerar contrato','',true))+
    sectionLinks([['#contratos','Contratos de alunos'],['#contratos/modelos','Modelos']],models?1:0)+
    (models?
    section('Modelos de contrato',table(['Modelo','Tipo','Frequência','Validade','Valor','Venda','Ações'],state.models.map(model=>[
     html(model.name),html(model.type),`${model.weekly} / semana`,`${model.months} mês(es)`,money(model.price),
     model.active?(model.online?'Recepção e online':'Recepção'):'Inativo',
     button('model-preview','Ver cláusulas',model.id)+' '+button('model-edit','Editar',model.id)+' '+(model.active?button('contract-new','Gerar contrato',model.id):'')+
      ' '+(model.active && model.online?button('sale-link','Copiar link de venda',model.id):'')
    ]))) : section('Contratos de alunos',`<div class="section-tools">
     <label>Buscar aluno <input type="search" data-contract-name></label><label>Modelo <select data-model-filter><option value="">Todos</option>${options(state.models,modelFilter)}</select></label>
     <label>Situação <select data-status-filter><option value="">Todas</option>${options(choices(['Aguardando assinatura','A iniciar','Ativo','Encerrado']),statusFilter)}</select></label>
     </div><div data-contract-list></div>`));
   const modelSelect = root.querySelector('[data-model-filter]');
   const statusSelect = root.querySelector('[data-status-filter]');
   const list = root.querySelector('[data-contract-list]');
   const query = root.querySelector('[data-contract-name]');
   function filterContracts() {
    modelFilter = modelSelect.value;
    statusFilter = statusSelect.value;
    list.innerHTML = contractsTable(state.contracts.filter(item=>
     normalize(item.studentName || '').includes(normalize(query.value)) && (!modelFilter || item.model.id===modelFilter) && (!statusFilter || contractStatus(item)===statusFilter)),true);
   }
   if (query) {
    query.oninput = modelSelect.onchange = statusSelect.onchange = filterContracts;
    filterContracts();
   }
  }
  for (const area of root.children) area.addEventListener('click',event=>{
   const control = event.target.closest('[data-commerce]');
   if (!control) return;
   const {commerce:action,item} = control.dataset;
   const product = state.products.find(entry=>entry.id===item);
   const model = state.models.find(entry=>entry.id===item);
   const contract = state.contracts.find(entry=>entry.id===item);
   if (action==='product-new' || action==='product-edit') editProduct(product,finish);
   if (action==='product-stock') replenish(product,finish);
   if (action==='choose-contract') chooseContract(finish,notify);
   if (action==='sales-today') { salesDate=''; refresh(); root.querySelector('[data-sales-date]').focus(); }
   if (action==='sale-new') newSale((next,message)=>{salesDate='';finish(next,message);});
   if (action==='sale-cancel') cancelSale(state.sales.find(entry=>entry.id===item),finish);
   if (action==='model-new' || action==='model-edit') editModel(model,finish);
   if (action==='model-preview') dialog('Cláusulas do modelo',`<p><strong>${html(model.name)}</strong></p><div class="commerce-terms">${html(model.terms)}</div>`);
   if (action==='contract-new' || action==='online-new') newContract(model,finish,notify,action==='online-new');
   if (action==='sale-link') copyLink('comprar',model.id,notify);
   if (action==='signature-link') copyLink('assinar',contract.id,notify);
   if (action==='contract-view') dialog('Contrato do aluno',contractBody(contract));
   if (action==='collection') manageCollection(contract,finish);
   if (action==='project-dates') adjustProject(contract,finish);
   if (action==='send-contract') sendContract(contract,finish);
  });
 }

 function renderStudent(root,student,notify,refresh,refreshMenu,tab) {
  const state = load();
  const finish = (next,message)=>{store(next);refresh();refreshMenu();notify(message);};
  const contracts = state.contracts.filter(item=>item.student===student.id);
  root.innerHTML = tab==='planos' ? `<div class="section-tools"><h2>Contratos</h2>${button('choose-contract','Gerar contrato')}</div>${contractsTable(contracts,false)}` : `<div class="section-tools"><h2>Compras de produtos</h2>${demoAccess.allows('produtos')?button('sale-new','Registrar venda'):''}</div>
   ${salesTable(state.sales.filter(item=>item.student===student.id),false)}`;
  for (const control of root.querySelectorAll('[data-commerce]')) control.onclick = ()=>{
   const {commerce:action,item} = control.dataset;
   const contract = contracts.find(entry=>entry.id===item);
   if (action==='choose-contract') chooseContract(finish,notify,student.id);
   if (action==='sale-new') newSale(finish,student.id);
   if (action==='signature-link') copyLink('assinar',item,notify);
   if (action==='contract-view') dialog('Contrato do aluno',contractBody(contract));
   if (action==='collection') manageCollection(contract,finish);
   if (action==='project-dates') adjustProject(contract,finish);
   if (action==='send-contract') sendContract(contract,finish);
  };
 }

 function planPayment(plan,savePayment) {
  const annual = plan.type==='annual';
  const allowed = annual?[credit]:methods;
  const popup = dialog('Registrar pagamento do plano',select('unit','Unidade',studioDirectory.units())+`<p>${html(plan.name)} · ${money(plan.price)}</p>`+
   paymentFields(allowed,{maxInstallments:annual?12:1,minInstallments:annual?2:1}),'Registrar pagamento',data=>{
    const payment = readPayment(data,plan.price,allowed);
    if (payment.error) return payment.error;
    const installments = Number(data.get('installments') || 1);
    if (annual && (!payment.parts.length || installments<2 || installments>12)) return 'O plano anual exige pagamento parcelado no crédito.';
    return savePayment({...payment,installments,unit:data.get("unit"),paidAt:today()});
   });
  trackPayment(popup.querySelector('form'),()=>plan.price,()=>allowed);
 }

 function renderPortal(root,student,notify,refresh) {
  const contracts = load().contracts.filter(item=>item.student===student && item.signed);
  if (!contracts.length) {root.hidden=true;return;}
  root.innerHTML = '<h2>Cobranças dos contratos</h2>'+contracts.map(item=>`<h3>${html(item.model.name)}</h3>`+
   (item.charges?.length?table(['Vencimento','Valor','Situação','Ações'],item.charges.map(charge=>[
    date(charge.due),money(charge.amount),html(charge.status),charge.status==='Pendente' && payableMethods(item.model,true).length?
     `<button type="button" class="btn" data-pay-contract="${html(item.id)}" data-due="${html(charge.due)}">Simular pagamento</button>`:''
   ])):`<p>${money(item.total ?? item.model.price)} · ${html(item.status || 'Consulte a recepção')}</p>`)+
   (!item.model.monthly && item.status==='Pendente' && item.channel==='Online'?
    `<button type="button" class="btn" data-pay-contract="${html(item.id)}">Simular pagamento do contrato</button>`:'')).join('');
  for (const control of root.querySelectorAll('[data-pay-contract]')) control.onclick = ()=>{
   const item = contracts.find(entry=>entry.id===control.dataset.payContract);
   const allowed = payableMethods(item.model,true);
   const selected = item.charges.find(charge=>charge.due===control.dataset.due);
   if (!selected) {
    dialog('Simular pagamento do contrato',`<p>${money(item.total)} · ${paymentLabel(item)}${item.installments>1?` · ${item.installments} parcelas no crédito`:''}</p>`,
     'Confirmar simulação',()=>{
      const state=load(), current=state.contracts.find(entry=>entry.id===item.id && entry.student===student);
      if (current?.status!=='Pendente') return 'Este pagamento já foi atualizado.';
      current.status='Pago'; current.paidAt=today();
      for (const charge of current.charges) charge.status='No cartão';
      store(state);refresh();notify('Pagamento simulado.');
     });
    return;
   }
   const popup = dialog('Simular pagamento da parcela',`<p>Vencimento ${date(selected.due)} · ${money(selected.amount)}</p>`+
    paymentFields(allowed,{discount:false}),'Confirmar simulação',data=>{
     const state = load(), current = state.contracts.find(entry=>entry.id===item.id && entry.student===student);
     const charge = current?.charges.find(entry=>entry.due===selected.due && entry.status==='Pendente');
     if (!charge) return 'Esta parcela já foi atualizada.';
     const payment = readPayment(data,charge.amount,allowed);
     if (payment.error) return payment.error;
     charge.status='Pago'; charge.paidAt=today();
     charge.parts=payment.parts;
     if (current.charges.every(entry=>entry.status==='Pago')) current.status='Pago';
     store(state);refresh();notify('Pagamento simulado.');
    });
   trackPayment(popup.querySelector('form'),()=>selected.amount,()=>allowed);
  };
 }

 function agendaSale(unitId,notify) {
  const unit=studioDirectory.units().find(item=>item.id===unitId);
  newSale((state,message)=>{store(state);renderNav();notify(message);},null,unit);
 }
 return {agendaSale,alerts,render,renderStudent,renderPortal,planPayment,paymentLabel};
})();
