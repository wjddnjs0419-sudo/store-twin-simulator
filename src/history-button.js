export function setHistoryIcon(button,label){
 button.classList.add('history-button');
 button.setAttribute('aria-label',label);
 button.title=label;
 button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 3 10l5 5M3 10h10a5 5 0 1 1 0 10H6"/></svg>';
}
