// A native form submit before the game module loads would discard the chosen year.
try {
  await import('./intake.js');
  document.getElementById('random-life').disabled = false;
  document.getElementById('see-town').disabled = false;
  document.querySelector('#intake-form button[type="submit"]').disabled = false;
} catch (error) {
  const {t,selectedLanguageReady} = await import('../course/i18n.js').catch(()=>({t:text=>text,selectedLanguageReady:()=>Promise.resolve()}));
  await selectedLanguageReady().catch(()=>{});
  console.error('Life2.0 intake could not open', error);
  const status = document.getElementById('intake-error');
  status.textContent = t('Life2.0 could not open. ');
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.textContent = t('Reload Life2.0');
  retry.onclick = () => location.reload();
  status.append(retry);
}
