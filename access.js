'use strict';

const demoAccess = (() => {
 const roles = {
  owner:['Proprietária','Proprietária(o)','agenda','*'],
  consultant:['Consultor(a)','Consultoria','atendimento','atendimento alunos contratos'],
  student:['Aluno(a)',null,'area-do-aluno','area-do-aluno'],
  guardian:['Responsável',null,'area-do-aluno','area-do-aluno']
 };

 let session=null;
 function people(role) {
  if (role==='guardian' || role==='student') return studentPortal.profiles().filter(p=>p.role===(role==='guardian'?'Responsável':'Aluno(a)'));
  return staffDirectory.list().filter(p=>p.active && p.role===roles[role][1]);
 }
 function select(role,id) {
  if (!Object.hasOwn(roles,role)) return null;
  const person=people(role).find(p=>p.id===id);
  return person?{role,id,name:person.name}:null;
 }
 const management=()=>session?.role==='owner';
 function allows(path) {
  if (!session) return false;
  const [page,sub]=path.replace(/^#/,'').split('/');
  const grants=roles[session.role][3];
  if (grants!=='*' && !grants.split(' ').includes(page)) return false;

  if (page==='contratos' && sub==='modelos') return management();
  if (page==='produtos' && sub==='estoque') return management();
  return true;
 }
 function login(done) {
  const form=document.querySelector('#login-form');
  const role=form.elements.namedItem('role'),person=form.elements.person;
  form.reset();
  function update() {
   const list=role.value?people(role.value):[];
   person.replaceChildren(...(list.length?list.map(p=>new Option(p.name,p.id)):[new Option(role.value?'Nenhuma conta ativa neste perfil':'Escolha um perfil','')]));
   person.disabled=!list.length;
   for (const button of form.querySelectorAll('button[type=submit]')) button.disabled=!list.length;
  }
  form.querySelectorAll('[name=role]').forEach(choice=>choice.onchange=update);
  update();
  form.onsubmit=event=>{
   event.preventDefault();
   session=select(role.value,person.value);
   if (!session) {update();return;}

   done();
   if (event.submitter?.value==='google') notify('Login com Google simulado.');
  };
 }
 function logout() {
  session=null;

  location.replace(location.pathname+location.search+'#login');
  location.reload();
 }
 return {get user(){return session;},get label(){return roles[session.role][0];},get home(){return roles[session.role][2];},management,allows,login,logout};
})();
