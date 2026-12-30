'use strict'
function parseCSV(text){
 const rows=[];let row=[],value='',quoted=false
 for(let i=0;i<text.length;i++){
 const c=text[i]
 if(c==='"'){
 if(quoted&&text[i+1]==='"'){value+='"';i++}else quoted=!quoted
 }else if(!quoted&&(c===','||c==='\n'||c==='\r')){
 row.push(value);value=''
 if(c!==','){rows.push(row);row=[];if(c==='\r'&&text[i+1]==='\n')i++}
 }else value+=c
 }
 if(quoted)throw Error('CSV has an unclosed quotation mark.')
 rows.push([...row,value]);return rows
}
const utf=new TextEncoder(),decode=new TextDecoder()
function workbook(rows){
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const ns='http://schemas.openxmlformats.org/',schema=ns+'spreadsheetml/2006/main',rel=ns+'officeDocument/2006/relationships'
 const files={
 '[Content_Types].xml':'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
 '_rels/.rels':'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="r1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 'xl/workbook.xml':'<workbook xmlns="'+schema+'" xmlns:r="'+rel+'"><sheets><sheet name="Records" sheetId="1" r:id="r1"/></sheets></workbook>',
 'xl/_rels/workbook.xml.rels':'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="r1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
 'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+schema+'"><sheetData>'+rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((x,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t>'+esc(x)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>'
 }
 const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)]
 const parts=[],dir=[];let pos=0
 for(let [path,xml] of Object.entries(files)){
 let name=utf.encode(path),data=utf.encode(xml),crc=-1
 for(let x of data){crc^=x;for(let k=0;k<8;k++)crc=crc>>>1^((crc&1)?0xedb88320:0)}
 let common=[20,0,0,0,0,0,0,0,33,0,...u32(~crc),...u32(data.length),...u32(data.length),...u16(name.length),0,0]
 let header=new Uint8Array([80,75,3,4,...common,...name])
 parts.push(header,data);dir.push(80,75,1,2,20,0,...common,0,0,0,0,0,0,0,0,0,0,...u32(pos),...name);pos+=header.length+data.length
 }
 return new Blob([...parts,new Uint8Array([...dir,80,75,5,6,0,0,0,0,5,0,5,0,...u32(dir.length),...u32(pos),0,0])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
function exportExcel(name,rows){
 const a=document.createElement('a');a.href=URL.createObjectURL(workbook(rows));a.download=name+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
async function readFile(file){
 if(file.size>8e6)throw Error('Choose a file smaller than 8 MB.')
 if(/\.csv$/i.test(file.name))return parseCSV(await file.text())
 if(!/\.xlsx$/i.test(file.name))throw Error('Choose an XLSX or CSV file.')
 const buf=await file.arrayBuffer(),v=new DataView(buf),u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true)
 let e=buf.byteLength-22,entries=new Map()
 while(e>=0&&u32(e)!==0x06054b50)e--
 if(e<0)throw Error('Invalid workbook. Save as an unencrypted XLSX file.')
 for(let i=0,p=u32(e+16);i<u16(e+10);i++){
 if(u32(p)!==0x02014b50)throw Error('Incomplete Excel archive.')
 let name=decode.decode(buf.slice(p+46,p+46+u16(p+28)))
 entries.set(name,p);p+=46+u16(p+28)+u16(p+30)+u16(p+32)
 }
 async function xml(path){
 let p=entries.get(path)
 if(p===undefined)throw Error('Required workbook sheet missing.')
 let at=u32(p+42);at+=30+u16(at+26)+u16(at+28)
 let stream=new Blob([buf.slice(at,at+u32(p+20))]).stream()
 if(u16(p+10)===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
 const reader=stream.getReader(),chunks=[];let total=0
 while(true){let {done,value}=await reader.read();if(done)break
 if((total+=value.length)>16000000){await reader.cancel();throw Error('Worksheet too large. Split the file.')}
 chunks.push(value)}
 let doc=new DOMParser().parseFromString(await new Blob(chunks).text(),'application/xml')
 if(doc.querySelector('parsererror'))throw Error('Unable to read sheet XML.')
 return doc
 }
 const all=(x,k)=>Array.from(x.getElementsByTagNameNS('*',k)),textOf=x=>all(x,'t').map(t=>t.textContent).join('')
 let strings=entries.has('xl/sharedStrings.xml')?all(await xml('xl/sharedStrings.xml'),'si').map(textOf):[]
 const first=all(await xml('xl/workbook.xml'),'sheet')[0]
 const ref=first.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')
 const path=all(await xml('xl/_rels/workbook.xml.rels'),'Relationship').find(r=>r.getAttribute('Id')===ref)?.getAttribute('Target')
 const sheet=await xml(path?.startsWith('/')?path.slice(1):'xl/'+path)
 return all(sheet,'row').map(r=>{
 let result=[]
 for(let cell of all(r,'c')){
 const col=cell.getAttribute('r')?.match(/^[A-Z]+/)?.[0]
 if(!col||col.length!==1)continue
 if(all(cell,'f').length)throw Error('Paste formulas as values before importing.')
 let t=cell.getAttribute('t'),v=all(cell,'v')[0]?.textContent??''
 result[col.charCodeAt(0)-65]=t==='s'?strings[+v]:t==='inlineStr'?textOf(cell):v
 }
 return result
 })
}
