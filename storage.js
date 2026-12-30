'use strict'
let session=null,account=null,channel=null
const requireClient=()=>{
 if(!client)throw Error('Connection library unavailable. Check your internet connection and reload the page.')
}
async function result(request){
 const {data,error}=await request
 if(error)throw Error(error.message)
 return data
}
async function queryRows(name,uid,sort='id',classId=null){
 const all=[]
 for(let start=0;;start+=500){
 let query=client.from('edu_'+name).select('*').eq('owner_id',uid)
 if(classId)query=query.eq('classroom_id',classId)
 if(sort)for(let field of sort.split(','))query=query.order(field)
 const rows=await result(query.range(start,start+499))
 all.push(...rows)
 if(rows.length<500)return all
 }
}
const rpc=(name,params)=>result(client.rpc('edu_'+name,params))
function teachingAssignments(classes){
 return classes.map(({year,dept,subject,section,start})=>({year,dept,subject,section,start}))
}
function mapClass(meta){
 return blankClass({uuid:meta.id,revision:meta.revision,start:meta.starts_on,dept:meta.department,year:meta.year_no,subject:meta.subject,section:meta.section})
}
function hydrate(meta,rows){
 const course=mapClass(meta)
 const ids=new Map(rows.students.map(a=>[a.id,a.roll_number]))
 course.students=rows.students.filter(a=>session?.admin||!a.archived).map(a=>({uid:a.id,id:a.roll_number,name:a.student_name,enrolled:a.enrolled_on}))
 const assessments=new Map(rows.assessments.map(a=>[a.id,a]))
 course.records=[
 ...rows.attendance.map(r=>({id:ids.get(r.student_id),kind:'Attendance',date:r.on_date,topic:'',period:r.period_no||0,value:+r.present,max:1})),
 ...rows.marks.map(r=>{
 const a=assessments.get(r.assessment_id)
 if(!a)throw Error('Classroom changed while reading marks. Reload the classroom.')
 return {id:ids.get(r.student_id),kind:a.kind,date:a.period_start,topic:a.topic,value:+r.marks_obtained,max:+r.maximum_marks}
 }),
 ...rows.final_grades.map(r=>({id:ids.get(r.student_id),kind:'Final',date:r.recorded_on,topic:'',value:+r.marks_obtained,max:+r.maximum_marks}))
 ]
 course.timetable=rows.timetable||[]
 course.notes=rows.notes.map(n=>({id:ids.get(n.student_id),date:n.noted_on,text:n.body}))
 course.plans=rows.interventions.map(p=>{
 const last=rows.reassessments.filter(x=>x.intervention_id===p.id).sort((a,b)=>b.assessed_on.localeCompare(a.assessed_on))[0]
 return {id:ids.get(p.student_id),key:p.id,activity:p.activity,type:p.support_type,topic:p.topic,start:p.starts_on,due:p.due_on,base:p.baseline==null?null:+p.baseline,created:p.created_on,done:last?.assessed_on,result:last?+last.percent_score:null,closed:p.closed_on}
 })
 course.imports=rows.imports.slice().reverse().map(r=>({name:r.source.toUpperCase(),kind:r.kind,when:r.record_date,n:r.row_count}))
 const plans=new Map(course.plans.map(p=>[p.key,p]))
 for(const r of rows.reassessments)course.records.push({id:ids.get(r.student_id),kind:"Reassessment",date:r.assessed_on,topic:plans.get(r.intervention_id).topic,max:100,value:+r.percent_score})
 return course
}
async function loadClass(index){
 const owner=session,meta=account.classes[index]
 const order={students:'roll_number',attendance:'student_id,on_date,period_no',timetable:'weekday,period_no',marks:'student_id,assessment_id',assessments:'id',final_grades:'student_id,recorded_on',notes:'noted_on,id',interventions:'created_on,id',reassessments:'assessed_on,id',imports:'committed_at,id'}
 const classOwner=owner.admin?meta.faculty:owner.uid
 const current=()=>result(client.from('edu_classrooms').select('*').eq('owner_id',classOwner).eq('id',meta.uuid).single())
 for(let attempt=0;attempt<2;attempt++){
 const before=await current()
 const rows=Object.fromEntries(await Promise.all(Object.entries(order).map(async ([k,key])=>[k,await queryRows(k,classOwner,key,meta.uuid)])))
 const after=await current()
 if(owner!==session)throw Error('Sign in again.')
 if(after.archived)throw Error('This classroom is archived.')
 if(before.revision!==after.revision)continue
 account.classes[index]={...hydrate(after,rows),faculty:classOwner}
 owner.version++;cache=null
 if(owner.admin){const item=allClasses.find(x=>x.id===meta.uuid);if(item)item.revision=after.revision}
 return
 }
 throw Error('The classroom changed during loading. Open it again.')
}
async function loadAssignments(){
 const owner=session
 const list=await queryRows('classrooms',owner.uid,'year_no,department,section,subject,id')
 if(owner!==session)return
 account.classes=list.filter(m=>!m.archived).map(mapClass)
 owner.version++
}
async function loginAccount(email,password,creation){
 requireClient()
 const address=lower(email)
 if(creation){
 const profile={name:creation.name,classes:teachingAssignments(creation.classes)}
 const data=await result(client.auth.signUp({email:address,password,options:{data:{profile}}}))
 if(!data.session)return 'Check your email to confirm your account, then sign in.'
 }else await result(client.auth.signInWithPassword({email:address,password}))
 const {user}=await result(client.auth.getUser())
 if(!user)throw Error('Sign in again.')
 let faculty=await result(client.from('edu_faculty').select('full_name,last_classroom_id,archived').eq('owner_id',user.id).maybeSingle())
 if(faculty?.archived){await client.auth.signOut({scope:'local'});throw Error('Faculty account is archived. Contact the manager.')}
 if(!faculty){
 const profile=user.user_metadata?.profile
 if(!profile?.name)throw Error('No teaching assignments found for this account. Complete faculty registration first.')
 await rpc('register',{p_name:profile.name,p_classes:teachingAssignments(profile.classes||[])})
 faculty={full_name:profile.name}
 }
 const list=await queryRows('classrooms',user.id,'year_no,department,section,subject,id')
 session={email:user.email,uid:user.id,version:1}
 account={name:faculty.full_name,classes:list.filter(m=>!m.archived).map(mapClass),lastClass:faculty.last_classroom_id}
 await loadCatalogue()
 if(channel)await client.removeChannel(channel)
 channel=client.channel('faculty-'+user.id).on('postgres_changes',{event:'*',schema:'public',table:'edu_classrooms',filter:'owner_id=eq.'+user.id},event=>{
 if(!session||busy)return
 if(ci<0){notice('Teaching assignments changed. Refresh the classroom list.');return}
 if(c.uuid!==event.new.id||c.revision>=event.new.revision)return
 if(event.new.archived)return task(async()=>{await loadAssignments();go('Classrooms');notice('Teaching assignment was archived by the manager.')})
 if(['Overview','Alerts','Students','Classroom radar','Learning gaps'].includes(page))task(async()=>{await loadClass(ci);render()})
 else if(page==='Data management'&&loaded){const pending=loaded;task(async()=>{await loadClass(ci);c=account.classes[ci];loaded={...validate(pending.matrix,c,day,kind),matrix:pending.matrix,name:pending.name};render();notice('Classroom refreshed. Review your import before saving.')})}
 else notice('Classroom updated elsewhere. Refresh before saving.')
 }).subscribe()
}
function studentUuid(id){
 const a=c.students.find(s=>s.id===id)
 if(!a)throw Error('Student not found. Refresh your class.')
 return a.uid
}
function rowFor(kind,r){
 if(kind==='Roster')return {roll_number:r.id,student_name:r.name}
 if(kind==='Attendance')return {roll_number:r.id,status:r.value?'Present':'Absent'}
 return {roll_number:r.id,marks_obtained:r.value,maximum_marks:r.max,topic:r.topic}
}
async function sendOperation(op){
 if(op.classes){
 await rpc('register',{p_name:account.name,p_classes:teachingAssignments(op.classes)})
 return loadAssignments()
 }
 const index=ci, course=account.classes[index]
 const params={p_class:course.uuid,p_day:day,p_revision:course.revision}
 let count=0
 const submit=async (name,args)=>{
 const data=await rpc(name,{...params,...args})
 count++;params.p_revision++
 return data
 }
 try{
 if(op.period){
 await submit('save_period',{p_period:op.period,p_rows:op.rows.map(r=>rowFor('Attendance',r))})
 }else if(op.kind){
 const writes=op.rows.filter(r=>op.kind==='Roster'||r.value!=null)
 if(writes.length)await submit('batch',{p_kind:op.kind,p_source:op.source||'manual',p_rows:writes.map(r=>rowFor(op.kind,r)),p_replace:!!op.replace})
 if(op.kind!=='Roster')for(const r of op.rows.filter(x=>x.value==null))
 await submit('clear',{p_student:studentUuid(r.id),p_kind:op.kind,p_topic:r.topic||null})
 }else for(const id of op.ids)await submit('action',{p_action:op.action,p_student:studentUuid(id),p_fields:op.fields||{}})
 await loadClass(index)
 }catch(e){
 if(!count)throw e
 try{await loadClass(index);render()}catch{}
 throw Error(count+' operation(s) saved. Reopen the classroom before retrying. '+e.message)
 }
}
