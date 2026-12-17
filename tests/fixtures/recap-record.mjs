// A finished life opens on the world it was lived in, not on the record.
// Every probe that reads the record must close that world first, exactly the
// way a player does — press the exit, wait for the world to go.
//
// This is deliberately a helper and not a probe: it holds no assertion of its
// own. The assertions about the opened world live in ending-dom-probe.mjs and
// first-visit-*-probe.mjs, which are the two that own the ending's contract.
//
// The world opens a moment after the route does — the flag is set in a
// microtask after the first render — so this waits for it rather than racing
// it. A page that is not a finished life simply never opens one.
export async function openRecord(page){
 try{
  await page.waitForFunction(()=>document.body.classList.contains('show-ending-world'),null,{timeout:8000});
 }catch{
  return false;
 }
 const close=page.locator('#ending-world-close');
 if(!await close.count())return false;
 await close.click();
 await page.waitForFunction(()=>!document.body.classList.contains('show-ending-world'));
 return true;
}
