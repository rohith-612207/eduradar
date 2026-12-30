'use strict'
const round=n=>Math.round(n*100)/100
const bands=['Advanced learners','Developing learners','Needs support','Incomplete records']
const dayMS=86400000
function localDay(){let d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
function plus(day,n){return new Date(Date.parse(day)+n*dayMS).toISOString().slice(0,10)}
function weekOf(c,date){return 1+Math.floor((Date.parse(date)-Date.parse(c.start))/(7*dayMS))}
function slot(c,date,kind){
 const week=weekOf(c,date)
 return kind==='Attendance'||week>=7?date:plus(c.start,7*(week-1))
}
const lower=v=>String(v).trim().toLowerCase()
const blankClass=meta=>({...meta,students:[],records:[],plans:[],reviews:[],notes:[],imports:[]})
function recordKey(r){return JSON.stringify([r.id,r.kind,r.date,lower(r.topic||''),r.kind==='Attendance'?(r.period||0):0])}
function applyRecord(c,r){
 let i=c.records.findIndex(a=>recordKey(a)===recordKey(r))
 if(i>=0)c.records.splice(i,1)
 if(r.value!=null)c.records.push(r)
}
function snapshot(c,day){
 const byId=new Map(c.students.map(a=>[a.id,[]]))
 const periodDates=new Set(c.records.filter(r=>r.kind==='Attendance'&&r.period>0).map(r=>JSON.stringify([r.id,r.date])))
 for(let r of c.records)if(r.date<=day&&r.kind!=='Final'&&!(r.kind==='Attendance'&&!r.period&&periodDates.has(JSON.stringify([r.id,r.date]))))byId.get(r.id)?.push(r)
 return c.students.filter(a=>!a.enrolled||a.enrolled<=day).map(a=>{
 const rows=byId.get(a.id).sort((a,b)=>a.date.localeCompare(b.date)||a.kind.localeCompare(b.kind))
 const value=k=>{
 const rs=rows.filter(r=>r.kind===k)
 return rs.length?100*rs.reduce((v,r)=>v+r.value,0)/rs.reduce((v,r)=>v+r.max,0):null
 }
 const t=value('Attendance'),q=value('Test'),a1=value('Assignment')
 const score=[q,a1,t].every(Number.isFinite)?round(q*.5+a1*.3+t*.2):null
 const band=score===null?3:score>=80?0:score>=50?1:2
 const topics=new Map()
 for(let r of rows.filter(r=>r.topic)){
 const key=lower(r.topic)
 if(!topics.has(key))topics.set(key,[])
 topics.get(key).push({...r,percent:round(100*r.value/r.max)})
 }
 const gaps=[...topics.values()].filter(rs=>rs.length>=2&&rs.slice(-2).every(x=>x.percent<50)).map(rs=>rs.at(-1).topic)
 const flag=band===2||gaps.length>0
 const signature=JSON.stringify(rows)
 const reviewed=c.reviews.some(r=>r.id===a.id&&r.signature===signature&&r.date<=day)
 return {...a,rows,topics,t,q,a:a1,score,band,gaps,flag,reviewed,signature}
 })
}
function metrics(c,week,day){
 let tp=0,fp=0,fn=0,tn=0,skip=0
 const limit=plus(c.start,week*7-1)
 for(let s of snapshot(c,limit)){
 const final=c.records.filter(r=>r.id===s.id&&r.kind==='Final'&&r.date>limit&&r.date<=day).sort((a,b)=>b.date.localeCompare(a.date))[0]
 if(!final||s.score==null&&!s.flag){skip++;continue}
 if(100*final.value/final.max<50)s.flag?tp++:fn++
 else s.flag?fp++:tn++
 }
 const rate=(x,y)=>y?round(100*x/y)+'%':'Unavailable'
 return {tp,fp,fn,tn,skip,Recall:rate(tp,tp+fn),Precision:rate(tp,tp+fp),F1:rate(2*tp,2*tp+fn+fp)}
}
const layouts={Roster:['roll_number','student_name'],Attendance:['roll_number','status'],Test:['roll_number','marks_obtained','maximum_marks','topic'],Assignment:['roll_number','marks_obtained','maximum_marks','topic'],Final:['roll_number','marks_obtained','maximum_marks']}
function validate(matrix,c,date,kind){
 const headers=layouts[kind],errors=[],rows=[],seen=new Set()
 if(!matrix.length||headers.some((x,i)=>lower(matrix[0][i])!==x))throw Error('Check the header. Expected '+headers.join(', ')+'.')
 const known=new Set(c.students.map(a=>a.id)),saved=new Set(c.records.map(recordKey))
 let updates=0
 for(let i=1;i<matrix.length;i++){
 const v=headers.map((_,j)=>String(matrix[i][j]??'').trim())
 if(!v.some(Boolean))continue
 try{
 const id=v[0].toUpperCase()
 if(!id||id.length>50||/^[=+@-]/.test(id))throw Error('Enter a valid roll number.')
 if(kind==='Roster'){
 if(known.has(id)||seen.has(id))throw Error('Roll number already in this class or file.')
 if(!v[1]||v[1].length>120)throw Error('Enter a student name.')
 seen.add(id);rows.push({id,name:v[1]});continue
 }
 if(!known.has(id))throw Error('Unknown roll number. Add the student first.')
 let r={id,kind,date:slot(c,date,kind),value:null,max:1,topic:''}
 if(kind==='Attendance'){
 if(!['present','absent'].includes(lower(v[1])))throw Error('Enter Present or Absent.')
 r.value=Number(lower(v[1])==='present')
 }else{
 if(!v[1])continue
 if(![v[1],v[2]].every(x=>/^\d{1,7}(\.\d{1,2})?$/.test(x))||+v[2]<=0||+v[1]>+v[2])throw Error('Enter valid marks between zero and the maximum.')
 r.value=+v[1];r.max=+v[2]
 if(kind!=='Final'){
 if(!v[3])throw Error('Topic is required.')
 r.topic=v[3]
 }}
 const k=recordKey(r)
 if(seen.has(k))throw Error('Repeated record for this period.')
 if(saved.has(k))updates++
 seen.add(k);rows.push(r)
 }catch(e){errors.push('Row '+(i+1)+' · '+e.message)}
 }
 if(!rows.length&&!errors.length)errors.push('No completed records to import.')
 return {rows,errors,updates,kind,date}
}
if(typeof module!=='undefined')module.exports={blankClass,weekOf,slot,applyRecord,snapshot,metrics,validate,layouts,plus}
