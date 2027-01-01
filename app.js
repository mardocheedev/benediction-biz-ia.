import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
let supabase=null,session=null,entering=false,editingClientId=null,editingSaleId=null,editingExpenseId=null,clientsCache=[];
const $=id=>document.getElementById(id),show=(id,on)=>$(id).classList.toggle('hidden',!on),msg=(id,t)=>$(id).textContent=t;
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const money=(n,c)=>c==='USD'?'$'+Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:2})+' FC';
const DEFAULT_SUPABASE_URL='https://cckorufozyrjcceejrpb.supabase.co';
const DEFAULT_SUPABASE_KEY='sb_publishable_uQmCgJtkwN6rLSstBQWJNA_4zQOgSPC';
function setConfigFields(){$('url').value=DEFAULT_SUPABASE_URL;$('key').value=DEFAULT_SUPABASE_KEY;localStorage.setItem('bbia_url',DEFAULT_SUPABASE_URL);localStorage.setItem('bbia_key',DEFAULT_SUPABASE_KEY)}
async function init(){setConfigFields();const u=$('url').value.trim(),k=$('key').value.trim();if(!u||!k){show('setup',true);show('auth',false);show('dashboard',false);return}try{supabase=createClient(u,k);show('setup',false);show('landing',true);show('auth',false);supabase.auth.onAuthStateChange((event,s)=>{session=s;if(event==='PASSWORD_RECOVERY'){show('dashboard',false);show('landing',false);show('auth',true);show('recovery',true);msg('authmsg','Lien de réinitialisation validé. Choisissez votre nouveau mot de passe.')}else if(event==='SIGNED_IN'&&s){show('recovery',false);setTimeout(()=>{void enter()},0)}else if(event==='SIGNED_OUT'||(event==='INITIAL_SESSION'&&!s)){show('dashboard',false);show('landing',true);show('auth',false);show('recovery',false)}});const {data,error}=await supabase.auth.getSession();if(error)throw error;session=data.session;if(session){if(new URLSearchParams(location.hash.slice(1)).get('type')==='recovery'){show('landing',false);show('auth',true);show('dashboard',false);show('recovery',true);msg('authmsg','Lien de réinitialisation ouvert. Choisissez votre nouveau mot de passe.')}else await enter()}}catch(e){show('setup',true);msg('setupmsg','Erreur : '+e.message)}}
function openAuth(mode){show('landing',false);show('auth',true);show('dashboard',false);show('recovery',false);$('auth').scrollIntoView({behavior:'smooth',block:'start'});$('email').focus()}
$('landingSignup').onclick=()=>openAuth('signup');
$('landingLogin').onclick=()=>openAuth('login');
$('connect').onclick=async()=>{const u=$('url').value.trim().replace(/\/$/,''),k=$('key').value.trim();if(!u||!k){msg('setupmsg','Veuillez remplir les deux champs.');return}localStorage.setItem('bbia_url',u);localStorage.setItem('bbia_key',k);await init()};
$('clearconfig').onclick=()=>{localStorage.removeItem('bbia_url');localStorage.removeItem('bbia_key');setConfigFields();msg('setupmsg','Configuration effacée.')};
$('signup').onclick=async()=>{msg('authmsg','');const email=$('email').value.trim(),password=$('password').value;if(!email||!$('email').checkValidity()){msg('authmsg','Veuillez saisir une adresse e-mail valide.');return}if(!password||password.length<6){msg('authmsg','Le mot de passe doit contenir au moins 6 caractères.');return}const button=$('signup'),oldText=button.textContent;button.disabled=true;button.textContent='Création en cours…';try{const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:'https://mardocheedev.github.io/benediction-biz-ia./'}});if(error){msg('authmsg','Inscription impossible : '+error.message);return}if(data.session){msg('authmsg','Compte créé et connecté.');return}msg('authmsg','Demande d’inscription reçue. Si la confirmation par e-mail est activée, ouvrez le message reçu pour confirmer votre adresse. Si rien n’arrive, vérifiez les spams puis utilisez « Renvoyer l’e-mail de confirmation ».');}catch(e){msg('authmsg','Erreur inattendue pendant l’inscription : '+e.message)}finally{button.disabled=false;button.textContent=oldText}};
$('resend').onclick=async()=>{msg('authmsg','');const email=$('email').value.trim();if(!email||!$('email').checkValidity()){msg('authmsg','Saisissez une adresse e-mail valide avant de demander le renvoi.');return}const button=$('resend'),oldText=button.textContent;button.disabled=true;button.textContent='Envoi en cours…';try{const {error}=await supabase.auth.resend({type:'signup',email,options:{emailRedirectTo:'https://mardocheedev.github.io/benediction-biz-ia./'}});msg('authmsg',error?'Renvoi non effectué : '+error.message:'Demande transmise à Supabase. Cela ne garantit pas la livraison du message : vérifiez la boîte de réception, les spams et les onglets Promotions. Respectez le délai avant une nouvelle demande.')}catch(e){msg('authmsg','Erreur inattendue pendant le renvoi : '+e.message)}finally{button.disabled=false;button.textContent=oldText}};
$('login').onclick=async()=>{msg('authmsg','');const {data,error}=await supabase.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});msg('authmsg',error?error.message:'Connexion réussie.');};
$('forgot').onclick=async()=>{msg('authmsg','');const email=$('email').value.trim();if(!email){msg('authmsg','Saisissez votre adresse e-mail pour recevoir le lien de réinitialisation.');return}const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:'https://mardocheedev.github.io/benediction-biz-ia./'});msg('authmsg',error?'Erreur : '+error.message:'Si un compte correspondant existe, un e-mail de réinitialisation sera envoyé. Vérifiez aussi les spams.')};
document.querySelectorAll('[data-toggle-password]').forEach(button=>{button.onclick=()=>{const field=$(button.dataset.togglePassword);const visible=field.type==='password';field.type=visible?'text':'password';button.textContent=visible?'Masquer':'Afficher';button.setAttribute('aria-label',visible?'Masquer le mot de passe':'Afficher le mot de passe')}});
$('savepassword').onclick=async()=>{msg('recoverymsg','');const p=$('newpassword').value,confirmP=$('confirmnewpassword').value;if(p.length<6){msg('recoverymsg','Le nouveau mot de passe doit contenir au moins 6 caractères.');return}if(p!==confirmP){msg('recoverymsg','Les deux mots de passe ne correspondent pas.');return}const {error}=await supabase.auth.updateUser({password:p});if(error){msg('recoverymsg','Erreur : '+error.message);return}msg('recoverymsg','Mot de passe modifié avec succès. Vous pouvez maintenant vous connecter.');$('password').value=p;$('newpassword').value='';$('confirmnewpassword').value='';show('recovery',false);await supabase.auth.signOut();session=null;show('dashboard',false);show('auth',false);show('landing',true)};
$('logout').onclick=async()=>{await supabase.auth.signOut();session=null;show('dashboard',false);show('auth',true)};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.panel').forEach(x=>x.classList.toggle('active',x.id===b.dataset.tab))});
$('openBackup').onclick=()=>{const tab=document.querySelector('[data-tab="backup"]');tab.click()};
async function enter(){if(!session||entering)return;entering=true;try{show('landing',false);show('auth',false);show('dashboard',true);msg('welcome','Connecté : '+session.user.email);$('sdate').value=today();$('edate').value=today();await loadSubscription();await loadAdminPanel();await loadClients();await Promise.all([loadSales(),loadExpenses()]);await refreshDashboard()}finally{entering=false}}

async function loadAdminPanel(){
 const panel=$('adminPanel'),list=$('adminRequests');
 show('adminPanel',false);
 try{
  const {data,error}=await supabase.rpc('admin_list_plan_requests');
  if(error)throw error;
  show('adminPanel',true);
  list.replaceChildren();
  if(!data||!data.length){
   const empty=document.createElement('p');empty.className='muted';empty.textContent='Aucune demande pour le moment.';list.append(empty);return;
  }
  const plans={essential:'Essentiel',professional:'Professionnel'};
  const labels={pending:'En attente',accepted:'Acceptée — paiement à vérifier',rejected:'Refusée'};
  for(const request of data){
   const card=document.createElement('article');card.className='entry';card.style.alignItems='flex-start';card.style.flexDirection='column';
   const details=document.createElement('div');
   const person=document.createElement('strong');person.textContent=request.full_name||request.user_email||'Client';details.append(person);
   const email=document.createElement('small');email.textContent=request.user_email||'Adresse e-mail indisponible';details.append(email);
   const plan=document.createElement('p');plan.style.margin='6px 0';plan.textContent='Formule demandée : '+(plans[request.requested_plan]||request.requested_plan);details.append(plan);
   const status=document.createElement('span');status.className='pill';status.textContent=labels[request.status]||request.status;details.append(status);
   const date=document.createElement('small');date.textContent='Reçue le '+new Date(request.created_at).toLocaleString('fr-FR');details.append(date);
   card.append(details);
   if(request.status==='pending'){
    const actions=document.createElement('div');actions.className='actions';
    for(const [next,label,klass] of [['accepted','Accepter la demande',''],['rejected','Refuser','danger']]){
     const button=document.createElement('button');button.type='button';button.textContent=label;if(klass)button.className=klass;
     button.addEventListener('click',async()=>{
      button.disabled=true;button.textContent='Traitement…';
      const {error:processError}=await supabase.rpc('admin_process_plan_request',{request_id:request.id,new_status:next});
      if(processError){button.disabled=false;button.textContent=label;alert('Traitement impossible : '+processError.message);return}
      await loadAdminPanel();
     });
     actions.append(button);
    }
    card.append(actions);
   }else if(request.status==='accepted'){
    const note=document.createElement('p');note.className='notice';note.textContent='À traiter séparément : vérifier le paiement avant toute activation.';card.append(note);
   }
   list.append(card);
  }
 }catch(e){
  show('adminPanel',false);
 }
}
async function loadSubscription(){
 const box=$('subscriptionSummary');
 box.innerHTML='<h3>Mon abonnement</h3><p class="muted">Chargement de votre formule…</p>';
 try{
  const {data,error}=await supabase.from('subscriptions').select('plan_code,status,current_period_start,current_period_end').eq('user_id',session.user.id).maybeSingle();
  if(error)throw error;
  if(!data){box.innerHTML='<h3>Mon abonnement</h3><p class="muted">Aucune formule trouvée pour ce compte. Contactez le support avant tout paiement.</p>';return}
  const plans={discovery:'Découverte',essential:'Essentiel',professional:'Professionnel'};
  const statuses={active:'Actif',expired:'Expiré',cancelled:'Annulé',pending:'En attente'};
  const plan=plans[data.plan_code]||'Formule non reconnue';
  const status=statuses[data.status]||'Statut non reconnu';
  const end=data.current_period_end?new Date(data.current_period_end):null;
  const validEnd=end&&!Number.isNaN(end.getTime());
  const endText=data.plan_code==='discovery'?'Sans échéance':validEnd?end.toLocaleDateString('fr-FR',{day:'2-digit',month:'long',year:'numeric'}):'Non renseignée';
  const overdue=validEnd&&end.getTime()<Date.now()&&data.status==='active';
  box.replaceChildren();
  const heading=document.createElement('h3');heading.textContent='Mon abonnement';box.append(heading);
  const meta=document.createElement('div');meta.className='subscription-meta';
  const item=(label,value)=>{const span=document.createElement('span'),strong=document.createElement('strong');strong.textContent=label+' : ';span.append(strong,document.createTextNode(value));meta.append(span)};
  item('Formule',plan);item('Statut',status);item('Échéance',endText);
  box.append(meta);
  const note=document.createElement('p');note.className='notice';
  note.textContent=overdue?'La date de fin est dépassée. Le renouvellement doit être vérifié ; aucun paiement ne sera considéré comme confirmé sans validation du prestataire.':data.plan_code==='discovery'?'Vous utilisez actuellement l’accès gratuit. Vos données restent associées à votre compte. Pendant le lancement, les exports CSV et les autres fonctions déjà disponibles restent gratuits ; les abonnements payants ne sont pas encore activés.':'Les paiements et renouvellements en ligne ne sont pas encore activés.';
  box.append(note);
  const requestTitle=document.createElement('h4');requestTitle.textContent='Faire évoluer ma formule';requestTitle.style.margin='12px 0 6px';
  box.append(requestTitle);
  const requestInfo=document.createElement('p');requestInfo.className='muted';requestInfo.textContent='Tu peux signaler la formule qui t’intéresse. Cette demande ne déclenche aucun paiement et ne modifie pas ton abonnement.';
  box.append(requestInfo);
  const requestActions=document.createElement('div');requestActions.className='actions';
  const requestMessage=document.createElement('p');requestMessage.className='notice';requestMessage.setAttribute('aria-live','polite');
  const {data:pendingRequest,error:requestError}=await supabase.from('plan_change_requests').select('requested_plan,status,created_at').eq('user_id',session.user.id).in('status',['pending','accepted']).order('created_at',{ascending:false}).limit(1).maybeSingle();
  if(requestError)throw requestError;
  if(pendingRequest){
   const names={essential:'Essentiel',professional:'Professionnel'};
   requestMessage.textContent=pendingRequest.status==='accepted'?'Votre demande pour la formule '+(names[pendingRequest.requested_plan]||pendingRequest.requested_plan)+' a été acceptée. Le paiement reste à vérifier ; votre abonnement n’a pas encore changé.':'Demande déjà envoyée pour la formule '+(names[pendingRequest.requested_plan]||pendingRequest.requested_plan)+'. Elle est en attente de traitement.';
  }else{
   for(const code of ['essential','professional']){
    const button=document.createElement('button');button.type='button';button.className='secondary';button.textContent='Demander '+(code==='essential'?'Essentiel':'Professionnel');
    button.addEventListener('click',async()=>{
     button.disabled=true;button.textContent='Envoi…';
     const {error}=await supabase.from('plan_change_requests').insert({user_id:session.user.id,requested_plan:code});
     if(error){
      requestMessage.textContent=error.code==='23505'?'Une demande est déjà en attente pour ce compte.': 'Demande non envoyée : '+error.message;
      button.disabled=false;button.textContent='Demander '+(code==='essential'?'Essentiel':'Professionnel');
     }else{
      requestMessage.textContent='Demande envoyée. Ton abonnement reste inchangé et aucun paiement n’a été effectué.';
      requestActions.replaceChildren();
     }
    });
    requestActions.append(button);
   }
  }
  box.append(requestActions,requestMessage);
 }catch(e){
  box.replaceChildren();
  const heading=document.createElement('h3');heading.textContent='Mon abonnement';box.append(heading);
  const note=document.createElement('p');note.className='muted';note.textContent='Impossible de charger votre formule : '+e.message;box.append(note);
 }
}
function resetClientForm(){editingClientId=null;$('cname').value='';$('cphone').value='';$('cemail').value='';$('formtitle').textContent='Ajouter un client';$('addclient').textContent='Enregistrer le client';show('cancelEdit',false);msg('clientmsg','')}
$('cancelEdit').onclick=resetClientForm;

function csvCell(value){let v=String(value??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'}
function downloadCSV(filename,headers,rows){const csv='\uFEFF'+[headers,...rows].map(row=>row.map(csvCell).join(';')).join('\r\n');const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function fetchAllRows(table,columns,orderColumn){const pageSize=1000;let all=[],from=0;while(true){const {data,error}=await supabase.from(table).select(columns).order(orderColumn,{ascending:false}).range(from,from+pageSize-1);if(error)throw error;const batch=data||[];all=all.concat(batch);if(batch.length<pageSize)break;from+=pageSize}return all}
async function exportTable(kind){const button=$('export'+kind[0].toUpperCase()+kind.slice(1));const old=button.textContent;button.disabled=true;button.textContent='Préparation…';try{if(kind==='clients'){const rows=await fetchAllRows('clients','id,name,phone,email,created_at','created_at');downloadCSV('benediction-biz-ia-clients.csv',['ID','Nom','Téléphone','E-mail','Date de création'],rows.map(x=>[x.id,x.name,x.phone,x.email,x.created_at]))}
else if(kind==='sales'){const [rows,clients]=await Promise.all([fetchAllRows('sales','id,description,amount,currency,sale_date,client_id,created_at','sale_date'),fetchAllRows('clients','id,name','created_at')]);const names=new Map(clients.map(c=>[c.id,c.name]));downloadCSV('benediction-biz-ia-ventes.csv',['ID','Description','Montant','Devise','Date','Client','Client ID'],rows.map(x=>[x.id,x.description,x.amount,x.currency,x.sale_date,names.get(x.client_id)||'',x.client_id]))}
else{const rows=await fetchAllRows('expenses','id,description,amount,currency,expense_date,created_at','expense_date');downloadCSV('benediction-biz-ia-depenses.csv',['ID','Description','Montant','Devise','Date','Date de création'],rows.map(x=>[x.id,x.description,x.amount,x.currency,x.expense_date,x.created_at]))}
msg(kind==='clients'?'clientmsg':kind==='sales'?'salemsg':'expensemsg','Export CSV terminé.');}
catch(e){msg(kind==='clients'?'clientmsg':kind==='sales'?'salemsg':'expensemsg','Export impossible : '+e.message)}
finally{button.disabled=false;button.textContent=old}}

function downloadJSON(filename,data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function createBackup(){const button=$('createBackup'),old=button.textContent;button.disabled=true;button.textContent='Préparation…';msg('backupmsg','Récupération des données de ton compte…');try{const [clients,sales,expenses]=await Promise.all([fetchAllRows('clients','id,user_id,name,phone,email,notes,created_at','created_at'),fetchAllRows('sales','id,user_id,client_id,description,amount,currency,sale_date,created_at','created_at'),fetchAllRows('expenses','id,user_id,description,amount,currency,expense_date,created_at','created_at')]);const backup={app:'Bénédiction Biz IA',format_version:1,exported_at:new Date().toISOString(),owner_user_id:session.user.id,tables:{clients,sales,expenses}};const stamp=new Date().toISOString().slice(0,10);downloadJSON('benediction-biz-ia-sauvegarde-'+stamp+'.json',backup);msg('backupmsg','Sauvegarde téléchargée : '+clients.length+' client(s), '+sales.length+' vente(s) et '+expenses.length+' dépense(s).')}catch(e){msg('backupmsg','Sauvegarde impossible : '+e.message)}finally{button.disabled=false;button.textContent=old}}
const isUUID=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
function validateBackup(data){if(!data||data.app!=='Bénédiction Biz IA'||data.format_version!==1||data.owner_user_id!==session.user.id||!data.tables||!Array.isArray(data.tables.clients)||!Array.isArray(data.tables.sales)||!Array.isArray(data.tables.expenses))throw new Error('Fichier invalide ou sauvegarde créée avec un autre compte.');if(data.tables.clients.length+data.tables.sales.length+data.tables.expenses.length>50000)throw new Error('Cette sauvegarde dépasse la limite de 50 000 enregistrements.');const clean=(table,fields,check)=>{const seen=new Set();return data.tables[table].map(row=>{if(!row||typeof row!=='object'||Array.isArray(row)||!isUUID(row.id)||row.user_id!==session.user.id||seen.has(row.id))throw new Error('Enregistrement invalide dans '+table+'.');seen.add(row.id);const out={id:row.id,user_id:session.user.id};for(const key of fields)if(row[key]!==undefined)out[key]=row[key];check(out);return out})};const clients=clean('clients',['name','phone','email','notes','created_at'],r=>{if(typeof r.name!=='string'||!r.name.trim())throw new Error('Nom de client invalide dans la sauvegarde.');for(const k of ['phone','email','notes'])if(r[k]!=null&&typeof r[k]!=='string')throw new Error('Champ client invalide.');});const sales=clean('sales',['client_id','description','amount','currency','sale_date','created_at'],r=>{if(typeof r.description!=='string'||!r.description.trim()||!Number.isFinite(Number(r.amount))||Number(r.amount)<=0||!['USD','CDF'].includes(r.currency))throw new Error('Vente invalide dans la sauvegarde.');if(r.client_id!=null&&!isUUID(r.client_id))throw new Error('Référence client invalide dans une vente.');});const expenses=clean('expenses',['description','amount','currency','expense_date','created_at'],r=>{if(typeof r.description!=='string'||!r.description.trim()||!Number.isFinite(Number(r.amount))||Number(r.amount)<=0||!['USD','CDF'].includes(r.currency))throw new Error('Dépense invalide dans la sauvegarde.');});return {clients,sales,expenses}}
async function upsertMissing(table,rows){for(let i=0;i<rows.length;i+=200){const {error}=await supabase.from(table).upsert(rows.slice(i,i+200),{onConflict:'id',ignoreDuplicates:true});if(error)throw error}}
async function restoreBackup(file){if(!file)return;if(file.size>15*1024*1024){msg('backupmsg','Fichier trop volumineux : limite de 15 Mo.');return}const button=$('chooseBackup');button.disabled=true;msg('backupmsg','Lecture et vérification de la sauvegarde…');try{const parsed=JSON.parse(await file.text());const data=validateBackup(parsed);const {data:existing,error}=await supabase.from('clients').select('id');if(error)throw error;const known=new Set([...(existing||[]).map(x=>x.id),...data.clients.map(x=>x.id)]);if(data.sales.some(x=>x.client_id&&!known.has(x.client_id)))throw new Error('Une vente référence un client absent du compte. Aucune donnée n’a été restaurée.');if(!confirm('Restaurer cette sauvegarde ? Les nouvelles données seront ajoutées. Les données déjà présentes ne seront pas remplacées ni supprimées.'))return;msg('backupmsg','Restauration en cours…');await upsertMissing('clients',data.clients);await upsertMissing('expenses',data.expenses);await upsertMissing('sales',data.sales);await loadClients();await Promise.all([loadSales(),loadExpenses()]);await refreshDashboard();msg('backupmsg','Restauration terminée : '+data.clients.length+' client(s), '+data.sales.length+' vente(s) et '+data.expenses.length+' dépense(s) vérifié(s). Les doublons existants ont été ignorés.')}catch(e){msg('backupmsg','Restauration interrompue : '+e.message+' Les données déjà importées restent en place; rien n’a été supprimé.')}finally{button.disabled=false;$('backupFile').value=''}}
$('createBackup').onclick=createBackup;$('chooseBackup').onclick=()=>$('backupFile').click();$('backupFile').onchange=e=>restoreBackup(e.target.files?.[0]);
async function loadClients(){const {data,error}=await supabase.from('clients').select('id,name,phone,email').order('created_at',{ascending:false});if(error){msg('clientslist','Erreur : '+error.message);return}clientsCache=data||[];const term=($('clientSearch')?.value||'').trim().toLocaleLowerCase('fr');const visibleClients=clientsCache.filter(c=>[c.name,c.phone,c.email].some(v=>String(v||'').toLocaleLowerCase('fr').includes(term)));const sel=$('sclient');sel.replaceChildren(new Option('Sans client associé',''));clientsCache.forEach(c=>sel.add(new Option(c.name||'(Sans nom)',c.id)));const box=$('clientslist');box.replaceChildren();if(!clientsCache.length){box.textContent='Aucun client enregistré pour l’instant.';return}if(!visibleClients.length){box.textContent='Aucun client ne correspond à cette recherche.';return}visibleClients.forEach(c=>{const div=document.createElement('div');div.className='entry';const left=document.createElement('div');left.textContent=c.name||'(Sans nom)';const small=document.createElement('small');small.textContent=[c.phone,c.email].filter(Boolean).join(' · ');left.append(small);const actions=document.createElement('div');actions.className='actions';const edit=document.createElement('button');edit.className='secondary';edit.textContent='Modifier';edit.onclick=()=>{editingClientId=c.id;$('cname').value=c.name||'';$('cphone').value=c.phone||'';$('cemail').value=c.email||'';$('formtitle').textContent='Modifier le client';$('addclient').textContent='Enregistrer les modifications';show('cancelEdit',true)};const del=document.createElement('button');del.className='danger';del.textContent='Supprimer';del.onclick=async()=>{if(!confirm('Supprimer ce client ?'))return;const {error}=await supabase.from('clients').delete().eq('id',c.id);if(error)alert(error.message);else{if(editingClientId===c.id)resetClientForm();await loadClients();await loadSales()}};actions.append(edit,del);div.append(left,actions);box.append(div)})}
$('addclient').onclick=async()=>{const name=$('cname').value.trim(),email=$('cemail').value.trim();if(!name){msg('clientmsg','Le nom est obligatoire.');return}if(email&&!$('cemail').checkValidity()){msg('clientmsg','Veuillez saisir une adresse e-mail valide.');return}const button=$('addclient'),label=button.textContent;button.disabled=true;button.textContent='Enregistrement…';try{const payload={name,phone:$('cphone').value.trim()||null,email:email||null};const result=editingClientId?await supabase.from('clients').update(payload).eq('id',editingClientId):await supabase.from('clients').insert({...payload,user_id:session.user.id});if(result.error){msg('clientmsg','Enregistrement impossible : '+result.error.message);return}msg('clientmsg',editingClientId?'Modifications enregistrées.':'Client enregistré.');resetClientForm();await loadClients();await loadSales()}catch(e){msg('clientmsg','Erreur inattendue : '+e.message)}finally{button.disabled=false;button.textContent=label}};
function resetSale(){editingSaleId=null;$('sdesc').value='';$('samount').value='';$('scurrency').value='USD';$('sdate').value=today();$('sclient').value='';$('saletitle').textContent='Enregistrer une vente';$('savesale').textContent='Enregistrer la vente';show('cancelsale',false);msg('salemsg','')}
$('cancelsale').onclick=resetSale;
$('savesale').onclick=async()=>{const description=$('sdesc').value.trim(),amount=Number($('samount').value),sale_date=$('sdate').value;if(!description||!sale_date||$('samount').value===''||!Number.isFinite(amount)||amount<=0){msg('salemsg','Renseignez la description, une date et un montant supérieur à zéro.');return}const button=$('savesale'),label=button.textContent;button.disabled=true;button.textContent='Enregistrement…';try{const payload={description,amount,currency:$('scurrency').value,sale_date,client_id:$('sclient').value||null};const result=editingSaleId?await supabase.from('sales').update(payload).eq('id',editingSaleId):await supabase.from('sales').insert({...payload,user_id:session.user.id});if(result.error){msg('salemsg','Enregistrement impossible : '+result.error.message);return}msg('salemsg',editingSaleId?'Vente modifiée.':'Vente enregistrée.');resetSale();await loadSales();await refreshDashboard()}catch(e){msg('salemsg','Erreur inattendue : '+e.message)}finally{button.disabled=false;button.textContent=label}};
function resetExpense(){editingExpenseId=null;$('edesc').value='';$('eamount').value='';$('ecurrency').value='USD';$('edate').value=today();$('expensetitle').textContent='Enregistrer une dépense';$('saveexpense').textContent='Enregistrer la dépense';show('cancelexpense',false);msg('expensemsg','')}
$('cancelexpense').onclick=resetExpense;
$('saveexpense').onclick=async()=>{const description=$('edesc').value.trim(),amount=Number($('eamount').value),expense_date=$('edate').value;if(!description||!expense_date||$('eamount').value===''||!Number.isFinite(amount)||amount<=0){msg('expensemsg','Renseignez la description, une date et un montant supérieur à zéro.');return}const button=$('saveexpense'),label=button.textContent;button.disabled=true;button.textContent='Enregistrement…';try{const payload={description,amount,currency:$('ecurrency').value,expense_date};const result=editingExpenseId?await supabase.from('expenses').update(payload).eq('id',editingExpenseId):await supabase.from('expenses').insert({...payload,user_id:session.user.id});if(result.error){msg('expensemsg','Enregistrement impossible : '+result.error.message);return}msg('expensemsg',editingExpenseId?'Dépense modifiée.':'Dépense enregistrée.');resetExpense();await loadExpenses();await refreshDashboard()}catch(e){msg('expensemsg','Erreur inattendue : '+e.message)}finally{button.disabled=false;button.textContent=label}};
async function loadSales(){const {data,error}=await supabase.from('sales').select('id,description,amount,currency,sale_date,client_id').order('sale_date',{ascending:false}).order('created_at',{ascending:false});if(error){msg('saleslist','Erreur : '+error.message);return}const box=$('saleslist');box.replaceChildren();if(!data?.length){box.textContent='Aucune vente enregistrée.';return}const term=($('salesSearch')?.value||'').trim().toLocaleLowerCase('fr'),currency=$('salesCurrencyFilter')?.value||'',month=$('salesMonthFilter')?.value||'',filtered=data.filter(s=>{const client=clientsCache.find(x=>x.id===s.client_id);return(!term||(String(s.description||'').toLocaleLowerCase('fr').includes(term)||String(client?.name||'').toLocaleLowerCase('fr').includes(term)))&&(!currency||s.currency===currency)&&(!month||String(s.sale_date||'').startsWith(month))});if(!filtered.length){box.textContent='Aucune vente ne correspond aux filtres.';return}filtered.forEach(s=>{const c=clientsCache.find(x=>x.id===s.client_id);const div=document.createElement('div');div.className='entry';const left=document.createElement('div');left.textContent=s.description;const small=document.createElement('small');small.textContent=(s.sale_date||'')+(c?' · '+c.name:'');left.append(small);const right=document.createElement('div');right.className='actions';const amount=document.createElement('span');amount.className='pill';amount.textContent=money(s.amount,s.currency);const edit=document.createElement('button');edit.className='secondary';edit.textContent='Modifier';edit.onclick=()=>{editingSaleId=s.id;$('sdesc').value=s.description;$('samount').value=s.amount;$('scurrency').value=s.currency;$('sdate').value=s.sale_date;$('sclient').value=s.client_id||'';$('saletitle').textContent='Modifier la vente';$('savesale').textContent='Enregistrer les modifications';show('cancelsale',true);document.querySelector('[data-tab="sales"]').click()};const del=document.createElement('button');del.className='danger';del.textContent='Supprimer';del.onclick=async()=>{if(!confirm('Supprimer cette vente ?'))return;const {error}=await supabase.from('sales').delete().eq('id',s.id);if(error)alert(error.message);else{await loadSales();await refreshDashboard()}};right.append(amount,edit,del);div.append(left,right);box.append(div)})}
async function loadExpenses(){const {data,error}=await supabase.from('expenses').select('id,description,amount,currency,expense_date').order('expense_date',{ascending:false}).order('created_at',{ascending:false});if(error){msg('expenseslist','Erreur : '+error.message);return}const box=$('expenseslist');box.replaceChildren();if(!data?.length){box.textContent='Aucune dépense enregistrée.';return}const term=($('expensesSearch')?.value||'').trim().toLocaleLowerCase('fr'),currency=$('expensesCurrencyFilter')?.value||'',month=$('expensesMonthFilter')?.value||'',filtered=data.filter(e=>String(e.description||'').toLocaleLowerCase('fr').includes(term)&&(!currency||e.currency===currency)&&(!month||String(e.expense_date||'').startsWith(month)));if(!filtered.length){box.textContent='Aucune dépense ne correspond aux filtres.';return}filtered.forEach(e=>{const div=document.createElement('div');div.className='entry';const left=document.createElement('div');left.textContent=e.description;const small=document.createElement('small');small.textContent=e.expense_date||'';left.append(small);const right=document.createElement('div');right.className='actions';const amount=document.createElement('span');amount.className='pill';amount.textContent=money(e.amount,e.currency);const edit=document.createElement('button');edit.className='secondary';edit.textContent='Modifier';edit.onclick=()=>{editingExpenseId=e.id;$('edesc').value=e.description;$('eamount').value=e.amount;$('ecurrency').value=e.currency;$('edate').value=e.expense_date;$('expensetitle').textContent='Modifier la dépense';$('saveexpense').textContent='Enregistrer les modifications';show('cancelexpense',true);document.querySelector('[data-tab="expenses"]').click()};const del=document.createElement('button');del.className='danger';del.textContent='Supprimer';del.onclick=async()=>{if(!confirm('Supprimer cette dépense ?'))return;const {error}=await supabase.from('expenses').delete().eq('id',e.id);if(error)alert(error.message);else{await loadExpenses();await refreshDashboard()}};right.append(amount,edit,del);div.append(left,right);box.append(div)})}
async function refreshDashboard(){const [{data:sales,error:se},{data:expenses,error:ee}]=await Promise.all([supabase.from('sales').select('amount,currency,sale_date'),supabase.from('expenses').select('amount,currency,expense_date')]);if(se||ee){console.error(se||ee);return}const month=currentMonth(),[year,monthNumber]=month.split('-').map(Number),previousDate=new Date(Date.UTC(year,monthNumber-2,1)),previousMonth=previousDate.getUTCFullYear()+'-'+String(previousDate.getUTCMonth()+1).padStart(2,'0'),monthLabel=new Intl.DateTimeFormat('fr-FR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(year,monthNumber-1,1))),previousLabel=new Intl.DateTimeFormat('fr-FR',{month:'long',year:'numeric',timeZone:'UTC'}).format(previousDate);$('dashboardMonthLabel').textContent='Du '+month+' — '+monthLabel.charAt(0).toUpperCase()+monthLabel.slice(1);const summaries=[];for(const cur of ['USD','CDF']){const allSales=(sales||[]).filter(x=>x.currency===cur),allExpenses=(expenses||[]).filter(x=>x.currency===cur),s=allSales.reduce((a,x)=>a+Number(x.amount||0),0),e=allExpenses.reduce((a,x)=>a+Number(x.amount||0),0),currentSales=allSales.filter(x=>String(x.sale_date||'').startsWith(month)),currentExpenses=allExpenses.filter(x=>String(x.expense_date||'').startsWith(month)),previousSales=allSales.filter(x=>String(x.sale_date||'').startsWith(previousMonth)),previousExpenses=allExpenses.filter(x=>String(x.expense_date||'').startsWith(previousMonth)),ms=currentSales.reduce((a,x)=>a+Number(x.amount||0),0),me=currentExpenses.reduce((a,x)=>a+Number(x.amount||0),0),ps=previousSales.reduce((a,x)=>a+Number(x.amount||0),0),pe=previousExpenses.reduce((a,x)=>a+Number(x.amount||0),0),prefix=cur==='USD'?'Usd':'Cdf';$(cur==='USD'?'usdSales':'cdfSales').textContent=money(s,cur);$(cur==='USD'?'usdExpenses':'cdfExpenses').textContent=money(e,cur);$(cur==='USD'?'usdBalance':'cdfBalance').textContent=money(s-e,cur);$('month'+prefix+'Sales').textContent=money(ms,cur);$('month'+prefix+'Expenses').textContent=money(me,cur);$('month'+prefix+'Balance').textContent=money(ms-me,cur);const currentNet=ms-me,previousNet=ps-pe;if(previousSales.length+previousExpenses.length===0){summaries.push('<strong>'+cur+'</strong> : pas encore de comparaison possible avec '+previousLabel+'.');}else{const direction=(now,before)=>now>before?'en hausse':now<before?'en baisse':'stable';summaries.push('<strong>'+cur+'</strong> : ventes '+direction(ms,ps)+' ('+money(ms,cur)+' contre '+money(ps,cur)+') ; solde enregistré '+direction(currentNet,previousNet)+' ('+money(currentNet,cur)+' contre '+money(previousNet,cur)+').');}}$('performanceSummary').innerHTML=summaries.map(s=>'<p>'+s+'</p>').join('');await loadMonthlyReport();await loadAnnualReport()}

function currentYear(){return String(new Date().getFullYear())}
function buildYearOptions(){
 const sel=$('reportyear'),year=Number(currentYear());
 sel.replaceChildren();
 for(let y=year;y>=year-10;y--)sel.add(new Option(String(y),String(y)));
 sel.value=currentYear();
 sel.onchange=loadAnnualReport;
}
function formatMonthName(year,month){
 return new Intl.DateTimeFormat('fr-FR',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(year,month-1,1)));
}

function renderTrendChart(containerId,bestId,year,cur,salesValues,expenseValues){
 const host=$(containerId);host.replaceChildren();
 const ns='http://www.w3.org/2000/svg',W=640,H=250,left=48,right=12,top=18,bottom=42,plotW=W-left-right,plotH=H-top-bottom;
 const maxVal=Math.max(1,...salesValues,...expenseValues),x=i=>left+(plotW/11)*i,y=v=>top+plotH-(v/maxVal)*plotH;
 const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('role','img');
 const title=document.createElementNS(ns,'title');title.textContent='Ventes et dépenses mensuelles '+cur+' '+year;svg.append(title);
 for(let k=0;k<=4;k++){
  const val=maxVal*k/4,yy=y(val),grid=document.createElementNS(ns,'line');grid.setAttribute('x1',left);grid.setAttribute('x2',W-right);grid.setAttribute('y1',yy);grid.setAttribute('y2',yy);grid.setAttribute('stroke','#dfe7e3');svg.append(grid);
  const lab=document.createElementNS(ns,'text');lab.setAttribute('x',left-7);lab.setAttribute('y',yy+4);lab.setAttribute('text-anchor','end');lab.setAttribute('font-size','10');lab.setAttribute('fill','#66756f');lab.textContent=val.toLocaleString('fr-FR',{minimumFractionDigits:cur==='USD'?2:0,maximumFractionDigits:cur==='USD'?2:0});svg.append(lab);
 }
 const makeLine=(values,color,offset,dashed)=>{
  const line=document.createElementNS(ns,'polyline');line.setAttribute('points',values.map((v,i)=>(x(i)+offset)+','+y(v)).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke',color);line.setAttribute('stroke-width','3');line.setAttribute('stroke-linecap','round');line.setAttribute('stroke-linejoin','round');if(dashed)line.setAttribute('stroke-dasharray','6 4');svg.append(line);
  values.forEach((v,i)=>{const c=document.createElementNS(ns,'circle');c.setAttribute('cx',x(i)+offset);c.setAttribute('cy',y(v));c.setAttribute('r','4');c.setAttribute('fill',color);const t=document.createElementNS(ns,'title');t.textContent=formatMonthName(year,i+1)+': '+money(v,cur);c.append(t);svg.append(c)});
 };
 makeLine(expenseValues,'#b66b35',5,true);makeLine(salesValues,'#125d4b',-5,false);
 const shortMonths=['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Aoû','Sep','Oct','Nov','Déc'];
 shortMonths.forEach((m,i)=>{const t=document.createElementNS(ns,'text');t.setAttribute('x',x(i));t.setAttribute('y',H-14);t.setAttribute('text-anchor','middle');t.setAttribute('font-size','10');t.setAttribute('fill','#465650');t.textContent=m;svg.append(t)});
 host.append(svg);
 const legend=document.createElement('div');legend.className='chart-legend';legend.innerHTML='<span><i class="chart-dot"></i> Ventes</span><span><i class="chart-dot expense"></i> Dépenses</span>';host.append(legend);
 const active=salesValues.map((v,i)=>({month:i,net:v-expenseValues[i],active:v!==0||expenseValues[i]!==0})).filter(v=>v.active);
 if(!active.length){$(bestId).textContent='Aucune opération enregistrée pour cette année.';return}
 const bestNet=Math.max(...active.map(v=>v.net)),bestMonths=active.filter(v=>Math.abs(v.net-bestNet)<0.000001);
 const worstNet=Math.min(...active.map(v=>v.net)),worstMonths=active.filter(v=>Math.abs(v.net-worstNet)<0.000001);
 const bestText=bestMonths.length>1?'Meilleur solde : égalité entre '+bestMonths.map(v=>formatMonthName(year,v.month+1)).join(', ')+' ('+money(bestNet,cur)+').':'Meilleur solde : '+formatMonthName(year,bestMonths[0].month+1)+' ('+money(bestNet,cur)+').';
 const worstText=worstMonths.length>1?'Solde le plus faible : égalité entre '+worstMonths.map(v=>formatMonthName(year,v.month+1)).join(', ')+' ('+money(worstNet,cur)+').':'Solde le plus faible : '+formatMonthName(year,worstMonths[0].month+1)+' ('+money(worstNet,cur)+').';
 $(bestId).textContent=bestText+' '+worstText;
}
async function loadAnnualReport(){
 const year=Number($('reportyear').value);
 if(!Number.isInteger(year)||year<2000||year>2100){msg('annualmsg','Veuillez sélectionner une année valide.');return}
 const start=year+'-01-01',end=(year+1)+'-01-01';
 const [{data:sales,error:se},{data:expenses,error:ee}]=await Promise.all([
  supabase.from('sales').select('amount,currency,sale_date').gte('sale_date',start).lt('sale_date',end),
  supabase.from('expenses').select('amount,currency,expense_date').gte('expense_date',start).lt('expense_date',end)
 ]);
 if(se||ee){msg('annualmsg','Impossible de charger l’historique annuel : '+(se||ee).message);return}
 for(const cur of ['USD','CDF']){
  const prefix=cur==='USD'?'Usd':'Cdf',salesByMonth=Array(12).fill(0),expensesByMonth=Array(12).fill(0);
  (sales||[]).filter(x=>x.currency===cur).forEach(x=>{const m=Number(String(x.sale_date).slice(5,7))-1;if(m>=0&&m<12)salesByMonth[m]+=Number(x.amount||0)});
  (expenses||[]).filter(x=>x.currency===cur).forEach(x=>{const m=Number(String(x.expense_date).slice(5,7))-1;if(m>=0&&m<12)expensesByMonth[m]+=Number(x.amount||0)});
  const tbody=$('annual'+prefix+'Rows');tbody.replaceChildren();let totalS=0,totalE=0;
  for(let i=0;i<12;i++){
   const tr=document.createElement('tr'),values=[formatMonthName(year,i+1),money(salesByMonth[i],cur),money(expensesByMonth[i],cur),money(salesByMonth[i]-expensesByMonth[i],cur)];
   values.forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td)});tbody.append(tr);totalS+=salesByMonth[i];totalE+=expensesByMonth[i];
  }
  $('annual'+prefix+'Sales').textContent=money(totalS,cur);$('annual'+prefix+'Expenses').textContent=money(totalE,cur);$('annual'+prefix+'Net').textContent=money(totalS-totalE,cur);
  renderTrendChart('annual'+prefix+'Chart','annual'+prefix+'Best',year,cur,salesByMonth,expensesByMonth);
 }
 msg('annualmsg','Historique annuel actualisé pour '+year+'.');
}
function currentMonth(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
function pluralCount(n,one,many){return n+' '+(n===1?one:many)}
async function loadMonthlyReport(){
 const selected=$('reportmonth').value||currentMonth();
 if(!/^\d{4}-\d{2}$/.test(selected)){msg('reportmsg','Veuillez sélectionner un mois valide.');return}
 const [year,month]=selected.split('-').map(Number);
 const start=selected+'-01';
 const next=new Date(Date.UTC(year,month,1));
 const end=next.getUTCFullYear()+'-'+String(next.getUTCMonth()+1).padStart(2,'0')+'-'+String(next.getUTCDate()).padStart(2,'0');
 const [{data:sales,error:se},{data:expenses,error:ee}]=await Promise.all([
  supabase.from('sales').select('amount,currency,sale_date').gte('sale_date',start).lt('sale_date',end),
  supabase.from('expenses').select('amount,currency,expense_date').gte('expense_date',start).lt('expense_date',end)
 ]);
 if(se||ee){msg('reportmsg','Impossible de charger le rapport : '+(se||ee).message);return}
 const label=new Intl.DateTimeFormat('fr-FR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(year,month-1,1)));
 $('reporttitle').textContent='Rapport de '+label.charAt(0).toUpperCase()+label.slice(1);
 $('reportissuedate').textContent=new Intl.DateTimeFormat('fr-FR',{dateStyle:'long'}).format(new Date());
 for(const cur of ['USD','CDF']){
  const ss=(sales||[]).filter(x=>x.currency===cur), es=(expenses||[]).filter(x=>x.currency===cur);
  const totalS=ss.reduce((a,x)=>a+Number(x.amount||0),0),totalE=es.reduce((a,x)=>a+Number(x.amount||0),0);
  const prefix=cur==='USD'?'Usd':'Cdf';
  $('report'+prefix+'Sales').textContent=money(totalS,cur);
  $('report'+prefix+'Expenses').textContent=money(totalE,cur);
  $('report'+prefix+'Net').textContent=money(totalS-totalE,cur);
  $('report'+prefix+'SalesCount').textContent=pluralCount(ss.length,'vente','ventes');
  $('report'+prefix+'ExpensesCount').textContent=pluralCount(es.length,'dépense','dépenses');
 }
 msg('reportmsg','Rapport actualisé à partir des opérations enregistrées.');
}
$('reportmonth').value=currentMonth();
$('gotoannual').onclick=()=> $('annual-history').scrollIntoView({behavior:'smooth',block:'start'});
 $('printannual').onclick=()=>{const win=window.open('','_blank');if(!win){msg('annualmsg','Autorise les fenêtres pop-up pour imprimer le rapport.');return} (async()=>{try{await loadAnnualReport();$('annualissuedate').textContent=new Intl.DateTimeFormat('fr-FR',{dateStyle:'long'}).format(new Date());const copy=$('annual-print').cloneNode(true);copy.removeAttribute('id');copy.querySelectorAll('.no-print').forEach(el=>el.remove());const styles='@page{size:A4 landscape;margin:10mm}body{font-family:Arial,sans-serif;color:#172b27;font-size:9pt;line-height:1.25}h2{font-size:15pt;margin:0 0 8pt}h3{font-size:11pt;margin:8pt 0 4pt}.print-brand{display:flex;align-items:center;gap:10pt;border-bottom:2px solid #125d4b;padding-bottom:8pt;margin-bottom:8pt}.print-mark{display:flex;align-items:center;justify-content:center;width:36pt;height:36pt;background:#125d4b;color:white;font-weight:bold}.print-brand strong,.print-brand small,.print-date small{display:block}.print-date{margin-left:auto;text-align:right}.print-company{margin:8pt 0}.trend-chart svg{width:100%;height:150px}.table-wrap{overflow:visible}table{width:100%;border-collapse:collapse;font-size:8pt}th,td{border:1px solid #d8e1dc;padding:4pt;text-align:left}.notice,.muted{font-size:8pt}.print-signatures{display:flex;justify-content:space-between;margin-top:12pt;padding-top:8pt;border-top:1px solid #d8e1dc}';win.document.open();win.document.write('<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Rapport annuel Bénédiction Biz IA</title><style>'+styles+'</style></head><body>'+copy.outerHTML+'</body></html>');win.document.close();setTimeout(()=>{win.focus();win.print()},700)}catch(e){win.close();msg('annualmsg','Erreur lors de la préparation du PDF : '+e.message)}})()};
$('exportClients').onclick=()=>exportTable('clients');$('exportSales').onclick=()=>exportTable('sales');$('exportExpenses').onclick=()=>exportTable('expenses');
['clientSearch'].forEach(id=>$(id).addEventListener('input',loadClients));['salesSearch','salesCurrencyFilter','salesMonthFilter'].forEach(id=>$(id).addEventListener(id==='salesSearch'?'input':'change',loadSales));['expensesSearch','expensesCurrencyFilter','expensesMonthFilter'].forEach(id=>$(id).addEventListener(id==='expensesSearch'?'input':'change',loadExpenses));
buildYearOptions();
$('reportmonth').onchange=loadMonthlyReport;
$('printreport').onclick=async()=>{await loadMonthlyReport();window.print()};

init();
if('serviceWorker' in navigator && location.protocol==='https:'){
 window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js',{scope:'./'}).catch(err=>console.error('Service worker non enregistré:',err)));
}
