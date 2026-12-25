/* Phones: tapping "Applications" in the top menu opens its list instead of leaving the page. */
(function(){
  var dd=document.querySelector('.nav .dd'); if(!dd) return;
  var link=dd.querySelector('a'), mq=window.matchMedia('(max-width:968px)');
  link.addEventListener('click',function(e){
    if(!mq.matches) return;
    e.preventDefault(); dd.classList.toggle('open');
    link.setAttribute('aria-expanded',dd.classList.contains('open'));
  });
  document.addEventListener('click',function(e){ if(!dd.contains(e.target)) dd.classList.remove('open'); });
  window.addEventListener('resize',function(){ if(!mq.matches) dd.classList.remove('open'); });
})();
