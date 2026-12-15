(()=>{
  'use strict';
  const form=document.getElementById('portfolio-contact');
  const send=document.getElementById('note-send');
  const status=document.getElementById('note-status');
  if(!form||!send||!status) return;
  if(!window.fetch||!window.FormData) return;
  const endpoint=new URL(form.action);
  if(endpoint.origin!=='https://formspree.io'||!/^\/f\/[a-z0-9]+$/.test(endpoint.pathname)||endpoint.search||endpoint.hash) return;
  let sending=false;
  function note(message,kind){
    status.hidden=false;
    status.dataset.kind=kind;
    status.textContent=message;
  }
  form.addEventListener('submit',async(event)=>{
    event.preventDefault();
    if(sending) return;
    const data=new FormData(form);
    sending=true;
    send.disabled=true;
    form.setAttribute('aria-busy','true');
    send.textContent='Sending…';
    note('Sending your comment…','pending');
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch(endpoint.href,{method:'POST',body:data,headers:{Accept:'application/json'},credentials:'omit',signal:controller.signal});
      const result=await response.json().catch(()=>null);
      if(!response.ok||!result||result.ok===false||result.errors?.length){
        note(response.status===429?'The form is temporarily unavailable. Please use the Email link above.':'Your comment was not confirmed. Please use the Email link above if the problem continues.','error');
        return;
      }
      form.reset();
      note('Thanks for reaching out. Your comment was submitted.','success');
    }catch{
      note('I couldn’t confirm delivery. If you need to follow up, use the Email link above.','error');
    }finally{
      clearTimeout(timer);
      sending=false;
      send.disabled=false;
      form.removeAttribute('aria-busy');
      send.textContent='Submit';
    }
  });
})();
