'use strict';

const staffDirectory = (() => {
 const key = demoData.key('kpopk-staff-v1');
 const roles = ['Consultoria','Recepção','Gerência','Proprietária(o)','Estágio','Administração','Outra'];
 const examples = [
  ['demo-staff-bia','Beatriz Lima','Consultoria'],
  ['demo-staff-edu','Eduardo Reis','Gerência'],
  ['demo-staff-ana','Ana Campos','Proprietária(o)'],
  ['demo-staff-rita','Rita Nunes','Recepção'],
  ['demo-staff-lara','Lara Dias','Administração'],
  ['demo-staff-lu','Luiza Alves','Estágio']
 ].map(([id,name,role])=>({id,name,role,active:true,email:''}));

 function list() {
  const saved=localStorage.getItem(key);
  const stored=saved ? JSON.parse(saved) : [];
  const records=[...stored,...examples.filter(example=>!stored.some(member=>member.id===example.id))];
  return [...records].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
 }

 function options(records,selected='',includeInactive=false) {
  return records.filter(member=>member.active || includeInactive || member.id===selected).map(member=>
   `<option value="${clean(member.id)}"${member.id===selected?' selected':''}>${clean(member.name)} · ${clean(member.role)}${member.active?'':' (inativo)'}</option>`).join('');
 }

 function render(root,notify) {
  root.innerHTML=`<div class="students"><div class="student-heading"><h1 class="page-title">${uiIcon('users')}Equipe</h1>
   <button class="btn primary" data-new>Novo integrante</button></div><section class="student-card">
   <div class="student-filters"><label>Buscar por nome ou função<input type="search" data-query></label>
   <label>Situação<select data-status><option>Ativos</option><option>Inativos</option><option>Todos</option></select></label></div>
   <ul class="student-history" data-members></ul></section></div>`;
  const query=root.querySelector('[data-query]'),status=root.querySelector('[data-status]');
  const members=root.querySelector('[data-members]');
  function refresh() {
   const records=list().filter(member=>(status.value==='Todos' || member.active===(status.value==='Ativos')) &&
    normalize(member.name+' '+member.role).includes(normalize(query.value.trim())));
   members.innerHTML=records.map(member=>`<li><div><strong>${clean(member.name)}</strong>
    <small>${clean(member.role)} · ${member.active?'Ativo':'Inativo'}${member.email?' · '+clean(member.email):''}</small></div>
    <button class="btn" data-edit="${clean(member.id)}">Editar</button></li>`).join('') || '<li>Nenhum integrante encontrado.</li>';
  }
  function editor(member) {
   const dialog=document.createElement('dialog');
   dialog.className='commerce-dialog';
   dialog.setAttribute('aria-label',member?'Editar integrante':'Novo integrante');
   dialog.innerHTML=`<h2>${member?'Editar integrante':'Novo integrante'}</h2><form><label>Nome *<input name="name" maxlength="150" required value="${clean(member?.name || '')}"></label>
    <label>Função *<select name="role" required><option value="">Selecione</option>${roles.map(role=>`<option${role===member?.role?' selected':''}>${role}</option>`).join('')}</select></label>
    <label>E-mail<input type="email" name="email" maxlength="150" value="${clean(member?.email || '')}"></label>
    <label>Situação<select name="active"><option value="yes">Ativo</option><option value="no"${member?.active===false?' selected':''}>Inativo</option></select></label>
    <div class="dialog-actions"><button class="btn" type="button">Cancelar</button><button class="btn primary">Salvar integrante</button></div></form>`;
   document.body.append(dialog);
   dialog.querySelector('[type=button]').onclick=()=>dialog.close();
   dialog.onclose=()=>dialog.remove();
   dialog.querySelector('form').onsubmit=event=>{
    event.preventDefault();
    const fields=event.currentTarget.elements;
    const name=fields.namedItem('name').value.trim();
    if (!name) return notify('Informe o nome do integrante.');
    const record={id:member?.id || crypto.randomUUID(),name,role:fields.role.value,email:fields.email.value.trim(),active:fields.active.value==='yes'};
    const records=list();
    const updated=member?records.map(item=>item.id===member.id?record:item):[...records,record];
    try { localStorage.setItem(key,JSON.stringify(updated)); }
    catch { return notify('Não foi possível salvar a equipe neste navegador.'); }
    dialog.close();
    refresh();
    notify('Integrante salvo.');
   };
   dialog.showModal();
  }
  query.oninput=status.onchange=refresh;
  root.querySelector('[data-new]').onclick=()=>editor();
  members.onclick=event=>{
   const edit=event.target.closest('[data-edit]');
   if (edit) editor(list().find(member=>member.id===edit.dataset.edit));
  };
  refresh();
 }
 return {list,options,render};
})();
