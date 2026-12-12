function months(){const s=series(),out=[];const by=new Map();
  s.forEach(x=>{const k=x.d.getFullYear()+'-'+x.d.getMonth();if(!by.has(k))by.set(k,{d:new Date(x.d.getFullYear(),x.d.getMonth(),1),imm:0,srs:0,days:0});const m=by.get(k);m.imm+=(x.lis+x.read)/60;m.srs+=x.srs/60;if(x.lis+x.read>0)m.days++});
  by.forEach(m=>out.push(m));return out}
