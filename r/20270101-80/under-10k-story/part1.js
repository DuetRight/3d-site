(()=>{const q=matchMedia('(prefers-reduced-motion: reduce)'),set=()=>document.documentElement.classList.toggle('motion-off',q.matches);set();q.addEventListener('change',set)})()
