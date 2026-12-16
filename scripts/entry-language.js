// Inlined before the entry page paints. A language pack may be slow or
// unavailable, so let the source page open in English after a bounded wait.
(() => {
 const root=document.documentElement;
 const urlLanguage=new URLSearchParams(location.search).get('lang');
 const supported=['en','th','zh-CN','ja','ko'];
 // Visible English links can receive a click before the intake module runs.
 // Preserve an explicit deep-link language on that native navigation too.
 if(supported.includes(urlLanguage))document.addEventListener('click',event=>{
  const link=event.target.closest?.('body.intake-page header .brand, body.intake-page header .menu a');
  if(!link||new URL(link.href).searchParams.has('lang'))return;
  const url=new URL(link.href);
  url.searchParams.set('lang',urlLanguage);
  link.href=url.href;
 },{capture:true});
 let language=urlLanguage;
 if(!supported.includes(language)){
  try{language=JSON.parse(localStorage.getItem('life-preferences-v1'))?.language;}catch{}
 }
 if(!supported.includes(language)||language==='en')return;
 root.setAttribute('data-entry-language-pending','');
 const release=()=>root.removeAttribute('data-entry-language-pending');
 const deadline=setTimeout(release,4000);
 addEventListener('life-language-ready',()=>{
  clearTimeout(deadline);
  release();
 },{once:true});
})();
