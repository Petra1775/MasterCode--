import { authErrorMessage, currentUser, freshProgress, loadProgress, resetPassword, saveProgress, signIn, signUp } from './progress.js';
import { normalizeInventory } from './items.js';
import { SUPABASE_URL } from './config.js';

const auth = document.querySelector('#auth-screen');
const landing = document.querySelector('#landing');
const form = auth.querySelector('.auth-form');
const submit = form.querySelector('.auth-submit');
const submitLabel = form.querySelector('.auth-submit-label');
const status = form.querySelector('.auth-status');
const summary = form.querySelector('.auth-validation-summary');
const username = form.elements.username;
const email = form.elements.email;
const password = form.elements.password;
const confirmPassword = form.elements.confirmPassword;
const fieldGroups = {
  username: auth.querySelector('[data-group="username"]'),
  email: auth.querySelector('[data-group="email"]'),
  password: auth.querySelector('[data-group="password"]'),
  confirmPassword: auth.querySelector('[data-group="confirm"]')
};
let mode = 'signup';
let booting = false;
let landingScrollPosition = 0;
let returningAccountUser = null;

function showAuth({pushHistory=true,nextMode=mode}={}){
  if(!landing.hidden)landingScrollPosition=window.scrollY;
  auth.hidden=false;landing.hidden=true;
  mode=nextMode==='login'?'login':'signup';
  setMode(mode,{focus:false,writeHash:false});
  if(pushHistory)history.pushState({cmView:'auth',mode},'',`${location.pathname}#${mode}`);
  requestAnimationFrame(logAuthTabTargets);
}
function showLanding(){
  auth.hidden=true;landing.hidden=false;
  requestAnimationFrame(()=>{window.scrollTo(0,landingScrollPosition);landing.querySelector('#start-game')?.focus({preventScroll:true});});
}
function returnToLanding(){
  if(history.state?.cmView==='auth'){history.back();return;}
  showLanding();
}
function setMode(nextMode,{focus=false,writeHash=true}={}){
  mode=nextMode==='login'?'login':'signup';
  const signup=mode==='signup';
  auth.querySelector('.auth-panel').classList.toggle('auth-signup',signup);
  auth.querySelector('.auth-panel').classList.toggle('auth-login',!signup);
  for(const [key,group] of Object.entries(fieldGroups)){
    const visible=key==='email'||key==='password'||signup;
    group.hidden=!visible;
    group.querySelectorAll('input').forEach(input=>{input.disabled=!visible;});
  }
  auth.querySelector('[data-tab="login"]').classList.toggle('is-active',!signup);
  auth.querySelector('[data-tab="signup"]').classList.toggle('is-active',signup);
  auth.querySelector('[data-tab="login"]').setAttribute('aria-selected',String(!signup));
  auth.querySelector('[data-tab="signup"]').setAttribute('aria-selected',String(signup));
  auth.querySelector('.auth-strength').hidden=!signup;
  auth.querySelector('.auth-strength-hint').hidden=!signup;
  const forgot=auth.querySelector('.auth-forgot');forgot.hidden=signup;forgot.disabled=signup;
  auth.querySelector('h2').textContent=signup?'Create your account':'Welcome back';
  auth.querySelector('.auth-subtitle').textContent=signup?'Save your journey and return anytime.':'Log in to continue your saved journey.';
  submitLabel.textContent=signup?'Create account':'Log in';
  password.autocomplete=signup?'new-password':'current-password';
  confirmPassword.autocomplete='new-password';
  status.textContent='';status.classList.remove('is-error','is-success');
  summary.textContent='';summary.classList.remove('is-error');
  form.querySelectorAll('.auth-field-group input').forEach(field=>{field.removeAttribute('aria-invalid');field.closest('.auth-field-group').querySelector('.auth-error').textContent='';});
  if(writeHash){const hash=`#${mode}`;history.replaceState({...(history.state||{}),cmView:'auth',mode},'',`${location.pathname}${hash}`);}
  if(focus&&!matchMedia('(pointer: coarse)').matches){
    const first=signup?username:email;
    requestAnimationFrame(()=>first.focus({preventScroll:true}));
  }
}

function logAuthTabTargets(){
  if(!window.CODEMASTER_DEBUG||auth.hidden)return;
  for(const tab of auth.querySelectorAll('.auth-tabs [data-tab]')){
    const rect=tab.getBoundingClientRect();
    const hit=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
    console.info('auth tab hit target',tab.dataset.tab,{element:hit?.tagName,id:hit?.id,tab:hit?.closest('[data-tab]')?.dataset.tab||null});
  }
}

function setError(name,message){
  const group=auth.querySelector(`[data-group="${name}"]`);
  if(!group)return;
  const field=group.querySelector('input');
  field.toggleAttribute('aria-invalid',!!message);
  group.querySelector('.auth-error').textContent=message||'';
}

function checkField(name){
  const field=form.elements[name];if(!field||field.disabled)return true;
  const raw=field.value,value=(name==='username'||name==='email')?raw.trim():raw;
  let error='';
  if(name==='username'){
    if(!value)error='Enter a username.';
    else if(value.length<2||value.length>24)error='Username must be 2–24 characters.';
    else if(!/^[A-Za-z0-9 ._-]+$/.test(value))error='Use letters, numbers, spaces, dots, underscores or hyphens.';
  }else if(name==='email'){
    if(!value)error='Enter your email address.';
    else if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))error='Enter a valid email address.';
  }else if(name==='password'){
    if(!raw)error=mode==='signup'?'Use a password with at least 8 characters.':'Enter your password.';
    else if(mode==='signup'&&raw.length<8)error='Use a password with at least 8 characters.';
  }else if(name==='confirmPassword'&&(!raw||raw!==password.value))error='Passwords do not match.';
  const group=name==='confirmPassword'?'confirm':name;
  setError(group,error);return !error;
}

function validate(){
  const fields=mode==='signup'?['username','email','password','confirmPassword']:['email','password'];
  const valid=fields.map(checkField).every(Boolean);
  summary.textContent=valid?'':'Please check the highlighted fields.';
  summary.classList.toggle('is-error',!valid);
  return valid;
}

async function startGame(user,progress){
  if(!user?.id){window.codeMasterRequireLogin();return;}
  if(booting)return;
  booting=true;
  window.CodeMasterBoot={ready:true,user,progress};
  history.replaceState({cmView:'game'},'',location.pathname);
  auth.hidden=true;landing.hidden=true;
  document.querySelector('#game-shell').hidden=false;
  const loading=document.querySelector('#loading');loading.hidden=false;loading.querySelector('[data-loading-label]').textContent='Loading your adventure…';
  try{
    await Promise.allSettled([document.fonts.load('700 20px Nunito'),document.fonts.load('700 30px Cinzel')]);
    await new Promise((resolve,reject)=>{
      if(window.Phaser){resolve();return;}
      const script=document.createElement('script');script.src='phaser.js?v=20261209.1';script.onload=resolve;script.onerror=()=>reject(new Error('Could not load Phaser. Check your connection and try again.'));document.head.append(script);
    });
    await import('./main.js');
    localStorage.setItem('codemasterPlayed','yes');
  }catch(error){
    console.error(error);document.querySelector('#game-shell').hidden=true;showAuth();status.classList.add('is-error');status.textContent=error.message||'Could not start the game. Please try again.';booting=false;
  }
}

const startButton=landing.querySelector('#start-game');
function hasStoredAccountSession(){
  try{
    const projectRef=new URL(SUPABASE_URL).hostname.split('.')[0];
    const saved=JSON.parse(localStorage.getItem('sb-'+projectRef+'-auth-token')||'null');
    const expiry=Number(saved?.expires_at)||0;
    return !!saved?.access_token&&expiry>Date.now()/1000;
  }catch{return false;}
}
function refreshStartButton(){
  startButton.textContent=hasStoredAccountSession()?'Continue Playing':'Start Playing';
}
async function startFromWelcome(){
  if(booting)return;
  startButton.disabled=true;
  const hadReturningSession=hasStoredAccountSession()||!!returningAccountUser;
  try{
    const user=await currentUser();
    returningAccountUser=user;
    if(user){
      const cloud=await loadProgress();
      const progress={...freshProgress(),...cloud,email:user.email||''};
      if(!Array.isArray(progress.inventory))progress.inventory=[];
      if(!progress.inventory.some(item=>String(item).trim().toLowerCase()==='serunai'))progress.inventory.unshift('Serunai');
      normalizeInventory(progress);
      await saveProgress(progress);
      await startGame(user,progress);
      return;
    }
    showAuth({nextMode:hadReturningSession?'login':'signup'});
    if(hadReturningSession){status.classList.add('is-error');status.textContent='Please log in to continue.';}
  }catch(error){
    console.error('Could not continue the saved adventure:',error);
    showAuth({nextMode:'login'});
    status.classList.add('is-error');
    status.textContent=authErrorMessage(error);
  }finally{
    if(!booting)startButton.disabled=false;
  }
}

auth.addEventListener('click',async event=>{
  const button=event.target.closest('button');
  if(!button||!auth.contains(button))return;
  button.blur();
  if(button.dataset.tab){setMode(button.dataset.tab,{focus:true});return;}
  if(button.matches('.auth-back')){returnToLanding();return;}
  if(button.matches('.auth-eye')){
    const field=button.parentElement.querySelector('input'),visible=field.type==='password';
    field.type=visible?'text':'password';button.textContent=visible?'Hide':'Show';button.setAttribute('aria-pressed',String(visible));field.focus();return;
  }
  if(button.matches('.auth-forgot'))await sendPasswordReset();
});
startButton.addEventListener('click',event=>{event.currentTarget.blur();startFromWelcome();});
auth.addEventListener('keydown',event=>{
  if(!event.target.matches('[role="tab"]'))return;
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();
  const next=event.key==='Home'?'login':event.key==='End'?'signup':mode==='login'?'signup':'login';
  setMode(next,{focus:false});
  auth.querySelector(`[data-tab="${next}"]`).focus();
},true);
auth.addEventListener('keydown',event=>event.stopPropagation(),true);
for(const input of auth.querySelectorAll('input')){
  input.addEventListener('input',()=>{if(input.disabled)return;setError(input.name==='confirmPassword'?'confirm':input.name,'');if(input.name==='password'&&mode==='signup'&&confirmPassword.value)checkField('confirmPassword');validateSummaryOnly();});
  input.addEventListener('change',()=>{if(input.disabled)return;setError(input.name==='confirmPassword'?'confirm':input.name,'');validateSummaryOnly();});
  input.addEventListener('blur',()=>{if(input.disabled)return;checkField(input.name);validateSummaryOnly();});
}
function validateSummaryOnly(){const invalid=!!auth.querySelector('.auth-field-group:not([hidden]) input[aria-invalid="true"]');summary.textContent=invalid?'Please check the highlighted fields.':'';summary.classList.toggle('is-error',invalid);}
password.addEventListener('input',()=>{
  const meter=auth.querySelector('.auth-strength');if(!meter)return;
  const value=password.value,score=(value.length>=8?1:0)+(/[A-Za-z]/.test(value)&&/\d/.test(value)?1:0)+(/[^A-Za-z0-9]/.test(value)?1:0);
  meter.dataset.level=value?score<2?'weak':score<3?'okay':'strong':'';
});
async function sendPasswordReset(){
  const value=email.value.trim();if(!value||!/^\S+@\S+\.\S+$/.test(value)){setError('email',value?'Enter a valid email address.':'Enter your email address first.');email.focus();return;}
  status.classList.remove('is-error','is-success');status.textContent='Sending reset link…';
  try{const sent=await resetPassword(value);status.classList.toggle('is-success',sent);status.classList.toggle('is-error',!sent);status.textContent=sent?'If an account exists for that email, a reset link has been sent.':'Password reset is unavailable right now.';}
  catch(error){status.classList.add('is-error');status.textContent=error.message||'Password reset is unavailable right now.';}
}

form.addEventListener('submit',async event=>{
  event.preventDefault();status.textContent='';status.classList.remove('is-error','is-success');
  const name=username.value.trim(),emailValue=email.value.trim(),passwordValue=password.value,confirmValue=confirmPassword.value;
  if(window.CODEMASTER_DEBUG)console.info('Auth fields',Array.from(form.elements).filter(field=>field.name).map(field=>({name:field.name,length:field.value.length})));
  if(!validate()){auth.querySelector('[aria-invalid="true"]')?.focus();return;}
  const signup=mode==='signup';
  submit.disabled=true;auth.querySelector('.auth-panel').classList.add('is-loading');submitLabel.textContent=signup?'Creating account…':'Connecting…';
  try{
    if(signup)await signUp(emailValue,passwordValue,name);else await signIn(emailValue,passwordValue);
    const user=await currentUser();
    if(!user){status.classList.add('is-success');status.textContent='Account created. Confirm your email, then log in to save progress.';return;}
    localStorage.setItem('codemasterAuthReturning','yes');
    const cloud=await loadProgress();const progress={...freshProgress(),...cloud,username:signup?name:(cloud.username||user.user_metadata?.full_name||'Adventurer'),email:emailValue};
    if(localStorage.getItem('codemasterMuted')!==null)progress.muted=localStorage.getItem('codemasterMuted')==='true';
    progress.inventory=Array.isArray(progress.inventory)?progress.inventory:[];
    if(!progress.inventory.some(item=>String(item).trim().toLowerCase()==='serunai'))progress.inventory.unshift('Serunai');
    normalizeInventory(progress);await saveProgress(progress);await startGame(user,progress);
  }catch(error){status.classList.add('is-error');status.textContent=authErrorMessage(error);}
  finally{if(auth.isConnected){submit.disabled=false;auth.querySelector('.auth-panel').classList.remove('is-loading');submitLabel.textContent=signup?'Create account':'Log in';}}
});

window.codeMasterShowAuth=()=>{booting=false;showAuth({nextMode:'login'});};
window.codeMasterRequireLogin=()=>{
  booting=false;
  window.CodeMasterBoot={ready:false,user:null};
  document.querySelector('#game-shell').hidden=true;
  document.querySelector('#loading').hidden=true;
  showAuth({nextMode:'login'});
  status.classList.add('is-error');
  status.textContent='Please log in to continue.';
};
window.codeMasterExitToLanding=returnToLanding;

setMode('signup',{focus:false,writeHash:false});
window.addEventListener('popstate',event=>{
  if(event.state?.cmView==='auth'){
    const hashMode=location.hash==='#login'?'login':'signup';
    showAuth({pushHistory:false,nextMode:hashMode});
  }else showLanding();
});
refreshStartButton();
