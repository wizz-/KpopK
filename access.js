'use strict';

const demoAccess = (() => {
 const roles = {
  owner:['Proprietário(a)','Proprietária(o)','agenda','*'],
  manager:['Gerente','Gerência','agenda','*'],
  admin:['Administrativo','Administração','dashboard','dashboard financeiro administrativo orcamento dre caixa custos pagar receber aprovacoes relatorios cadastros descontos'],
  consultant:['Consultor(a)','Consultoria','atendimento','atendimento alunos contratos'],
  reception:['Recepcionista','Recepção','agenda','agenda alunos atendimento produtos contratos grade'],
  intern:['Estagiário(a)','Estágio','atendimento','atendimento alunos'],
  teacher:['Professor(a)',null,'minhas-aulas','minhas-aulas'],
  student:['Aluno(a)',null,'area-do-aluno','area-do-aluno'],
  guardian:['Responsável',null,'area-do-aluno','area-do-aluno']
 };
 const key=demoData.key('kpopk-demo-session');
 let session=null;
 function people(role) {
  if (role==='teacher') return studioDirectory.teachers();
  if (role==='guardian' || role==='student') return studentPortal.profiles().filter(p=>p.role===(role==='guardian'?'Responsável':'Aluno(a)'));
  return staffDirectory.list().filter(p=>p.active && p.role===roles[role][1]);
 }
 function select(role,id) {
  if (!Object.hasOwn(roles,role)) return null;
  const person=people(role).find(p=>p.id===id);
  return person?{role,id,name:person.name}:null;
 }
 try {
  const saved=JSON.parse(sessionStorage.getItem(key));
  if (saved) session=select(saved.role,saved.id);
 } catch {}
 const management=()=>['owner','manager'].includes(session?.role);
 function allows(path) {
  if (!session) return false;
  const [page,sub]=path.replace(/^#/,'').split('/');
  const grants=roles[session.role][3];
  if (grants!=='*' && !grants.split(' ').includes(page)) return false;
  if (page==='descontos' && session.role==='manager') return false;
  if (page==='contratos' && sub==='modelos') return management();
  if (page==='produtos' && sub==='estoque') return management();
  if (page==='alunos' && path.split('/')[2]==='planos') return session.role!=='intern';
  return true;
 }
 function login(done) {
  const form=document.querySelector('#login-form');
  const role=form.elements.role,person=form.elements.person;
  if (!role.options.length) role.replaceChildren(new Option('Selecione seu perfil',''),...Object.entries(roles).map(([id,r])=>new Option(r[0],id)));
  function update() {
   const list=role.value?people(role.value):[];
   person.replaceChildren(...(list.length?list.map(p=>new Option(p.name,p.id)):[new Option(role.value?'Nenhuma conta ativa neste perfil':'Escolha um perfil','')]));
   person.disabled=!list.length;
   for (const button of form.querySelectorAll('button[type=submit]')) button.disabled=!list.length;
  }
  role.onchange=update;
  update();
  form.onsubmit=event=>{
   event.preventDefault();
   session=select(role.value,person.value);
   if (!session) {update();return;}
   try {sessionStorage.setItem(key,JSON.stringify({role:session.role,id:session.id}));} catch {}
   done();
   if (event.submitter?.value==='google') notify('Login com Google simulado.');
  };
 }
 function logout() {
  session=null;
  try {sessionStorage.removeItem(key);} catch {}
  location.replace(location.pathname+location.search+'#login');
  location.reload();
 }
 return {get user(){return session;},get label(){return roles[session.role][0];},get home(){return roles[session.role][2];},management,allows,login,logout};
})();
