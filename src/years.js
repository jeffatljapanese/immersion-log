function years(){const s=series(),t=today(),sel=$('yr'),keep=sel.value;const s0=s[0].d;let n=1;while(new Date(s0.getFullYear()+n,s0.getMonth(),s0.getDate())<=t)n++;
  sel.textContent='';for(let y=1;y<=n;y++){const o=document.createElement('option');o.value=y;o.textContent='Year '+y;sel.append(o)}sel.value=keep&&+keep<=n?keep:String(n)}
