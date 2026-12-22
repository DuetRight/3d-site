
/* Joins the guided tour to Our Process. The button works once the 3D is ready. */
(function(){'use strict';
  var C=window.DR_TOUR_PAGE,page=document.querySelector('.op'),buttons=[].slice.call(page.querySelectorAll('[data-tour]')),after=page.querySelector('[data-tour-end]'),tour;
  function ready(){
    if(tour||!window.DRTourRoom)return;
    tour=window.DRTour=DuetRightTour({host:page.querySelector('.op-stage'),timing:window.DR_TOUR_TIMING,count:C.stops.length,
      begin:function(i){var id=C.stops[i];return{id:id,clip:C.silent?'':C.audio+id+'.mp3',title:window.DR_TOUR_TIMING[id].title,text:C.text[id]};},
      draw:function(){DRTourRoom.frame();},quality:function(n){DRTourRoom.quality(n);},remember:function(){return{};},left:function(){DRTourRoom.exit();},
      done:function(){DRTourRoom.exit();after.hidden=false;scrollTo({top:0,behavior:'instant'});after.querySelector('a').focus({preventScroll:true});},
      point:function(n){return DRTourRoom.point(n);},find:function(id){return C.stops.indexOf(id);},picks:null,note:function(){return'';}});
    buttons.forEach(function(b){b.disabled=false;b.onclick=function(){tour.open(+(b.getAttribute('data-tour')||0));};});
    after.querySelector('button').onclick=function(){after.hidden=true;tour.open(0);};
  }
  addEventListener('dr-tour-room',ready);ready();
})();
