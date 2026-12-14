// Inlined before the entry page paints. A language pack may be slow or
// unavailable, so let the source page open in English after a bounded wait.
(() => {
 const root=document.documentElement;
 const urlLanguage=new URLSearchParams(location.search).get('lang');
 const supported=['en','th','zh-CN','ja','ko'];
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
