// One font pipeline for every route.
//
// Keep an unavailable font service out of the game's startup dependency chain.
// These are the existing families/weights. Screen CSS applies only after load.
//
// OWNER RULING (4 Dec 2026): one pipeline — Jost + Prompt, non-blocking.
// The manual used to load a SECOND Google Fonts stylesheet, render-blocking,
// with three more families (Source Sans 3, JetBrains Mono, IBM Plex Sans
// Thai). That was two pipelines for one product, and it blocked first paint
// on the manual. The Thai face is Prompt, per STYLE.md: "Prompt for Thai"
// and "Preserve existing Jost/Prompt roles".
//
// So the product has one Latin voice (Jost) and one Thai voice (Prompt),
// plus the Noto faces that cover Chinese, Japanese and Korean — script
// coverage, which guide O22 does not count against the Latin voice.
//
// Guide O22: the ≤2 Latin voice cap counts the Latin voice (display + text).
// Script-coverage faces (Prompt, Noto SC/JP/KR) are not counted.
(()=>{
 document.fonts?.addEventListener('loadingdone',()=>window.dispatchEvent(new Event('life-fonts-loaded')));
 const sheets=[
  // The Latin voice. One family for display and text.
  'https://fonts.googleapis.com/css2?family=Jost:wght@400;500;600;700&display=swap',
  // The Thai voice and the script coverage faces.
  'https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600&family=Noto+Sans+SC:wght@400;600&family=Noto+Sans+JP:wght@400;600&family=Noto+Sans+KR:wght@400;600&display=swap'
 ];
 for(const href of sheets){
  const link=document.createElement('link');link.rel='stylesheet';link.href=href;link.media='print';link.dataset.lifeFonts='';
  link.addEventListener('load',()=>{link.media='all';},{once:true});
  document.head.append(link);
 }
})();
