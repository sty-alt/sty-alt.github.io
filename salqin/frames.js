/* Загрузка и распаковка кадров вне основного потока */
const R={}; let busy=0;
onmessage=({data:m})=>{ const r=R[m.id];
  if(m.t==='open'){ R[m.id]={id:m.id,blobs:[],sent:new Set,doing:new Set,at:0,rad:m.rad,wrap:m.wrap,on:true,wake:null,n:0}; stream(R[m.id],m.url) }
  else if(!r)return; else if(m.t==='want'){ r.at=m.at; r.want=true; for(const i of m.drop)r.sent.delete(i); pump() }
  else if(m.t==='on'){ r.on=m.on; if(r.on&&r.wake){r.wake();r.wake=null} if(!r.on)r.want=false } };
async function stream(r,url){ for(let go=0;go<3;go++)try{ const res=await fetch(url); if(!res.ok)throw 0; const rd=res.body.getReader(); let buf=new Uint8Array(1<<20),len=0,head=null,k=0,pos=0;
    for(;;){ if(!r.on)await new Promise(f=>r.wake=f); const{done,value}=await rd.read(); if(done)break;
      if(len+value.length>buf.length){const b=new Uint8Array(Math.max(buf.length*2,len+value.length));b.set(buf.subarray(0,len));buf=b} buf.set(value,len);len+=value.length;
      if(!head&&len>=4){const v=new DataView(buf.buffer),n=v.getUint32(0,true); if(len>=4+n*8){head=[];for(let i=0;i<n;i++)head.push([v.getUint32(4+i*8,true),v.getUint32(8+i*8,true)]);pos=4+n*8;r.n=n}}
      let got=false; while(head&&k<head.length&&len>=pos+head[k][1]){const[i,l]=head[k++]; r.blobs[i]=new Blob([buf.slice(pos,pos+l)],{type:'image/webp'}); pos+=l; got=true}
      if(got){postMessage({t:'got',id:r.id,k,n:head.length});pump()} }
    if(head&&k===head.length)return; throw 0 }catch(e){ await new Promise(f=>setTimeout(f,1200)) } postMessage({t:'fail',id:r.id}) }
function next(){ let best=null,bd=1e9; for(const id in R){const r=R[id]; if(!r.want||!r.n)continue; const free=i=>r.blobs[i]&&!r.sent.has(i)&&!r.doing.has(i);
    let near=-1; for(let d=0;d<r.n&&near<0;d++)for(const s of[d,-d]){let i=r.at+s; if(r.wrap)i=(i%r.n+r.n)%r.n; if(r.blobs[i]){near=i;break}}
    if(near>=0&&free(near))return[r,near];
    for(let d=0;d<=r.rad&&d<bd;d++)for(const s of[d,-d]){let i=r.at+s; if(r.wrap)i=(i%r.n+r.n)%r.n; if(i>=0&&i<r.n&&free(i)){best=[r,i];bd=d;break}} } return best }
function pump(){ while(busy<3){const j=next(); if(!j)return; const[r,i]=j; busy++; r.doing.add(i); createImageBitmap(r.blobs[i]).then(b=>{r.sent.add(i);postMessage({t:'bmp',id:r.id,i,b},[b])}).catch(()=>{r.blobs[i]=null}).finally(()=>{busy--;r.doing.delete(i);pump()})} }
