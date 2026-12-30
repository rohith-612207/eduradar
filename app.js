'use strict'
const mount=document.querySelector('#app'),root=window.ReactDOM?.createRoot(mount)
const h=window.React?.createElement||function(tag,props,...children){
 const el=document.createElement(tag)
 for(const [k,v] of Object.entries(props||{})){
 if(v==null||v===false)continue
 if(k.startsWith('on'))el.addEventListener(k.slice(2).toLowerCase(),v)
 else if(k==='strokeWidth')el.setAttribute('stroke-width',v)
 else if(k==='style')Object.assign(el.style,v)
 else if(k!=='key'&&k!=='defaultValue')el.setAttribute(k==='className'?'class':k,v===true?'':v)
 }
 for(const c of children.flat(Infinity))if(c!=null&&typeof c!=='boolean')el.append(c)
 if(props?.defaultValue!=null)el.value=props.defaultValue
 return el
}
const box=(c,...x)=>h('div',{className:c},...x),row=(...x)=>box('row',...x),panel=(title,...x)=>box('panel',h('h2',null,title),...x),b=x=>h('strong',null,x),sm=x=>h('small',null,x),txt=x=>h('p',null,x),
 btn=(label,onClick,c='',disabled=false,attrs={})=>h('button',{type:'button',onClick,className:c,disabled,...attrs},label),
 main=(label,fn,dis)=>btn(label,fn,'main',dis),link=(label,fn)=>btn(label,fn,'link'),
 field=(label,control)=>h('label',null,label,control),input=(name,def='',props={})=>h('input',{name,defaultValue:def,...props}),
 select=(options,value,fn,label)=>h('select',{key:label+value,defaultValue:value,'aria-label':label,onChange:e=>fn(e.target.value)},options.map(x=>h('option',{key:x,value:x},String(x).toUpperCase()))),
 form=(fn,...c)=>h('form',{onSubmit:e=>{e.preventDefault();fn(Object.fromEntries(new FormData(e.currentTarget)),e.currentTarget)}},...c),
 submit=(label,disabled=false)=>h('button',{className:'main',disabled},label),
 fmt=n=>n==null?'No record':round(n),pct=n=>n==null?'No record':fmt(n)+'%',avg=(s,k)=>{const a=s.map(x=>x[k]).filter(Number.isFinite);return a.length?Math.round(a.reduce((p,v)=>p+v,0)*10/a.length)/10:null},
 metric=(label,value,info='',color='')=>box('metric '+color,sm(label),h('big',null,value),sm(info)),strip=(...items)=>box('strip',...items),
 chip=(x,color='')=>h('span',{className:'chip '+color},x),initials=s=>s.name.split(' ').map(x=>x[0]).join(''),
 table=(head,rows)=>rows.length?h('div',{className:'table-scroll',tabIndex:0,role:'region','aria-label':'Data table: '+head.filter(x=>typeof x==='string').slice(0,3).join(', ')},h('table',{style:{minWidth:Math.max(350,head.length*94)+'px'}},h('thead',null,h('tr',null,head.map((x,i)=>h('th',{key:i,scope:'col'},x)))),h('tbody',null,rows.map((r,i)=>h('tr',{key:i},r.map((v,j)=>h('td',{key:j,'data-label':typeof head[j]==='string'?head[j]:''},v))))))):txt('No matching records for this selection.'),
 head=(label,desc,...actions)=>box('heading',box('',h('h1',null,label),sm(desc)),row(...actions))
const pageIcons={'Overview':0,'Classroom radar':1,'Students':2,'Learning gaps':3,'Attendance':4,'Assessments':5,'Alerts':6,'Interventions':7,'Data management':10,'Settings':11}
const menuGroups=[['Classroom radar','Alerts','Interventions'],['Overview','Students','Learning gaps','Attendance','Assessments','Data management','Settings']]
const paths=['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12l9-9','M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2q0-5 8-5t8 5v2','M3 20h18M6 16V9m6 7V4m6 12v-6','M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 15l3 3 5-5','M5 3h10l4 4v14H5zM9 11h6m-6 4h6','M12 3L2 21h20zM12 10v4m0 3v.1','M3 6h5m3 0h10M3 12h5m3 0h10M3 18h5m3 0h10','M5 3h14v18H5zM8 16v-3m4 3V7m4 9v-6','M3 18l6-7 4 3 7-9m-6 0h6v6','M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6','M4 6h16M4 12h16M4 18h16M9 4v4m7 2v4m-9 2v4','M5 17h14l-2-4V9a5 5 0 0 0-10 0v4zM10 20h4']
function icon(i){return h('svg',{viewBox:'0 0 24 24',width:18,height:18,fill:'none',stroke:'currentColor',strokeWidth:1.7,'aria-hidden':true},h('path',{d:paths[i]}))}
// Keep login tokens in this page's memory, never shared or cloned via browser storage.
const client=window.EDU.url&&window.EDU.publishableKey&&window.supabase?.createClient(EDU.url,EDU.publishableKey,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:true}})
const palette=['#164e46','#b33c39','#966115','#365e91']
function graph(labels,sets,type='line'){
 const key='graph'+series.length;series.push({labels,sets,type,key})
 return box('plot',h('canvas',{id:key,role:'img','aria-label':sets.map(([name,d])=>name+' '+d.map(x=>typeof x==='object'&&x?x.x+'/'+x.y:x).join(', ')).join('. ')}),row(...sets.map(([name],i)=>h('span',{style:{color:palette[i]}},'● '+name))))
}
function paint(){
 charts.forEach(c=>c.destroy());charts=[]
 for(let {key,labels,sets,type} of series){
 const el=document.getElementById(key);if(!el)continue
 if(window.Chart){
 charts.push(new Chart(el,{type,data:{labels,datasets:sets.map(([label,data],i)=>({label,data,borderColor:palette[i],backgroundColor:palette[i],pointRadius:4,borderWidth:2}))},options:{animation:false,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{min:0,max:100},x:type==='scatter'?{min:0,max:100}:{grid:{display:false}}}}}));continue}
 const width=el.clientWidth,height=el.clientHeight;el.width=width*2;el.height=height*2
 const ctx=el.getContext('2d');ctx.scale(2,2);ctx.font='12px Segoe UI';ctx.fillStyle='#53655c'
 let X=i=>35+(width-60)*i/Math.max(1,labels.length-1),Y=v=>height-24-v*(height-40)/100
 for(let v=0;v<=100;v+=20){ctx.fillText(v,2,Y(v)+4);ctx.fillStyle='#d9dfd9';ctx.fillRect(32,Y(v),width-42,1);ctx.fillStyle='#53655c'}
 labels.forEach((x,i)=>ctx.fillText(x,X(i)-10,height-4))
 sets.forEach(([,d],i)=>{ctx.strokeStyle=ctx.fillStyle=palette[i];ctx.lineWidth=2;let prev
 d.forEach((v,j)=>{if(v==null){prev=null;return}
 const x=type==='scatter'?35+(width-60)*v.x/100:X(j),y=Y(type==='scatter'?v.y:v)
 if(prev&&type!=='scatter'){ctx.beginPath();ctx.moveTo(...prev);ctx.lineTo(x,y);ctx.stroke()}
 ctx.beginPath();ctx.arc(x,y,3.5,0,7);ctx.fill();prev=[x,y]})})
 }
}
function download(name,rows){
 const text=rows.map(r=>r.map(v=>{let x=String(v??'');return '"'+(/^[=+@-]/.test(x)?"'":'')+x.replaceAll('"','""')+'"'}).join(',')).join('\r\n')
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}));a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
let authKey=0,page='Faculty login',day=localDay(),ci=-1,c,w,students=[],student,person='',busy=false,series=[],charts=[],filter='',query='',kind='Roster',loaded=null,focusTopic='',activeType='Test',reviewGroup=[],recoveryCode='',assignmentValues={},pick=[],timer
let catalogue=[],attendancePeriod=0,managerStudents=[],managerPreview=null
 async function loadCatalogue(){const next=[];for(let off=0;;off+=500){const items=await result(client.from('edu_subject_catalog').select('*').order('department').order('year_no').order('subject').range(off,off+499));next.push(...items);if(items.length<500)break}catalogue=next}
 const subjectsFor=(year,dept)=>catalogue.filter(r=>r.year_no===years.indexOf(year)+1&&r.department===dept).map(r=>r.subject)
 const departmentsFor=year=>unique(catalogue.filter(r=>r.year_no===years.indexOf(year)+1).map(r=>r.department)).sort()
const years=['1st year','2nd year','3rd year','4th year']
const colors=['green','gold','red','gray']
const unique=values=>[...new Set(values)]
const today=()=>localDay()
const greeting=()=>{const hour=new Date().getHours();return 'Good '+(hour<12?'morning':hour<17?'afternoon':'evening')+(account?', '+account.name:'')}
const title=x=>h('h1',null,x)
const req=(name,v='',p={})=>input(name,v,{required:true,maxLength:120,...p})
function choice(name,options,value='',action,hint='Select',disabled=false){
 return h('select',{name,required:true,disabled,key:name+value,defaultValue:value,onChange:action},h('option',{value:'',disabled:true},hint),options.map(x=>h('option',{key:x,value:x},String(x).toUpperCase())))
}
function brand(){return btn([h('img',{src:'radar.svg',width:30,alt:''}),h('strong',{className:'brand-name'},'EduRadar')],()=>go(account?(ci<0?'Classrooms':'Overview'):'Faculty login'),'logo')}
function notice(message,type='info'){
 clearTimeout(timer);const el=document.getElementById('message');el.textContent=message;el.dataset.kind=type;el.setAttribute('role',type==='error'?'alert':'status');el.hidden=false
 timer=setTimeout(()=>el.hidden=true,6500)
}
// Page history stays in memory and is isolated by account and classroom.
let backPages=[],forwardPages=[],navigationScope=null
const pageScope=()=>[session?.uid??'guest',session?.admin?'admin':session?.manager?'manager':account?'faculty':'guest',ci>=0?account?.classes[ci]?.uuid:''].join('|')
function syncNavigationScope(){
 const scope=pageScope()
 if(scope!==navigationScope){navigationScope=scope;backPages=[];forwardPages=[];return false}
 return true
}
const pageState=()=>({page,person,day,filter,query,kind,focusTopic,activeType,reviewGroup:[...reviewGroup],attendancePeriod,pick:[...pick]})
function navigateHistory(direction){
 if(busy||!syncNavigationScope())return
 const from=direction<0?backPages:forwardPages,to=direction<0?forwardPages:backPages
 if(!from.length)return
 const next=from.pop();to.push(pageState())
 go(next.page,next.person,true)
 ;({person,day,filter,query,kind,focusTopic,activeType,reviewGroup,attendancePeriod,pick}=next)
 if(!session?.admin)day=today()
 if(ci>=0&&page==='Student profile'&&!c.students.some(a=>a.id===person&&a.enrolled<=day))page='Students'
 if(ci>=0&&page==='Plan intervention'&&!c.students.some(a=>reviewGroup.includes(a.id)&&a.enrolled<=day))page='Interventions'
 render();scrollTo(0,0)
}
function navigationButtons(){
 const arrow=(label,direction,disabled)=>h('button',{type:'button',className:'history-arrow','aria-label':label,title:label,disabled,onClick:()=>navigateHistory(direction)},h('svg',{viewBox:'0 0 24 24',width:20,height:20,fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:direction<0?'M19 12H5m7-7-7 7 7 7':'M5 12h14m-7-7 7 7-7 7'})))
 return h('nav',{className:'history-nav','aria-label':'Page history'},arrow('Go back',-1,!backPages.length),arrow('Go forward',1,!forwardPages.length))
}
const brandedNavigation=()=>box('branded-navigation',navigationButtons(),brand())
let accountDetailsOpen=false,passwordChangeOpen=false,mobileMenuOpen=false
let modalView=null,activeModal=null,modalReturnFocus=null
function modalPanel(label,close,...content){
 if(modalView)return null
 modalView={label,close,tree:h('div',{className:'modal-layer',key:label},h('div',{className:'modal-shade','aria-hidden':true}),h('section',{className:'modal-card',role:'dialog','aria-modal':true,'aria-labelledby':'dialog-title',tabIndex:-1},row(h('h2',{id:'dialog-title'},label),h('button',{type:'button',className:'modal-close','aria-label':'Close dialog',onClick:close},'×')), ...content))}
 return null
}
function refreshLocks(){
 const surface=mount.querySelector('.page-surface'),content=mount.querySelector('.content'),modal=mount.querySelector('.modal-card')
 const drawer=mobileMenuOpen&&!!content&&!!window.matchMedia?.('(max-width: 1099px)').matches
 if(surface)surface.inert=!!activeModal
 if(content)content.inert=drawer
 if(modal)modal.inert=busy
 mount.inert=busy
 document.body.classList.toggle('layer-locked',!!activeModal||drawer||busy)
 if(activeModal||drawer){for(const el of mount.querySelectorAll('.page-surface .setup, .page-surface main, .page-surface button, .page-surface select, .page-surface a'))animationByElement.get(el)?.cancel()}
}
function closeAccount(){accountDetailsOpen=false;passwordChangeOpen=false;render()}
function openPasswordChange(){
 if(!session?.uid||!account||busy)return
 accountDetailsOpen=false;mobileMenuOpen=false;passwordChangeOpen=true;render()
}
function passwordChangeDialog(){
 if(!session?.uid||!account||!passwordChangeOpen)return null
 return modalPanel('Change password',closeAccount,
  sm('Update the password for '+session.email+'. Use a new, unique password.'),
  txt('After the change, you will be signed out and asked to log in with your new password. Other sessions will be revoked.'),
  authForm(v=>task(()=>changeOwnPassword(v)),
   passwordField('current_password','Current password',{minLength:1,autoComplete:'current-password'}),
   passwordField('password','New password (12+ characters)',{minLength:12,autoComplete:'new-password'}),
   passwordField('confirm','Confirm new password',{minLength:12,autoComplete:'new-password'}),
   row(btn('Cancel',closeAccount),submit('Change password'))))
}
async function changeOwnPassword(v){
 requireClient()
 const actor=session
 if(!actor?.uid||!account)throw Error('Sign in before changing your password.')
 if(!v.current_password)throw Error('Enter your current password.')
 if(typeof v.password!=='string'||v.password.length<12)throw Error('Use at least 12 characters for your new password.')
 if(v.password!==v.confirm)throw Error('Your new passwords do not match.')
 if(v.password===v.current_password)throw Error('Choose a different password.')
 // Get the verified authenticated identity, not a user-editable email or role.
 const {user}=await result(client.auth.getUser())
 if(!user||user.id!==actor.uid||!user.email||session!==actor)throw Error('Your session has expired. Sign in again.')
 const {data,error}=await client.auth.signInWithPassword({email:user.email,password:v.current_password})
 if(error)throw Error('Current password could not be verified. Check it and try again.')
 if(data?.user?.id!==actor.uid||session!==actor){
  await logout()
  throw Error('Account verification failed. Sign in again.')
 }
 await result(client.auth.updateUser({password:v.password}))
 // Password has changed at this point; revoke refresh tokens for every session.
 let revoked=false
 try{const response=await client.auth.signOut({scope:'global'});revoked=!response.error}catch{}
 if(!revoked){try{await client.auth.signOut({scope:'local'})}catch{}}
 if(channel){try{await client.removeChannel(channel)}catch{}channel=null}
 adminFilter=adminAssign='';directory=[];allClasses=[];clearManagerState()
 cache=account=session=c=student=null;students=[];ci=-1;person='';day=today();navigationScope=null
 passwordChangeOpen=accountDetailsOpen=false;go(actor.admin?'Admin login':actor.manager?'Manager login':'Faculty login')
 notice(revoked?'Password changed. Sign in again with your new password.':'Password changed, but revoking all other sessions could not be confirmed. Sign in again and review your account sessions.',revoked?'info':'error')
}

function accountControls(){
 const role=session.admin?'Administrator':session.manager?'Manager':'Faculty'
 const name=account.name
 const accountAction=()=>{if(ci>=0)go('Settings');else{mobileMenuOpen=false;accountDetailsOpen=!accountDetailsOpen;render()}}
 return box('header-account-controls',
  box('account-wrap',
   h('button',{type:'button',className:'top-account-button'+(accountDetailsOpen?' active':''),title:ci>=0?'Account settings':'Account details','aria-label':'Account: '+name,...(ci<0?{'aria-expanded':accountDetailsOpen,'aria-haspopup':'dialog'}:{}),onClick:accountAction},
    box('avatar',initials(account).slice(0,2)),h('span',{className:'account-name'},name)),
   ci<0&&accountDetailsOpen?modalPanel('Account details',closeAccount,b(name),sm(role),sm(session.email||''),row(btn('Close',closeAccount),main('Change password',openPasswordChange))):null),
  h('button',{type:'button',className:'top-logout-button',onClick:()=>{if(confirm('Sign out of EduRadar?'))task(logout)}},h('svg',{viewBox:'0 0 24 24',width:18,height:18,fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:'M10 17l5-5-5-5m5 5H3m9-9h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7'})),'Sign out'))
}
function go(p,id,fromHistory=false){
 const fromMobile=mobileMenuOpen
 accountDetailsOpen=false;passwordChangeOpen=false;mobileMenuOpen=false
 if(['Reports','Evaluation','Term summary','Add classroom','Timetable'].includes(p))p=account?(ci>=0?'Overview':'Classrooms'):'Faculty login'
 if(!fromHistory){
  const sameScope=syncNavigationScope()
  if(sameScope&&(p!==page||(id!=null&&id!==person))){
   backPages.push(pageState());if(backPages.length>100)backPages.shift();forwardPages=[]
  }
 }

 if(p==='Classrooms'&&session?.admin){account.name='Administrator';account.classes=[];adminFilter='';adminAssign=''}
 if(p==='Classrooms')loaded=null
 if(p==='Attendance')attendancePeriod=0
 if(p==='Manager login'||p==='Manager recovery'||p==='Admin login'||p==='Admin recovery'||p==='Faculty login'||p==='Recover account'||p==='Faculty registration'||p==='Reset password')authKey++;page=p;if(id!=null)person=id;filter='';query='';loaded=null;focusTopic='';reviewGroup=[];assignmentValues={};pick=[];recoveryCode=''
 if(p==='Classrooms'){ci=-1;c=null;students=[];student=null;person='';activeType='Test';cache=null}
 if(p==='Data management')kind=session?.admin?'Roster':'Test'
 if(!fromHistory){render();scrollTo(0,0);if(fromMobile)document.querySelector('#main-content')?.focus({preventScroll:true})}
}
async function task(fn){
 if(busy)return
 const returnFocus=document.activeElement
 const signingIn=!account&&['Faculty login','Manager login','Admin login'].includes(page)
 busy=true;document.body.classList.add('busy');refreshLocks()
 mount.setAttribute('aria-busy','true')
 if(signingIn){document.body.classList.add('auth-loading');loginProgress.hidden=false}
 else activityProgress.hidden=false
 try{await fn()}catch(e){notice(e.message||'Unable to complete the request. Check your connection.','error')}
 finally{busy=false;document.body.classList.remove('busy','auth-loading');loginProgress.hidden=true;activityProgress.hidden=true;mount.removeAttribute('aria-busy');refreshLocks();if(returnFocus?.isConnected&&!returnFocus.closest?.('[inert]')&&document.activeElement===document.body)returnFocus.focus({preventScroll:true});if(activeModal&&!document.activeElement?.closest('.modal-card'))mount.querySelector('.modal-card')?.focus({preventScroll:true})}
}
function save(op,message,destination=page){
 if(!session?.admin&&day!==today()){syncCalendar();return notice('The date changed. Review today’s form before saving.')}
 return task(async()=>{
 await sendOperation(op);loaded=null
 if(page!==destination)go(destination);else render()
 notice(message)
 })
}
async function logout(){
 adminFilter=adminAssign='';directory=[];allClasses=[];clearManagerState()
 if(channel){await client.removeChannel(channel);channel=null}
 if(client)await client.auth.signOut({scope:'local'})
 cache=account=session=c=student=null;students=[];ci=-1;person='';day=today();navigationScope=null;if(page!=='Faculty login')go('Faculty login');else render()
}
// Browser/password-manager autofill can ignore autocomplete=off. Keep fresh
// credential controls empty and readonly until an explicit pointer or keyboard action.
function unlockCredential(e){
 const el=e.currentTarget
 if(!el.readOnly)return
 if(e.type==='keydown'&&(['Tab','Shift','Control','Alt','Meta','Escape','Enter'].includes(e.key)||e.key.startsWith('Arrow')))return
 el.value='';el.readOnly=false
}
function credentialInput(name,type,extra={}){
 return req(name,'',{type,autoComplete:'off',autoCapitalize:'none',spellCheck:false,readOnly:true,'data-credential':'true',
  onPointerDown:unlockCredential,onKeyDown:unlockCredential,onPaste:unlockCredential,
  onInput:e=>{if(e.currentTarget.readOnly)e.currentTarget.value=''},...extra})
}
function authEmail(label='Faculty email'){return field(label,credentialInput('email','email'))}
const isPasswordCredential=el=>['current_password','password','confirm'].includes(el.name)
function maskPasswords(container=document){
 for(const el of container.querySelectorAll('input[data-credential]')){
  if(el.readOnly)el.value=''
  if(isPasswordCredential(el)){
   el.type='password'
   const toggle=el.nextElementSibling
   if(toggle?.classList.contains('link')){toggle.textContent='Show';toggle.setAttribute('aria-pressed','false')}
  }
 }
}
function authForm(fn,...children){
 return h('form',{autoComplete:'off',onSubmit:e=>{
  e.preventDefault()
  const target=e.currentTarget
  const credentials=[...target.querySelectorAll('input[data-credential]')]
  if(credentials.some(el=>el.readOnly||!el.value)){
   maskPasswords(target);return notice('Enter your credentials to continue.','error')
  }
  // Snapshot form data before clearing password values from the DOM.
  const values=Object.fromEntries(new FormData(target))
  for(const el of credentials)if(isPasswordCredential(el)){el.value='';el.readOnly=true}
  maskPasswords(target);fn(values,target)
 }},...children)
}
function passwordField(name='password',label='Password',options={}){
 const reset=page==='Reset password'
 return field(label,box('password',credentialInput(name,'password',{minLength:8,autoComplete:reset?'new-password':'off',...options}),
 h('button',{type:'button',className:'link','aria-pressed':false,onClick:e=>{
  const el=e.currentTarget.previousElementSibling
  if(el.readOnly||!el.value){el.value='';el.type='password';return}
  el.type=el.type==='password'?'text':'password';e.currentTarget.textContent=el.type==='text'?'Hide':'Show';e.currentTarget.setAttribute('aria-pressed',String(el.type==='text'))
 }},'Show')))
}
function radarArt(mirror=false){
 // Every arm begins at the same core and extends beyond the panel's clipping boundary.
 // The moving dots follow the identical geometry in reverse, from outside to the core.
 const points=Array.from({length:121},(_,i)=>{
  const t=i/120,r=760*t,theta=1.86*Math.pow(1-t,.82)
  return [+(r*Math.cos(theta)).toFixed(2),+(r*Math.sin(theta)*(mirror?-1:1)).toFixed(2)]
 })
 const path=ps=>ps.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ')
 const curve=path(points),inward=path([...points].reverse()),duration='18s'
 const angles=[0,45,90,135,180,225,270,315]
 const animate=(attributeName,values,keyTimes,begin)=>h('animate',{attributeName,values,keyTimes,begin,dur:duration,repeatCount:'indefinite',calcMode:'linear'})
 const moving=angles.map((angle,i)=>{
  const begin='-'+(.8+i*2.25)+'s',gold=i===1||i===5
  return h('g',{key:i,transform:'rotate('+angle+')'},
   h('path',{className:'spiral-arm',d:curve}),
   // A regenerated highlight always grows outward from the core; the underlying line never disconnects.
   h('path',{className:'spiral-renewal',d:curve,pathLength:100,strokeDasharray:'100 100',strokeDashoffset:100,opacity:0},
    animate('stroke-dashoffset','100;0;0','0;0.6;1',begin),
    animate('opacity','0;0.55;0.45;0','0;0.14;0.7;1',begin)),
   h('circle',{className:gold?'spiral-planet gold-planet':'spiral-planet',r:gold?6.2:4.8,opacity:0},
    h('animateMotion',{path:inward,begin,dur:duration,repeatCount:'indefinite',calcMode:'paced'}),
    animate('opacity','0;1;1;0','0;0.08;0.9;1',begin)))
 })
 const still=angles.map((angle,i)=>h('g',{key:i,transform:'rotate('+angle+')'},
  h('path',{className:'spiral-arm',d:curve}),
  h('circle',{className:i===1||i===5?'spiral-planet gold-planet':'spiral-planet',cx:points[30+i*3][0],cy:points[30+i*3][1],r:i===1||i===5?6.2:4.8})))
 return h('svg',{className:'radarArt','aria-hidden':true,viewBox:mirror?'-522 -515 900 900':'-378 -385 900 900',preserveAspectRatio:'xMidYMid slice',focusable:false},
  h('g',{className:'spiral-rotor'},h('animateTransform',{attributeName:'transform',type:'rotate',from:'0 0 0',to:mirror?'-360 0 0':'360 0 0',dur:'40s',repeatCount:'indefinite'}),moving),h('g',{className:'spiral-still'},still),
  h('circle',{className:'spiral-core',cx:0,cy:0,r:3}))
}
function loginStars(mirror=false){
 // Fixed, fine stars behind the spiral: deterministic positions avoid flicker on rerender.
 let seed=612207
 const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const stars=Array.from({length:48},(_,i)=>{
  const x=random()*98+1,y=random()*98+1,size=i%11===0?'2.5px':'1.5px'
  return h('span',{key:i,className:'login-star',style:{left:(mirror?100-x:x)+'%',top:(mirror?100-y:y)+'%',width:size,height:size,opacity:(.35+random()*.42).toFixed(2)}})
 })
 return h('div',{className:'login-stars','aria-hidden':true},stars)
}
function loginBrandRail(){
 return box('brandrail',loginStars(),radarArt(),h('strong',{className:'login-wordmark'},'EduRadar'))
}
function loginPage(){
 if(page==='Manager login'||page==='Manager recovery')return managerEntry()
 if(page==='Admin login'||page==='Admin recovery')return adminEntry()
 let login=page==='Faculty login',reset=page==='Reset password'
 const signIn=v=>task(async()=>{
 requireClient()
 if(reset&&client){const {error}=await client.auth.updateUser({password:v.password});if(error)throw error;await logout();return notice('Password updated. Sign in again.')}
 if(!login&&client){let {error}=await client.auth.resetPasswordForEmail(v.email,{redirectTo:location.protocol==='file:'?'http://localhost:3000':location.origin+location.pathname});if(error)throw error;return notice('Check your email for the recovery link.')}
 const result=await loginAccount(v.email,v.password)
 if(!result)await enterFaculty()
 })
 return box('entry',loginBrandRail(),
 box('authside',loginStars(true),radarArt(true),box('auth',sm('FACULTY PORTAL'),title(login?greeting():page),
 authForm(signIn,!reset&&authEmail(),(login||reset)&&passwordField('password',login?'Password':'New password (8+ characters)'),submit(login?'Sign in':reset?'Update password':'Send recovery link',!client),login&&box('auth-links',link('Forgot password?',()=>go('Recover account')),link('Register as faculty',()=>go('Faculty registration')),link('Manager login',()=>go('Manager login')),link('Admin login',()=>go('Admin login')))),
 !login&&link('Back to login',()=>go('Faculty login')),
 !client&&txt('Connection library unavailable. Check your internet connection and reload.'))))
}

async function openFacultyClass(index){
 const meta=account.classes[index]
 await loadClass(index);await rpc('remember_class',{p_class:meta.uuid});account.lastClass=meta.uuid
 ci=index;day=today();go('Overview')
}
async function enterFaculty(){
 const last=account.classes.findIndex(x=>x.uuid===account.lastClass)
 if(last>=0)return openFacultyClass(last)
 if(!account.classes.length)return go('Classrooms')
 go('Classrooms')
}
function register(){
 const v=assignmentValues,back=()=>go('Faculty login')
 function create(values){
  if(!values.name.trim())return notice('Enter your full name.')
  if(values.password!==values.confirm)return notice('Passwords do not match.')
  task(async()=>{
   const result=await loginAccount(values.email,values.password,{name:values.name.trim().toUpperCase(),classes:[]})
   if(result){go('Faculty login');notice(result)}else await enterFaculty()
  })
 }
 return box('setup',row(brandedNavigation(),link('Back to login',back)),panel('Faculty registration',authForm(create,
 box('equal',field('Full name',req('name',v.name)),authEmail(),field('Password (8+ characters)',credentialInput('password','password',{minLength:8,autoComplete:'new-password'})),field('Confirm password',credentialInput('confirm','password',{minLength:8,autoComplete:'new-password'}))),
 row(btn('Cancel',back),submit('Create faculty account')))))
}
function classroomPage(){
 if(session?.admin)return adminHome()
 if(session?.manager)return managerHome()
 return box('setup',row(brandedNavigation(),row(link('Refresh',()=>task(async()=>{await loadAssignments();go('Classrooms')})),accountControls())),title(greeting()),
 panel('Assigned classrooms',account.classes.length?table(['Year','Branch','Section','Subject','Action'],account.classes.map((item,index)=>[years[item.year-1],item.dept,item.section,item.subject,main('Open classroom',()=>task(()=>openFacultyClass(index)))])):txt('No teaching assignments yet. Contact the manager.')))
}
const classroomName=()=>[years[c.year-1],c.dept,c.section,c.subject].join(' · ')
const band=a=>chip(bands[a.band],colors[a.band])
const datePicker=()=>field('Record date',req('date',day,{key:day,type:'date',min:c.start,max:c.start>today()?c.start:today(),onChange:e=>{if(e.target.value&&e.target.validity.valid){day=e.target.value;loaded=null;focusTopic='';attendancePeriod=0;if(page==='Student profile'&&c.students.find(a=>a.id===person)?.enrolled>day)go('Students');else if(page==='Plan intervention')go('Interventions');else render()}}}))
const calendarLabel=()=>new Intl.DateTimeFormat('en-IN',{dateStyle:'full',timeZone:'Asia/Kolkata'}).format(new Date())
const rollOrder=(a,b)=>String(a.id??a.roll_number).localeCompare(String(b.id??b.roll_number),'en',{numeric:true,sensitivity:'base'})
function syncCalendar(){
 if(busy||activeModal||mobileMenuOpen||session?.admin||day===today())return
 day=today();loaded=null;attendancePeriod=0;focusTopic='';cache=null
 if(ci>=0&&page==='Student profile'&&!c.students.some(a=>a.id===person&&a.enrolled<=day))page='Students'
 render()
}
const topicList=()=>unique(students.flatMap(a=>[...a.topics.values()].map(rs=>rs.at(-1).topic)))
function setFilter(k){go('Students');filter=k;render()}
function rosterActions(){return !session?.admin?null:row(btn('Import Excel or CSV',()=>go('Data management')),main('Add student',()=>go('Add student')))}
function empty(){return box('empty',h('img',{src:'radar.svg',alt:'',width:42}),h('h2',null,'No students yet'),rosterActions())}
function categoryStrip(){
 return box('bands',...bands.slice(0,3).map((label,i)=>btn([chip(label,colors[i]),h('big',null,students.filter(a=>a.band===i).length),sm('View students')],()=>setFilter(label),'band')))
}
function matching(a){return (!filter||filter==='All students'||bands[a.band]===filter)&&(a.name+' '+a.id).toLowerCase().includes(lower(query))}
function studentLink(a){return link(a.name,()=>go('Student profile',a.id))}
function roster(rows){
 return table(['Roll number','Student','Attendance','Tests','Assignments','Overall','Category','Topic alerts'],rows.map(a=>[a.id,studentLink(a),pct(a.t),pct(a.q),pct(a.a),pct(a.score),band(a),a.gaps.join(', ')||'None']))
}
function filters(){return row(form(v=>{query=v.q;render()},row(input('q',query,{placeholder:'Search name or roll number','aria-label':'Search'}),submit('Search'))),select(['All students',...bands],filter||'All students',k=>{filter=k;render()},'Category'),link('Clear',()=>{filter=query='';render()}))}
function reviewTable(){
 const rows=students.filter(a=>a.flag)
 return panel('Faculty review',rows.length?table(['Roll number','Student','Category','Topic gaps','Status','Evidence'],rows.map(a=>[a.id,studentLink(a),band(a),a.gaps.join(', ')||'None',a.reviewed?'Reviewed':'Awaiting review',link('View evidence',()=>go('Student profile',a.id))])):sm('No active alerts.'))
}
function timeline(id){
 if(!students.length||!students.some(a=>(!id||a.id===id)&&a.score!=null))return sm('No complete performance records yet.')
 const n=Math.min(w,12),points=Array.from({length:n},(_,i)=>{const end=plus(c.start,(w-n+i+1)*7-1);return snapshot(c,end<day?end:day)})
 return graph(points.map((_,i)=>'W'+(w-n+i+1)),[['Class average',points.map(ss=>avg(ss,'score'))],...(id?[['Student score',points.map(ss=>ss.find(a=>a.id===id)?.score)]]:[])])
}
function overview(){
 return [head(greeting(),classroomName(),students.length?rosterActions():null),categoryStrip(),row(sm(students.length+(students.length===1?' student':' students')),link(students.filter(a=>a.band===3).length+' incomplete records',()=>setFilter(bands[3])),link('View alerts',()=>go('Alerts'))),
 students.length?[box('split',panel('Academic progress',timeline()),panel('Classroom summary',...['Attendance','Tests','Assignments','Overall'].map((x,i)=>row(x,b(pct(avg(students,['t','q','a','score'][i]))))))),reviewTable()]:empty()]
}
function addStudent(){
 return [head('Add student',classroomName()),panel('Student details',form(v=>{
 try{const check=validate([layouts.Roster,[v.roll,v.name]],c,day,'Roster')
 if(check.errors.length)throw Error(check.errors[0])
 save({kind:'Roster',rows:check.rows},'Student added','Students')
 }catch(e){notice(e.message)}
 },box('equal',field('Roll number',req('roll','',{maxLength:50})),field('Full name',req('name'))),row(btn('Cancel',()=>go('Students')),submit('Save student'))))]
}
function radar(){
 return [head('Classroom radar',classroomName()),filters(),row(...bands.map((v,i)=>chip(v,colors[i]))),
 box('panel',box('grid',students.map(a=>h('button',{key:a.id,className:colors[a.band],disabled:!matching(a),title:a.name+' · '+bands[a.band],onClick:()=>go('Student profile',a.id)},b(a.id),sm(pct(a.score)),a.gaps.length?'!':null)))),roster(students.filter(matching))]
}
function bulkPage(){
 function choose(k){go('Data management');kind=k;render()}
 const allowed=session?.admin?['Roster','Test','Assignment','Final']:['Test','Assignment','Final'];if(!allowed.includes(kind))kind=allowed[0]
 const header=layouts[kind],template=[header,...(kind==='Roster'?[]:students.map(a=>[a.id]))]
 const when=kind==='Roster'?'':kind==='Attendance'||w>=7||kind==='Final'?day:'Week '+w
 async function read(e){
 const file=e.target.files[0];loaded=null
 if(!file)return
 e.target.value='';render()
 await task(async()=>{
 const values=await readFile(file)
 loaded={...validate(values,c,day,kind),matrix:values,name:file.name}
 render()
 })
 }
 function apply(){
 const u=loaded
 if(!u||u.errors.length||u.date!==day||u.kind!==kind)return
 if(u.updates&&!confirm('Replace '+u.updates+' existing records?'))return
 save({kind,rows:u.rows,source:u.name.toLowerCase().endsWith('.xlsx')?'xlsx':'csv',replace:!!u.updates},'Imported '+u.rows.length+' records',kind==='Roster'?'Students':'Data management')
 }
 return [head('Data management',classroomName()),panel('Import records',row(...allowed.map(k=>btn(k,()=>choose(k),k===kind?'active':''))),
 row(b(kind+' '+when),row(btn('Excel template',()=>exportExcel(kind,template)),btn('CSV template',()=>download(kind,template)))),
 sm('First worksheet · '+header.join(' / ')+(kind==='Attendance'?' · Use Present or Absent':'')+(kind!=='Roster'?' · Import applies to the selected period only.':'')),
 field('Choose Excel or CSV',h('input',{type:'file',key:day+kind,accept:'.xlsx,.csv',onChange:read}))),
 loaded&&modalPanel('Review import',()=>{loaded=null;render()},txt(loaded.name+' · '+loaded.rows.length+' valid rows · '+loaded.updates+' replacements'),...loaded.errors.slice(0,30).map(x=>box('bad',x)),table(header,loaded.rows.slice(0,15).map(r=>kind==='Roster'?[r.id,r.name]:kind==='Attendance'?[r.id,r.value?'Present':'Absent']:[r.id,r.value,r.max,...(kind==='Final'?[]:[r.topic])])),row(btn('Cancel',()=>{loaded=null;render()}),main('Confirm import',apply,!!loaded.errors.length))),
 panel('Import history',table(['File','Type','Period','Rows'],c.imports.map(r=>[r.name,r.kind,r.when,r.n])))]
}
const weekdays=['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY']
const periodTimes=['9:00–9:50 AM','9:50–10:40 AM','11:00–11:50 AM','11:50 AM–12:40 PM','1:40–2:30 PM','2:30–3:20 PM','3:20–4:10 PM','4:10–5:00 PM']
const gridPeriods=Array.from({length:8},(_,i)=>'P'+(i+1))
function parseTimetable(matrix){
 if(!matrix.length||gridPeriods.some((p,i)=>String(matrix[0][i+1]??'').trim().toUpperCase()!==p))throw Error('Use the uploaded Timetable.xlsx format: P1 to P8 across the first row.')
 const seen=new Set(),rows=[]
 for(const row of matrix.slice(1)){
  if(!row.some(v=>String(v??'').trim()))continue
  const label=String(row[0]??'').trim().toUpperCase(),d=weekdays.slice(0,6).findIndex(x=>x===label||x.slice(0,3)===label)+1
  if(!d||seen.has(d))throw Error('Invalid or repeated weekday. Use Monday to Saturday.')
  seen.add(d)
  if(row.slice(9).some(v=>String(v??'').trim()))throw Error('Unexpected data beyond period P8.')
  for(let i=1;i<=8;i++){const subject=String(row[i]??'').trim().toUpperCase();if(subject)rows.push({weekday:d,period_no:i,subject})}
 }
 if(seen.size!==6)throw Error('Include all six weekdays, Monday to Saturday.')
 return rows
}
function attendancePage(){
 const weekday=(new Date(day+'T12:00:00').getDay()+6)%7+1
 const periods=unique([...(c.timetable||[]).filter(r=>r.weekday===weekday).map(r=>r.period_no),...c.records.filter(r=>r.kind==='Attendance'&&r.date===day&&r.period>0).map(r=>r.period)]).sort((a,b)=>a-b)
 if(!periods.includes(attendancePeriod))attendancePeriod=periods[0]||0
 const existing=c.records.filter(r=>r.kind==='Attendance'&&r.date===day&&r.period===attendancePeriod)
 const countText=(present,absent)=>present+' present · '+absent+' absent · '+Math.max(0,students.length-present-absent)+' unmarked'
 function updateCount(form){const status=form.querySelector('[data-attendance-count]');if(status)status.textContent=countText(form.querySelectorAll('[data-attend="P"]:checked').length,form.querySelectorAll('[data-attend="A"]:checked').length)}
 const setAll=(e,present)=>{const form=e.target.closest('form');for(const el of form.querySelectorAll('[data-attend]'))el.checked=e.target.checked&&el.dataset.attend===(present?'P':'A');for(const el of form.querySelectorAll('[data-master]'))if(el!==e.target)el.checked=false;updateCount(form)}
 function change(e){if(e.target.checked)for(const el of e.target.closest('tr').querySelectorAll('[data-attend]'))if(el!==e.target)el.checked=false;for(const el of e.target.closest('form').querySelectorAll('[data-master]'))el.checked=false;updateCount(e.target.closest('form'))}
 function submitAttendance(v){
 const rows=students.flatMap((a,i)=>v['p'+i]?[{id:a.id,value:1}]:v['a'+i]?[{id:a.id,value:0}]:[])
 if(rows.length!==students.length)return notice('Mark every student present or absent.')
 save({period:attendancePeriod,rows},'Attendance saved.')
 }
 const control=(a,i,present)=>h('input',{type:'checkbox',className:'attendance-check',name:(present?'p':'a')+i,'aria-label':a.name+(present?' present':' absent'),'data-attend':present?'P':'A',defaultChecked:existing.some(r=>r.id===a.id&&r.value===+present),onChange:change})
 return [head('Attendance',classroomName()),
 panel('Scheduled periods',row(b(day),h('nav',{className:'period-options','aria-label':'Scheduled periods'},...periods.map(p=>btn(['P'+p,sm(periodTimes[p-1]||'Recorded period')],()=>{attendancePeriod=p;render()},'period-option '+(p===attendancePeriod?'active':'')))))),
 !periods.length?txt('No periods scheduled for this date.'):!students.length?empty():box('panel',h('form',{key:day+'-'+attendancePeriod+'-'+session.version,onSubmit:e=>{e.preventDefault();submitAttendance(Object.fromEntries(new FormData(e.currentTarget)))}},
 row(field('All present',h('input',{type:'checkbox','data-master':'P',className:'attendance-check',onChange:e=>setAll(e,true)})),field('All absent',h('input',{type:'checkbox','data-master':'A',className:'attendance-check',onChange:e=>setAll(e,false)}))),
 h('p',{className:'attendance-count','data-attendance-count':true,'aria-live':'polite'},countText(students.filter(a=>existing.some(r=>r.id===a.id&&r.value===1)).length,students.filter(a=>existing.some(r=>r.id===a.id&&r.value===0)).length)),
 table(['Roll number','Student','Present','Absent'],students.map((a,i)=>[a.id,a.name,control(a,i,true),control(a,i,false)])),submit('Save attendance')))]
}
function records(){
 const k=activeType,when=slot(c,day,k),weekly=w<=6&&k!=='Final'
 const available=c.records.filter(r=>r.kind===k&&r.date===when)
 const previous=available.filter(r=>lower(r.topic)===lower(focusTopic))
 function submitMarks(v){
 let changes=[]
 try{
 if(k!=='Final'&&!v.topic.trim())throw Error('Enter a topic.')
 for(let [i,a] of students.entries()){
 let value=v['v'+i],old=previous.find(r=>r.id===a.id)
 if(value===''){
 if(old)changes.push({...old,value:null})
 continue
 }
 const valid=validate([layouts[k],[a.id,value,v.max,v.topic]],c,day,k)
 if(valid.errors.length)throw Error(a.id+' · '+valid.errors[0].split(' · ')[1])
 changes.push(valid.rows[0])
 }
 if(!changes.length)throw Error('Enter at least one record.')
 if(changes.some(r=>r.value===null)&&!confirm('Remove the marks you cleared?'))return
 if(k!=='Final'&&!focusTopic&&available.some(r=>lower(r.topic)===lower(v.topic)))throw Error('Select the existing topic to edit it.')
 save({kind:k,rows:changes,replace:true},k+' saved')
 }catch(e){notice(e.message)}
 }
 return [head('Assessments',(weekly?'Weekly · Week '+w:'Daily · '+day)+' · '+c.subject,btn('Import file',()=>{go('Data management');kind=k;render()})),
 row(row(...['Test','Assignment','Final'].map(x=>btn(x==='Final'?'Final grades':x,()=>{activeType=x;focusTopic='';render()},x===k?'active':''))),k!=='Final'&&select(['New topic',...unique(available.map(r=>r.topic))],focusTopic||'New topic',v=>{focusTopic=v==='New topic'?'':v;render()},'Edit topic')),
 box('panel',form(submitMarks,
 box('equal',k!=='Final'&&field('Topic',req('topic',focusTopic,{readOnly:!!focusTopic})),field('Maximum marks',req('max',previous[0]?.max??'',{type:'number',min:.01,step:.01}))),
 table(['Roll number','Student','Marks obtained'],students.map((a,i)=>{
 const r=previous.find(r=>r.id===a.id)
 return [a.id,a.name,input('v'+i,r?.value??'',{type:'number',min:0,step:.01,'aria-label':a.name})]})),submit('Save '+k.toLowerCase())))]
}
function profile(){
 const a=student
 return [head(a.name,'Roll number '+a.id+' · '+c.subject,band(a),a.flag&&!a.reviewed?main('Confirm evidence review',()=>save({action:'review',ids:[a.id]},'Review saved')):main('Plan intervention',()=>planFor([a.id],a.gaps[0]))),
 strip(...['Overall','Attendance','Tests','Assignments'].map((k,i)=>metric(k,pct([a.score,a.t,a.q,a.a][i])))),
 box('equal',panel('Academic progress',timeline(a.id)),panel('Topic history',...[...a.topics.values()].map(rs=>row(b(rs.at(-1).topic),rs.slice(-2).map(x=>pct(x.percent)).join(' → '))),a.gaps.length?chip('Repeated difficulty · '+a.gaps.join(', '),'gold'):sm('No repeated difficulty recorded.'))),
 panel('Academic history',table(['Period','Type','Topic','Result'],a.rows.slice().reverse().map(r=>[r.date,r.kind==='Attendance'?(r.period?'Attendance · Period '+r.period:'Attendance · Legacy daily'):r.kind,r.topic||'N/A',r.kind==='Attendance'?r.value?'Present':'Absent':r.value+' / '+r.max]))),
 panel('Faculty notes',...c.notes.filter(n=>n.id===a.id&&n.date<=day).map(n=>txt(n.date+' · '+n.text)),form(v=>{if(v.note.trim())save({action:'note',ids:[a.id],fields:{body:v.note}},'Note saved')},field('Note',h('textarea',{name:'note',required:true})),submit('Save note')))]
}
function planFor(ids,k){go('Plan intervention');reviewGroup=ids;focusTopic=k||'';render()}
function gaps(){
 const topics=topicList()
 return [head('Learning gaps',classroomName()),topics.length?panel('Topic mastery',table(['Topic','Assessed','Repeated gaps','Reviewed group'],topics.map(k=>{
 const flagged=students.filter(a=>a.gaps.some(t=>lower(t)===lower(k))),ids=flagged.filter(a=>a.reviewed).map(a=>a.id)
 return [k,students.filter(a=>a.topics.has(lower(k))).length,flagged.length,btn('Plan for '+ids.length,()=>planFor(ids,k),'',!ids.length)]
 }))):sm('No assessments recorded.'),reviewTable()]
}
function planner(){
 const members=students.filter(a=>reviewGroup.includes(a.id))
 return [head('Plan intervention',members.map(a=>a.id+' · '+a.name).join(', ')),panel('Support plan',form(v=>{
 if(v.due<v.start)return notice('Select a reassessment date after support starts.')
 if(!v.topic.trim()||!v.activity.trim())return notice('Enter the topic and activity.')
 save({action:'plan',ids:members.map(a=>a.id),fields:v},'Support plan saved','Interventions')
 },box('equal',field('Topic',req('topic',focusTopic)),field('Type',choice('type',['Focused practice','Mentoring','Group revision','Extension activity']))),field('Activity',h('textarea',{name:'activity',required:true})),box('equal',field('Start date',req('start',day,{type:'date',min:day})),field('Reassessment date',req('due','',{type:'date',min:day}))),row(btn('Cancel',()=>go('Interventions')),submit('Create intervention'))))]
}
function tracker(){
 const plans=c.plans.filter(p=>p.created<=day&&students.some(a=>a.id===p.id))
 return [head('Interventions',classroomName(),btn('Select student',()=>go('Students'))),!plans.length&&sm('No interventions scheduled.'),plans.map(p=>panel(row(p.topic,row(b(p.id),studentLink(students.find(a=>a.id===p.id)))),txt(p.activity),sm(p.type+' · '+p.start+' · Reassessment '+p.due+' · Baseline '+pct(p.base)),
 p.done&&p.done<=day?row(b('Reassessment '+pct(p.result)+(p.base!=null?' · Change '+round(p.result-p.base)+' percentage points':'')),p.closed?chip('Completed','green'):btn('Complete plan',()=>save({action:'close',ids:[p.id],fields:{plan_id:p.key}},'Plan completed'))):day>=p.start&&!p.done?form(v=>save({action:'reassess',ids:[p.id],fields:{plan_id:p.key,result:+v.result}},'Reassessment saved'),row(field('Reassessment (%)',req('result','',{type:'number',min:0,max:100,step:.01})),submit('Record result'))):sm('Scheduled')))]
}

function screens(){
 if(!session.admin&&day<c.start&&page!=='Settings')return [head(page,classroomName()),panel('Class has not started',txt('Week 1 starts '+c.start))]
 if(page==='Overview')return overview()
 if(page==='Settings'&&session.admin)return [head('Administrator',session.email),panel('Classroom access',txt(classroomName()),datePicker(),btn('Admin dashboard',()=>go('Classrooms'))),panel('Account security',main('Change password',openPasswordChange))]
 if(page==='Settings')return [head('Faculty settings',session.email),panel(account.name,txt(classroomName()),sm('Week 1 starts '+c.start)),panel('Account security',main('Change password',openPasswordChange))]
 if(page==='Data management')return bulkPage()
 if(page==='Add student'&&session.admin)return addStudent()
 if(page==='Attendance')return attendancePage()
 if(!students.length)return [head(page==='Students'?'Students list':page,classroomName()),empty()]
 switch(page){
 case 'Students':return [head('Students list',classroomName(),rosterActions()),filters(),roster(students.filter(matching))]
 case 'Student profile':return profile()
 case 'Classroom radar':return radar()
 case 'Learning gaps':return gaps()
 case 'Attendance':return attendancePage()
 case 'Assessments':return records()
 case 'Alerts':return [head('Academic alerts',classroomName()),categoryStrip(),reviewTable()]
 case 'Interventions':return tracker()
 case 'Plan intervention':return planner()
 default:return head('Page unavailable','',btn('Overview',()=>go('Overview')))
 }
}
function setMobileMenu(open){
 if(busy||activeModal)return
 mobileMenuOpen=open;render()
 const target=open?'.mobile-close':'.mobile-menu'
 document.querySelector(target)?.focus({preventScroll:true})
}
function shell(){
 const nav=p=>{
  const current=p===page||(p==='Students'&&page==='Student profile')
  return h('button',{type:'button',onClick:()=>go(p),className:'nav '+(current?'active':''),'aria-current':current?'page':undefined},icon(pageIcons[p]),p==='Students'?'Students list':p)
 }
 return box('shell',h('aside',{id:'class-navigation',className:mobileMenuOpen?'sidebar-open':''},brand(),btn('Close menu',()=>setMobileMenu(false),'mobile-close'),btn([b(c.subject),sm(years[c.year-1]+' · '+c.dept+' · '+c.section)],()=>go('Classrooms'),'classselect'),
 h('nav',{className:'sidebar-navigation','aria-label':'Classroom navigation'},...menuGroups.map(group=>box('nav-group',...group.map(nav))))),
 mobileMenuOpen&&h('button',{type:'button',className:'mobile-shade','aria-label':'Close menu',tabIndex:-1,onClick:()=>setMobileMenu(false)}),
 box('content',h('header',null,h('button',{type:'button',className:'mobile-menu','aria-expanded':mobileMenuOpen,'aria-controls':'class-navigation',onClick:()=>setMobileMenu(!mobileMenuOpen)},'☰ Menu'),navigationButtons(),chip(day<c.start?'Not started':'Week '+w,'green'),h('time',{className:'calendar-today',dateTime:today()},calendarLabel()),btn('Refresh',()=>task(async()=>{await loadClass(ci);go('Overview')})),accountControls()),h('main',{id:'main-content',tabIndex:-1,key:[ci,page,page==='Student profile'?person:'',day,activeType,focusTopic,session.version].join('|')},screens())))
}
let cache=null
function useServerSnapshot(){
 if(!client||ci<0||!session||day<c.start)return
 const key=[session.uid,session.version,c.uuid,day].join('|')
 if(cache?.key!==key){
  const request={key};cache=request
  client.rpc('edu_snapshot',{p_class:c.uuid,p_day:day}).then(({data,error})=>{
   if(cache!==request)return
   if(error||!Array.isArray(data))return notice('Server scores unavailable. Showing local calculations.')
   request.rows=new Map(data.map(r=>[r.roll_number,r]))
   if(!busy&&!activeModal&&!mobileMenuOpen&&!['Attendance','Assessments','Plan intervention','Add student','Data management','Interventions'].includes(page)&&!document.querySelector('textarea:focus,input:focus'))render()
  }).catch(()=>{if(cache===request)notice('Server scores unavailable. Showing local calculations.')})
 }
 if(!cache.rows)return
 for(const a of students){
  const r=cache.rows.get(a.id)
  if(!r)continue
  a.score=r.score;a.band=bands.indexOf(r.category);a.reviewed=r.reviewed
  a.gaps=r.gaps.map(k=>a.topics.get(k)?.at(-1).topic||k);a.flag=a.band===2||a.gaps.length>0
 }
}
// Animate navigation, not background data refreshes or form edits.
let renderedView=null
const motionAllowed=()=>!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
function render(){
 syncNavigationScope();series=[];document.title=page+' | EduRadar'
 if(ci>=0){c=account.classes[ci];w=weekOf(c,day);students=snapshot(c,day).sort(rollOrder);useServerSnapshot();student=students.find(a=>a.id===person);if(page==='Student profile'&&!student)page='Students'}
 const previousModal=activeModal
 modalView=null
 const screen=page==='Faculty registration'?register():!account?loginPage():ci<0?classroomPage():shell()
 if(passwordChangeOpen&&session&&account)passwordChangeDialog()
 if(modalView&&!previousModal)modalReturnFocus=document.activeElement
 activeModal=modalView
 const tree=h('div',{key:authKey},h('div',{className:'page-surface'},account&&ci>=0&&h('a',{href:'#main-content',className:'skip-link'},'Skip to main content'),screen),activeModal?.tree)

 if(root)ReactDOM.flushSync(()=>root.render(tree));else mount.replaceChildren(tree)
 refreshLocks()
 if(activeModal&&activeModal.label!==previousModal?.label){
  if(!busy)mount.querySelector('.modal-card')?.focus({preventScroll:true})
 }else if(previousModal&&!activeModal){
  if(!busy&&modalReturnFocus?.isConnected)modalReturnFocus.focus({preventScroll:true})
  modalReturnFocus=null
 }
 if(!activeModal)paint()
 const view=JSON.stringify([page,ci,page==='Student profile'?person:null,session?.manager?managerTab:null,session?.manager?managerSection:null])
 if(renderedView!==null&&view!==renderedView){
  // Keep the sidebar and the SVG spiral stable; only the incoming page content fades.
  if(!activeModal&&motionAllowed())animateOnce(mount.querySelector('.auth, .content main, .setup'),[{opacity:.76},{opacity:1}],{duration:160,easing:'ease-out'})
 }
 renderedView=view
}
let directory=[],allClasses=[],adminFilter='',adminAssign=''
async function reloadAdmin(){
 const people=await rpc('admin_directory',{})
 const list=[]
 for(let offset=0;;offset+=500){
  const rows=await result(client.from('edu_classrooms').select('*').order('subject').order('id').range(offset,offset+499))
  list.push(...rows);if(rows.length<500)break
 }
 directory=people;allClasses=list
}
function managerEntry(){
 const recover=page==='Manager recovery'
 const sign=v=>task(async()=>{
 const email=lower(v.email)
 if(recover){await result(client.auth.resetPasswordForEmail(email,{redirectTo:location.protocol==='file:'?'http://localhost:3000':location.origin+location.pathname}));go('Manager login');return notice('Check your email for the password reset link.')}
 const {user}=await result(client.auth.signInWithPassword({email,password:v.password}))
 try{
 if(!await rpc('claim_manager',{}))throw Error('Manager access is unavailable for this account.')
 clearManagerState();await Promise.all([loadCatalogue(),managerReload()]);session={uid:user.id,email:user.email,manager:true,version:1};account={name:'Manager',classes:[]};go('Classrooms')
 }catch(e){await client.auth.signOut({scope:'local'});throw e}
 })
 return box('entry',loginBrandRail(),
 box('authside',loginStars(true),radarArt(true),box('auth',sm('MANAGER'),title(page),authForm(sign,authEmail('Manager email'),!recover&&passwordField(),submit(recover?'Send recovery link':'Sign in as manager',!client),!recover&&box('auth-links',link('Forgot password?',()=>go('Manager recovery')))),recover&&link('Back to manager login',()=>go('Manager login')),btn('Back to faculty login',()=>go('Faculty login'),'admin-entry'))))
}
let managerSections=[],managerFaculty=[],managerAssignments=[],managerSection=null,managerTab='Sections',managerGrid=[],managerDraft={},managerStudentEdit=null,managerFacultyEdit=null,managerTeaching=null,facultySelection=new Set(),managerSectionQuery='',managerFacultyQuery='',managerStudentQuery=''
function clearManagerState(){studentBin=[];studentChecks.clear();binQuery='';managerSections=[];managerFaculty=[];managerAssignments=[];managerStudents=[];managerGrid=[];managerPreview=null;managerSection=null;managerDraft={};managerStudentEdit=managerFacultyEdit=managerTeaching=null;managerTab='Sections';facultySelection.clear();managerSectionQuery=managerFacultyQuery=managerStudentQuery=''}
const sectionKey=s=>[s.department,s.year_no,s.section].join('|')
const selectedSection=()=>managerSections.find(s=>sectionKey(s)===managerSection)
const sectionParams=s=>({p_dept:s.department,p_year:s.year_no,p_section:s.section})
async function managerReload(){
 [managerSections,managerFaculty,studentBin]=await Promise.all([rpc('manager_sections',{}),rpc('manager_faculty',{}),rpc('student_bin',{p_action:'list',p_items:[],p_confirm:''})]);studentChecks.clear()
 if(managerSection&&!selectedSection())managerSection=null
}
async function managerOpen(s){
 const params=sectionParams(s)
 const [roster,assignments,grid]=await Promise.all([rpc('manager_roster',params),rpc('manager_assignments',params),rpc('manager_timetable',params)])
 if(managerSection!==sectionKey(s))managerStudentQuery=''
 managerSection=sectionKey(s);managerPreview=null;managerStudentEdit=null
 studentChecks.clear();managerStudents=roster.sort(rollOrder);managerAssignments=assignments;managerGrid=grid;render()
}
const managerName=id=>managerFaculty.find(f=>f.owner_id===id)?.full_name||'Faculty unavailable'
const searchMatch=(q,...fields)=>lower(q).split(/\s+/).filter(Boolean).every(word=>lower(fields.join(' ')).includes(word))
function managerSearch(label,value,change,shown,total){
 return box('manager-search',h('input',{type:'search',value,placeholder:label,'aria-label':label,onChange:e=>change(e.target.value)}),h('small',{'aria-live':'polite'},shown+' of '+total+' records'),value&&link('Clear',()=>change('')))
}
function managerHome(){
 const sel=selectedSection(),refresh=()=>task(async()=>{await Promise.all([managerReload(),loadCatalogue()]);if(selectedSection())await managerOpen(selectedSection());else render()})
 const tab=k=>{if(managerTab===k&&!managerSection)return;managerSection=null;managerTab=k;studentChecks.clear();binQuery='';managerFacultyQuery='';managerStudentEdit=managerFacultyEdit=managerTeaching=null;managerPreview=null;facultySelection.clear();render()}
 const branches=departmentsFor(managerDraft.year)
 const matchingSections=managerSections.filter(x=>searchMatch(managerSectionQuery,years[x.year_no-1],x.department,x.section,x.archived?'Archived':'Active'))
 return box('setup manager-setup',row(brandedNavigation(),row(btn('Refresh',refresh),accountControls())),head('Manager dashboard',''),
 row(h('div',{className:'manager-tabs',role:'group','aria-label':'Manager views'},...['Sections','Faculty'].map(k=>btn(k,()=>tab(k),managerTab===k?'active':'',false,{'aria-pressed':managerTab===k}))),btn([h('svg',{viewBox:'0 0 24 24',width:18,height:18,fill:'none',stroke:'currentColor',strokeWidth:1.7,'aria-hidden':true},h('path',{d:'M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7m4-7v7'})),'Recycle bin ('+(studentBin.length+managerFaculty.filter(f=>f.archived).length)+')'],()=>tab('Recycle bin'),'bin-button '+(managerTab==='Recycle bin'?'active':''),false,{'aria-pressed':managerTab==='Recycle bin'})),
 managerTab==='Recycle bin'?[panel('Students ('+studentBin.length+')',studentActions(studentBin,true)),managerFacultyPage()]:managerTab==='Faculty'?managerFacultyPage():sel?[row(btn('← All sections',()=>{managerSection=null;managerStudentEdit=null;managerPreview=null;render()})),managerSectionDetails(sel)]:[
 panel('Add section',form(v=>task(async()=>{
  if(!v.section.trim())throw Error('Enter a section name.')
  if(!subjectsFor(v.year,v.dept).length)throw Error('Choose a branch with subjects for this year.')
  const existing=managerSections.find(x=>x.department===v.dept&&x.year_no===years.indexOf(v.year)+1&&x.section===v.section.trim().toUpperCase())
  if(existing)throw Error(existing.archived?'This section is archived. Open Manage to restore it.':'This section already exists. Open Manage to edit it.')
  await rpc('manager_create_section',{p_dept:v.dept,p_year:years.indexOf(v.year)+1,p_section:v.section,p_start:v.start})
  managerDraft={};await managerReload();const found=managerSections.find(x=>x.department===v.dept&&x.year_no===years.indexOf(v.year)+1&&x.section===v.section.trim().toUpperCase());if(found)await managerOpen(found);notice('Section created.')
 }),box('manager-create',field('Year',choice('year',years,managerDraft.year,e=>{managerDraft.year=e.target.value;managerDraft.dept='';render()})),
 field('Branch',choice('dept',branches,managerDraft.dept,e=>{managerDraft.dept=e.target.value;render()},managerDraft.year?(branches.length?'Select branch':'No subjects available'):'Select year first',!branches.length)),
 field('Section',req('section','',{maxLength:25})),field('Week 1 starts',req('start',today(),{type:'date',min:'2000-01-01',max:'2100-01-01'})),
 submit('Add section',!branches.includes(managerDraft.dept))),managerDraft.year&&!branches.length&&sm('No branches have subjects for this year. Check the catalogue and refresh.'))),
 panel('Sections',!managerSections.length&&txt('No classes available'),!!managerSections.length&&managerSearch('Search sections by year, branch or section',managerSectionQuery,q=>{managerSectionQuery=q;render()},matchingSections.length,managerSections.length),table(['Year','Branch','Section','Week 1','Status','Action'],matchingSections.map(x=>[years[x.year_no-1],x.department,x.section,x.starts_on,x.archived?'Archived':'Active',btn('Manage',()=>task(()=>managerOpen(x)),sectionKey(x)===managerSection?'active':'')]))),
 panel('Weekly timetable',txt(managerSections.some(s=>!s.archived)?'Select a registered class to view its timetable.':'No classes available'))
 ])
}
let studentBin=[],binQuery='',studentChecks=new Set()
const studentKey=a=>JSON.stringify([a.department,a.year_no,a.section,a.roll_number])
function studentActions(list,bin){
 const visible=list.filter(a=>!bin||searchMatch(binQuery,a.department,years[a.year_no-1],a.section,a.roll_number,a.student_name))
 const selected=visible.filter(a=>studentChecks.has(studentKey(a)))
 const check=(label,checked,fn)=>h('input',{type:'checkbox',className:'faculty-check','aria-label':label,checked,onChange:e=>{fn(e.target.checked);render()}})
 const toggle=(a,on)=>on?studentChecks.add(studentKey(a)):studentChecks.delete(studentKey(a))
 const act=(items,action)=>task(async()=>{
  if(!items.length)return
  const names=items.map(a=>a.department+' / '+years[a.year_no-1]+' / '+a.section+' / '+a.roll_number+' — '+a.student_name)
  const purge=action==='purge'
  const warning=purge?'Permanently delete these students and their attendance, grades, notes and interventions from every subject in the listed sections? This cannot be undone.':action==='archive'?'Move these students to the recycle bin? Academic records will be retained.':'Restore these students to their original sections?'
  if(!confirm(warning+'\n\n'+names.join('\n')))return
  await rpc('student_bin',{p_action:action,p_items:items.map(({department,year_no,section,roll_number,student_name,version})=>({department,year_no,section,roll_number,student_name,version})),p_confirm:purge?'DELETE':''})
  studentChecks.clear()
  try{await managerReload();if(selectedSection())await managerOpen(selectedSection());else render()}
  catch{notice('Changes saved. Refresh to reload the list.','error');return}
  notice(items.length+(purge?' permanently deleted.':bin?' restored.':' moved to the recycle bin.'))
 })
 const actions=items=>row(btn(bin?'Restore selected':'Move selected to bin',()=>act(items,bin?'restore':'archive'),'',!items.length),bin&&btn('Delete selected permanently',()=>act(items,'purge'),'danger-button',!items.length))
 return [bin&&list.length>0&&managerSearch('Search by section, year, branch, roll number or name',binQuery,q=>{binQuery=q;studentChecks.clear();render()},visible.length,list.length),
 visible.length>0&&row(sm(selected.length+' selected'),actions(selected)),
 visible.length?table([check('Select all shown students',selected.length===visible.length,on=>visible.forEach(a=>toggle(a,on))),...(bin?['Class']:[]),'Roll number','Student','Actions'],visible.map(a=>[
 check('Select '+a.roll_number+' '+a.student_name,studentChecks.has(studentKey(a)),on=>toggle(a,on)),
 ...(bin?[a.department+' · '+years[a.year_no-1]+' · '+a.section]:[]),a.roll_number,a.student_name,
 bin?row(link('Restore',()=>act([a],'restore')),btn('Delete permanently',()=>act([a],'purge'),'danger-button')):row(link('Edit',()=>{managerStudentEdit=a.roll_number;render()}),link('Move to bin',()=>act([a],'archive')))
 ])):txt(bin&&!list.length?'No students in the recycle bin.':'No matching students.')]
}
function managerFacultyPage(){
 const bin=managerTab==='Recycle bin',available=managerFaculty.filter(f=>f.archived===bin),rows=available.filter(f=>searchMatch(managerFacultyQuery,f.full_name,f.email)),editing=!bin&&available.find(f=>f.owner_id===managerFacultyEdit)
 const selected=rows.filter(f=>facultySelection.has(f.owner_id)).map(f=>f.owner_id)
 const toggle=(id,checked)=>{if(checked)facultySelection.add(id);else facultySelection.delete(id);render()}
 const reload=async()=>{facultySelection.clear();managerFacultyEdit=managerTeaching=null;await managerReload();if(selectedSection())await managerOpen(selectedSection());else render()}
 const batch=(ids,action)=>task(async()=>{
  if(!ids.length)return
  const names=rows.filter(f=>ids.includes(f.owner_id)).map(f=>f.full_name)
  const label=names.length===1?names[0]:names.length+' faculty members'
  if(action==='purge'){
   if(!confirm('Permanently delete '+label+'? Their login accounts, teaching assignments and associated attendance, marks and notes will be removed. Shared class rosters will remain. This cannot be undone.'))return
  }else if(action==='archive'){
   if(!confirm('Move '+label+' to the recycle bin? Their assignments will be archived and records retained.'))return
  }
  await rpc('manager_'+action+'_faculty',{p_faculty:ids,...(action==='purge'?{p_confirmation:'DELETE'}:{})})
  await reload();notice(action==='purge'?'Faculty permanently deleted.':action==='archive'?'Faculty moved to recycle bin.':'Faculty restored. Assignments can be restored separately.')
 })
 const check=(checked,label,change)=>h('input',{type:'checkbox',className:'faculty-check',checked,'aria-label':label,onChange:e=>change(e.target.checked)})
 return [panel(bin?'Faculty ('+available.length+')':'Registered faculty',
 !bin&&sm('Choose Assign classes & subjects next to a faculty member. Only active, registered sections are available.'),
 bin&&sm('Archived faculty are unable to access their classrooms. Restore them or permanently remove their account and associated records.'),
 !!available.length&&managerSearch('Search faculty by name or email',managerFacultyQuery,q=>{managerFacultyQuery=q;facultySelection.clear();render()},rows.length,available.length),
 rows.length?row(sm(selected.length+' selected'),row(bin?btn('Restore selected',()=>batch(selected,'restore'),'',!selected.length):btn('Move selected to bin',()=>batch(selected,'archive'),'',!selected.length),bin&&btn('Delete selected permanently',()=>batch(selected,'purge'),'danger-button',!selected.length))):null,
 rows.length?h('div',{className:'faculty-table'},table([check(rows.length>0&&selected.length===rows.length,'Select all faculty',checked=>{facultySelection.clear();if(checked)rows.forEach(f=>facultySelection.add(f.owner_id));render()}),'Name','Email','Actions'],rows.map(f=>[check(facultySelection.has(f.owner_id),'Select '+f.full_name,checked=>toggle(f.owner_id,checked)),f.full_name,f.email,bin?row(link('Restore',()=>batch([f.owner_id],'restore')),btn('Delete permanently',()=>batch([f.owner_id],'purge'),'danger-button')):row(main('Assign classes & subjects',()=>openFacultyTeaching(f.owner_id)),link('Edit',()=>{managerTeaching=null;managerFacultyEdit=f.owner_id;render()}),link('Move to bin',()=>batch([f.owner_id],'archive')))]))):txt(available.length?'No matching faculty.':bin?'No faculty in the recycle bin.':'No registered faculty available.')),
 !bin&&managerTeaching&&facultyTeachingDialog(),
 editing&&modalPanel('Edit faculty',()=>{managerFacultyEdit=null;render()},form(v=>task(async()=>{await rpc('manager_faculty_change',{p_faculty:editing.owner_id,p_name:v.name,p_archived:false});await reload();notice('Faculty updated.')}),field('Full name',req('name',editing.full_name)),row(btn('Cancel',()=>{managerFacultyEdit=null;render()}),submit('Save faculty'))))]
}
// Manager-controlled assignments use registered sections and the existing protected RPC.
async function saveManagerTeaching(s,subject,faculty){
 if(!session?.manager)throw Error('Manager access required.')
 if(!managerSections.some(x=>!x.archived&&sectionKey(x)===sectionKey(s)))throw Error('Select an active registered section.')
 if(!managerFaculty.some(f=>f.owner_id===faculty&&!f.archived))throw Error('Select an active registered faculty member.')
 if(!subjectsFor(years[s.year_no-1],s.department).includes(subject))throw Error('Select a subject from this class’s catalogue.')
 const params=sectionParams(s)
 const current=await rpc('manager_assignments',params)
 const others=current.filter(a=>!a.archived&&a.subject.trim().toUpperCase()===subject&&a.owner_id!==faculty)
 if(others.length&&!confirm('Replace '+unique(others.map(a=>managerName(a.owner_id))).join(', ')+' for '+subject+'? Their existing records will be archived, not transferred.'))return false
 if(!others.length&&current.some(a=>!a.archived&&a.owner_id===faculty&&a.subject.trim().toUpperCase()===subject))return true
 await rpc('manager_assign',{...params,p_subject:subject,p_faculty:faculty,p_replace:!!others.length})
 return true
}
function openFacultyTeaching(id){
 return task(async()=>{
  await Promise.all([managerReload(),loadCatalogue()])
  if(!managerFaculty.some(f=>f.owner_id===id&&!f.archived))throw Error('This faculty account is no longer active. Refresh the list.')
  managerFacultyEdit=null
  const draft={faculty:id,section:'',subject:'',assignments:[],saved:''}
  const available=managerSections.filter(s=>!s.archived)
  if(available.length===1){
   draft.section=sectionKey(available[0])
   draft.assignments=await rpc('manager_assignments',sectionParams(available[0]))
  }
  managerTeaching=draft;render()
 })
}
function facultyTeachingDialog(){
 const draft=managerTeaching,f=managerFaculty.find(x=>x.owner_id===draft.faculty&&!x.archived)
 const sections=managerSections.filter(s=>!s.archived),s=sections.find(x=>sectionKey(x)===draft.section)
 const subjects=s?subjectsFor(years[s.year_no-1],s.department):[]
 const close=()=>{managerTeaching=null;render()}
 const selectSection=key=>task(async()=>{
  const target=sections.find(x=>sectionKey(x)===key)
  if(!target)return
  const assignments=await rpc('manager_assignments',sectionParams(target))
  draft.section=key;draft.subject='';draft.assignments=assignments;draft.saved='';render()
 })
 const save=()=>task(async()=>{
  if(!s||!draft.subject||!f)throw Error('Select a class and subject first.')
  if(!await saveManagerTeaching(s,draft.subject,f.owner_id))return
  draft.saved=draft.subject+' assigned to '+f.full_name+'.'
  draft.subject=''
  try{draft.assignments=await rpc('manager_assignments',sectionParams(s))}
  catch{close();return notice('Assignment saved. Reopen the class to refresh its assignment list.','error')}
  render();notice('Teaching assignment saved.')
 })
 const assigned=subject=>draft.assignments.filter(a=>!a.archived&&a.subject.trim().toUpperCase()===subject)
 const label=x=>years[x.year_no-1]+' · '+x.department+' · Section '+x.section
 return modalPanel('Assign classes & subjects',close,
  f?row(b(f.full_name),sm(f.email)):box('bad','This faculty account is unavailable.'),
  !sections.length?box('bad','No classes available. Register a section in the Sections tab first.'):form(save,
   field('Registered class',h('select',{name:'class',required:true,value:draft.section,onChange:e=>selectSection(e.target.value)},h('option',{value:'',disabled:true},'Select year, branch and section'),sections.map(x=>h('option',{key:sectionKey(x),value:sectionKey(x)},label(x))))),
   field('Subject',h('select',{name:'subject',required:true,disabled:!subjects.length,value:draft.subject,onChange:e=>{draft.subject=e.target.value;draft.saved='';render()}},h('option',{value:'',disabled:true},'Select subject'),subjects.map(subject=>{
    const owners=assigned(subject),status=owners.some(a=>a.owner_id===draft.faculty)?' — Assigned to this faculty':owners.length?' — '+unique(owners.map(a=>managerName(a.owner_id))).join(', '):''
    return h('option',{key:subject,value:subject},subject+status)
   }))),
   s&&!subjects.length&&box('bad','No subjects available for this branch and year. Check the subject catalogue, then refresh.'),
   draft.saved&&h('p',{className:'good',role:'status'},draft.saved),
   row(btn('Done',close),submit('Assign subject',!s||!draft.subject||!f))),
  s&&panel('Current assignments for this faculty in '+label(s),table(['Subject','Status'],draft.assignments.filter(a=>a.owner_id===draft.faculty&&!a.archived).map(a=>[a.subject,'Active'])))
 )
}
function managerSectionDetails(s){
 const params=sectionParams(s),subjects=subjectsFor(years[s.year_no-1],s.department),activeFaculty=managerFaculty.filter(f=>!f.archived)
 const reload=async()=>{await managerReload();if(selectedSection())await managerOpen(selectedSection());else render()}
 const changeSection=(name,archived)=>task(async()=>{
  if(archived&&!s.archived&&!confirm('Archive this section and all active teaching assignments? Records will be retained.'))return
  await rpc('manager_section_change',{...params,p_revision:s.revision,p_name:name,p_archived:archived})
  managerSection=[s.department,s.year_no,name.trim().toUpperCase()].join('|');await reload();notice(archived?'Section archived.':'Section updated.')
 })
 const importRows=rows=>task(async()=>{
  const restores=rows.filter(r=>managerStudents.some(a=>a.roll_number===r.id&&a.archived))
  if(restores.length&&!confirm('Restore '+restores.length+' archived student(s) in this roster?'))return
  await rpc('manager_import',{...params,p_rows:rows.map(r=>rowFor('Roster',r))});await reload();notice('Student roster saved.')
 })
 const changeStudent=(student,name,archived,newRoll=student.roll_number)=>task(async()=>{
  if(archived&&!student.archived&&!confirm('Archive '+student.roll_number+'? Academic records will be retained.'))return
  await rpc('manager_student_change',{...params,p_roll:student.roll_number,p_name:name,p_archived:archived,p_new_roll:newRoll});await reload();notice(archived?'Student archived.':'Student saved.')
 })
 const studentEditing=managerStudents.find(a=>a.roll_number===managerStudentEdit),activeStudents=managerStudents.filter(a=>!a.archived),matchingStudents=activeStudents.filter(a=>searchMatch(managerStudentQuery,a.roll_number,a.student_name,a.archived?'Archived':'Active'))
 const assign=(subject,faculty)=>task(async()=>{
  if(await saveManagerTeaching(s,subject,faculty)){await reload();notice('Teaching assignment saved.')}
 })
 return box('manager-section',
 head(s.department+' · '+years[s.year_no-1]+' · '+s.section,s.archived?'Archived':'Active'),
 panel('Section details',form(v=>changeSection(v.section,s.archived),row(field('Section name',req('section',s.section,{maxLength:25})),submit('Save name'),btn(s.archived?'Restore section':'Archive section',()=>changeSection(s.section,!s.archived))))),
 panel('Teaching assignments',
 !s.archived&&form(v=>assign(v.subject,v.faculty),box('manager-form-row',field('Subject',choice('subject',subjects)),field('Faculty',h('select',{name:'faculty',required:true,defaultValue:''},h('option',{value:'',disabled:true},'Select faculty'),activeFaculty.map(f=>h('option',{key:f.owner_id,value:f.owner_id},f.full_name+' · '+f.email)))),submit('Assign faculty',!subjects.length||!activeFaculty.length))),
 !s.archived&&!subjects.length&&box('bad','No subjects available for this branch and year. Check the subject catalogue, then refresh.'),
 !s.archived&&!activeFaculty.length&&txt('No active faculty available. Ask faculty to complete registration and sign in, then refresh.'),
 table(['Subject','Faculty','Status','Action'],managerAssignments.map(a=>[a.subject,managerName(a.owner_id),a.archived?'Archived':'Active',s.archived?'':a.archived?link('Restore',()=>assign(a.subject.toUpperCase(),a.owner_id)):link('Archive',()=>task(async()=>{if(!confirm('Archive this teaching assignment? Records will be retained.'))return;await rpc('manager_archive_assignment',{p_class:a.id,p_revision:a.revision});await reload();notice('Assignment archived.')}))]))),
 panel('Student roster',
 !s.archived&&form(v=>{try{const check=validate([layouts.Roster,[v.roll,v.name]],{students:[],records:[],start:today()},today(),'Roster');if(check.errors.length)throw Error(check.errors[0]);if(managerStudents.some(a=>a.roll_number===check.rows[0].id))throw Error('Roll number already exists. Use Edit or restore the student from the recycle bin.');importRows(check.rows)}catch(e){notice(e.message)}},box('manager-form-row',field('Roll number',req('roll','',{maxLength:50})),field('Student name',req('name')),submit('Add student'))),
 !s.archived&&row(row(btn('Excel template',()=>exportExcel('Roster',[layouts.Roster])),btn('CSV template',()=>download('Roster',[layouts.Roster]))),field('Upload student data',h('input',{type:'file',accept:'.xlsx,.csv',onChange:e=>{const file=e.target.files[0];if(file)task(async()=>{managerPreview=validate(await readFile(file),{students:[],records:[],start:today()},today(),'Roster');render()})}}))),
 managerPreview&&modalPanel('Review roster',()=>{managerPreview=null;render()},...managerPreview.errors.map(t=>box('bad',t)),table(['Roll number','Student'],managerPreview.rows.map(r=>[r.id,r.name])),row(btn('Cancel',()=>{managerPreview=null;render()}),main('Save roster',()=>importRows(managerPreview.rows),!!managerPreview.errors.length))),
 studentEditing&&modalPanel('Edit student',()=>{managerStudentEdit=null;render()},form(v=>changeStudent(studentEditing,v.name,studentEditing.archived,v.roll),box('manager-form-row',field('Roll number',req('roll',studentEditing.roll_number,{maxLength:50})),field('Student name',req('name',studentEditing.student_name)),row(btn('Cancel',()=>{managerStudentEdit=null;render()}),submit('Save student'))))),
 !!activeStudents.length&&managerSearch('Search students by roll number or name',managerStudentQuery,q=>{managerStudentQuery=q;studentChecks.clear();render()},matchingStudents.length,activeStudents.length),
 s.archived?table(['Roll number','Student'],matchingStudents.map(a=>[a.roll_number,a.student_name])):studentActions(matchingStudents.map(a=>({...s,...a})),false)),
 managerTimetable(s,subjects,reload))
}
function managerTimetable(s,subjects,reload){
 if(s.archived||!managerSections.some(m=>sectionKey(m)===sectionKey(s)&&!m.archived))return panel('Weekly timetable',txt('No classes available'),sm('Register or restore a class before editing its timetable.'))
 const unmatched=managerGrid.filter(x=>!subjects.includes(x.subject))
 function cell(d,p){
  const v=managerGrid.find(x=>x.weekday===d&&x.period_no===p)?.subject||''
  if(s.archived)return v||'—'
  return h('select',{key:d+'-'+p,'aria-label':weekdays[d-1]+' P'+p,title:v||'No scheduled subject',className:v&&!subjects.includes(v)?'unmatched':'',value:v,onChange:e=>{
   managerGrid=managerGrid.filter(x=>x.weekday!==d||x.period_no!==p)
   if(e.target.value)managerGrid.push({weekday:d,period_no:p,subject:e.target.value});render()
  }},h('option',{value:''},'—'),v&&!subjects.includes(v)&&h('option',{value:v},'Match: '+v),...subjects.map(x=>h('option',{key:x,value:x},x)))
 }
 return panel('Weekly timetable',
 !s.archived&&row(btn('Download Timetable.xlsx',downloadTimetableTemplate),field('Upload completed timetable',h('input',{type:'file',accept:'.xlsx',onChange:e=>{const file=e.target.files[0];e.target.value='';if(file)task(async()=>{managerGrid=parseTimetable(await readFile(file));render()})}}))),
 !s.timetable_configured&&sm('No central timetable saved yet. Existing period records are retained.'),
 box('timetable-grid',table(['Day',...gridPeriods.map((p,i)=>box('',b(p),sm(periodTimes[i])))],weekdays.slice(0,6).map((d,i)=>[b(d.slice(0,3)),...gridPeriods.map((_,j)=>cell(i+1,j+1))]))),
 unmatched.length>0&&box('bad','Match these uploaded labels to a catalogue subject or clear them: '+unique(unmatched.map(x=>x.subject)).join(', ')),
 !s.archived&&main('Save timetable',()=>task(async()=>{
  if(!managerGrid.length&&!confirm('This timetable is empty. Clear all scheduled periods for this section?'))return
  if(managerGrid.length&&!confirm('Replace this section’s weekly timetable? Existing attendance and academic records will be retained.'))return
  await rpc('manager_save_timetable',{...sectionParams(s),p_revision:s.revision,p_rows:managerGrid});await reload();notice('Timetable saved.')
 }),!!unmatched.length))
}
function adminEntry(){
 const recover=page==='Admin recovery'
 const submitAdmin=v=>task(async()=>{
 if(!EDU.adminEnabled)return notice("Administrator access is pending activation.")
 requireClient()
 const email=lower(v.email)
 if(recover){
  await result(client.auth.resetPasswordForEmail(email,{redirectTo:location.protocol==='file:'?'http://localhost:3000':location.origin+location.pathname}))
  go('Admin login');return notice('Check your email for the password reset link.')
 }
 const {user}=await result(client.auth.signInWithPassword({email,password:v.password}))
 try{
  if(!await rpc('claim_admin',{}))throw Error('Administrator access requires the reserved, verified email address.')
  await reloadAdmin()
  session={uid:user.id,email:user.email,admin:true,version:1}
  account={name:'Administrator',classes:[]}
  go('Classrooms')
 }catch(error){
  await client.auth.signOut({scope:'local'})
  if(error.message.includes('edu_claim_admin'))throw Error('Admin access has not been activated in this project.')
  throw error
 }
 })
 return box('entry',loginBrandRail(),
 box('authside',loginStars(true),radarArt(true),box('auth',sm('ADMINISTRATOR'),title(page),!EDU.adminEnabled&&sm('Administrator access is pending activation.'),
 authForm(submitAdmin,authEmail('Admin email'),
 !recover&&passwordField('password','Password'),
 submit(recover?'Send recovery link':'Sign in as admin',!client||!EDU.adminEnabled),EDU.adminEnabled&&!recover&&box('auth-links',link('Forgot password?',()=>go('Admin recovery')))),
 recover&&link('Back to admin login',()=>go('Admin login')),
 btn('Back to faculty login',()=>go('Faculty login'),'admin-entry'),!client&&txt('Connection unavailable. Check your internet connection and reload.'))))
}
function adminHome(){
 const personFor=id=>directory.find(a=>a.owner_id===id)
 const refresh=()=>task(async()=>{await reloadAdmin();render()})
 const open=item=>task(async()=>{
  account.classes=[{...mapClass(item),faculty:item.owner_id}]
  await loadClass(0);ci=0;day=item.starts_on>today()?item.starts_on:today();go('Overview')
 })
 const toggle=item=>task(async()=>{
  if(!confirm((item.archived?'Restore ':'Archive ')+item.subject+' · '+item.section+' for '+personFor(item.owner_id)?.full_name+'? Records will be retained.'))return
  await rpc('archive',{p_class:item.id,p_revision:item.revision,p_archived:!item.archived})
  await reloadAdmin();render();notice(item.archived?'Class restored':'Class archived')
 })
 const rows=allClasses.filter(x=>!adminFilter||x.owner_id===adminFilter)
 const selected=personFor(adminAssign)
 return box('setup',row(brandedNavigation(),row(btn('Refresh',refresh),accountControls())),
 head('Admin dashboard',session.email),strip(metric('Faculty',directory.length),metric('Active classes',allClasses.filter(x=>!x.archived).length),metric('Archived',allClasses.filter(x=>x.archived).length)),
 panel('Faculty',directory.length?table(['Name','Email','Classes','Actions'],directory.map(f=>[f.full_name,f.email,allClasses.filter(x=>x.owner_id===f.owner_id).length,
 row(link('View',()=>{adminFilter=f.owner_id;adminAssign='';render()}),link('Assign class',()=>{adminAssign=f.owner_id;render()}))])):sm('No faculty have completed registration yet.')),
 selected&&modalPanel('Assign class to '+selected.full_name,()=>{adminAssign='';render()},form(v=>task(async()=>{
 await rpc('admin_assign',{p_faculty:selected.owner_id,p_department:v.dept,p_year:years.indexOf(v.year)+1,p_subject:v.subject,p_section:v.section,p_start:v.start})
 await reloadAdmin();adminFilter=selected.owner_id;adminAssign='';render();notice('Teaching assignment saved.')
 }),box('assign',field('Year',choice('year',years)),field('Department',req('dept')),field('Subject',req('subject')),field('Section',req('section','',{maxLength:25})),field('Week 1 starts',req('start','',{type:'date'}))),
 row(btn('Cancel',()=>{adminAssign='';render()}),submit('Assign class')))),
 panel(row(adminFilter?'Classes for '+personFor(adminFilter)?.full_name:'All classrooms',adminFilter&&link('Show all',()=>{adminFilter='';render()})),
 rows.length?table(['Subject','Faculty','Class','Week 1','Actions'],rows.map(x=>[x.subject,personFor(x.owner_id)?.full_name,years[x.year_no-1]+' · '+x.department+' · '+x.section,x.starts_on,row(!x.archived&&link('Open',()=>open(x)),link(x.archived?'Restore':'Archive',()=>toggle(x)))])):sm('No classrooms to show.')))
}

const loginProgress=document.createElement('div')
loginProgress.className='login-progress';loginProgress.hidden=true;loginProgress.setAttribute('role','status');loginProgress.setAttribute('aria-live','polite')
const progressSpin=document.createElement('span');progressSpin.className='login-spinner';progressSpin.setAttribute('aria-hidden','true')
const progressCard=document.createElement('div');progressCard.className='login-progress-card'
progressCard.append(progressSpin,document.createTextNode('Signing in…'))
loginProgress.append(progressCard);document.body.append(loginProgress)
const activityProgress=document.createElement('div');activityProgress.className='activity-progress';activityProgress.hidden=true;activityProgress.setAttribute('role','status')
const activitySpin=document.createElement('span');activitySpin.className='login-spinner';activitySpin.setAttribute('aria-hidden','true')
activityProgress.append(activitySpin,document.createTextNode('Working…'));document.body.append(activityProgress)
document.addEventListener('keydown',e=>{
 if(busy)return
 const drawer=mobileMenuOpen&&window.matchMedia?.('(max-width: 1099px)').matches
 const layer=activeModal?mount.querySelector('.modal-card'):drawer?mount.querySelector('#class-navigation'):null
 if(!layer)return
 if(e.key==='Escape'){e.preventDefault();if(activeModal)activeModal.close();else setMobileMenu(false)}
 if(e.key==='Tab'){
  const controls=[...layer.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex="0"]')].filter(el=>el.getClientRects().length)
  if(!controls.length){e.preventDefault();return}
  if(!controls.includes(document.activeElement)||(e.shiftKey&&document.activeElement===controls[0])||(!e.shiftKey&&document.activeElement===controls.at(-1))){e.preventDefault();controls[e.shiftKey?controls.length-1:0].focus()}
 }
})
const animationByElement=new WeakMap()
function animateOnce(el,keyframes,options){
 if(!el?.animate)return
 animationByElement.get(el)?.cancel()
 const animation=el.animate(keyframes,options)
 animationByElement.set(el,animation)
}
function blockCoveredAction(event){
 const drawer=mobileMenuOpen&&window.matchMedia?.('(max-width: 1099px)').matches
 if(busy||(activeModal&&!event.target.closest?.('.modal-card'))||(drawer&&!event.target.closest?.('#class-navigation, .mobile-shade'))){
  event.preventDefault();event.stopImmediatePropagation()
 }
}
for(const type of ['click','submit','change','keydown','pointerdown'])mount.addEventListener(type,blockCoveredAction,true)
function pressFeedback(event){
 const control=event.target.closest?.('button:not(:disabled), select:not(:disabled), a[href], [role="button"]:not([aria-disabled="true"])')
 if(!control||control.classList.contains('mobile-shade')||!motionAllowed()||busy||(event.type==='change'&&control.tagName!=='SELECT'))return
 animateOnce(control,[{scale:'0.975'},{scale:'1.018',offset:.52},{scale:'0.996',offset:.8},{scale:'1'}],{duration:230,easing:'cubic-bezier(.2,.75,.3,1)'})
}
mount.addEventListener('click',pressFeedback,true)
mount.addEventListener('change',pressFeedback,true)
const feedback=document.createElement('div')
feedback.id='message';feedback.className='toast';feedback.setAttribute('role','status');feedback.hidden=true;document.body.append(feedback)
if(client)client.auth.onAuthStateChange(event=>{
 if(event==='PASSWORD_RECOVERY'){backPages=[];forwardPages=[];navigationScope=null;go('Reset password')}
 if(event==='SIGNED_OUT'&&account){directory=[];allClasses=[];clearManagerState();session=account=c=student=cache=null;students=[];ci=-1;go('Faculty login')}
})
window.addEventListener('resize',()=>{if(mobileMenuOpen&&!window.matchMedia?.('(max-width: 1099px)').matches){mobileMenuOpen=false;render()}else if(!window.Chart&&!activeModal)paint()})
window.addEventListener('focus',syncCalendar)
// Mask any revealed password when leaving the tab. Clear restored form state
// on browser history restoration, without disturbing another logged-in tab.
document.addEventListener('visibilitychange',()=>{if(document.hidden)maskPasswords()})
window.addEventListener('pagehide',()=>{for(const el of document.querySelectorAll('input[data-credential]')){el.value='';el.readOnly=true}maskPasswords()})
window.addEventListener('pageshow',e=>{if(e.persisted){for(const el of document.querySelectorAll('input[data-credential]')){el.value='';el.readOnly=true}maskPasswords()}})
setInterval(syncCalendar,30000)
render()

if(client)fetch(EDU.url+'/auth/v1/settings',{headers:{apikey:EDU.publishableKey}}).then(async response=>{if(!response.ok)throw Error('Authentication service returned '+response.status);const settings=await response.json();if(settings.external?.email===false)notice('Email login is disabled for this project.')}).catch(()=>notice('Unable to reach faculty authentication. Check your internet connection or project settings.'))
