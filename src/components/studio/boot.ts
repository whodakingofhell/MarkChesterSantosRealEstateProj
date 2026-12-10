// Plain module (not "use client") so the server layout can inline it.
export const stairBootScript = `try{if(sessionStorage.getItem('sk-seen'))document.documentElement.classList.add('sk-seen');sessionStorage.setItem('sk-seen','1')}catch(e){}`;
