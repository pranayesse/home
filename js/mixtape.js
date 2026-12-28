(() => {
  const one = selector => document.querySelector(selector);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // Keep a single focus target outside the rotating faces.
  function bindFlip(handle, rotor, onFlip) {
    let back = false, drag, suppress = false;
    function settle(next) {
      back = next;
      rotor.style.removeProperty('transition');
      rotor.style.transform = 'rotateY(' + (back ? 180 : 0) + 'deg)';
      onFlip(back);
    }
    handle.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      suppress = false;
      drag = {id:e.pointerId, x:e.clientX, width:rotor.offsetWidth};
      handle.setPointerCapture(e.pointerId);
    };
    handle.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) < 6 && !suppress) return;
      suppress = true;
      drag.far = Math.abs(dx) > drag.width * .17;
      if (reduce.matches) return;
      const angle = Math.min(175, Math.abs(dx) / drag.width * 255);
      rotor.style.transition = 'none';
      rotor.style.transform = 'rotateY(' + (back ? 180-angle : angle) + 'deg)';
    };
    handle.onlostpointercapture = handle.onpointercancel = e => {
      if (drag?.id !== e.pointerId) return;
      drag = null;
      settle(back);
    };
    handle.onpointerup = e => {
      if (drag?.id !== e.pointerId) return;
      const far = drag.far;
      drag = null;
      if (suppress) settle(far ? !back : back);
    };
    handle.onclick = e => {
      if (!suppress || !e.detail) settle(!back);
      suppress = false;
    };
    settle(false);
  }

  const card = one('.pm-card');
  if (card) {
    const toggle = card.querySelector('button');
    toggle.hidden = false;
    bindFlip(toggle, card.querySelector('.rotor'), back => {
      card.querySelector('.pm-front').inert = back;
      card.querySelector('.reverse').inert = !back;
      toggle.textContent = back ? '↶ Back to contact' : '↻ Flip for QR code';
    });
  }

  // Three small pixel scenes share one screen. Keep the room link usable without JS.
  const pocket=one('.pocket'), screenLink=one('.display');
  const screen=screenLink.querySelector('canvas'), ctx=screen.getContext('2d');
  const previews=[['My Room','room.html'],['Perception Lab','behind-my-eyes/'],['Writing','blog.html']];
  let selected=0, tick=0, visible=false, timer;
  function drawScene() {
    const dark='#11261f', pine='#254639', gold='#f7c26c', light='#fff0c2', rust='#c86539';
    function rect(x,y,w,h,color) {ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
    function disk(x,y,r,color) {
      for(let i=-r;i<=r;i++){const w=Math.round(Math.sqrt(r*r-i*i));rect(x-w,y+i,w*2+1,1,color)}
    }
    function stars(x,y,w,h) {
      for(let i=0;i<23;i++){
        const a=x+i*29%w,b=y+(i*i*17+3)%h;
        rect(a,b,1,1,light);
        if((tick+i)%19===0){rect(a-1,b,3,1,light);rect(a,b-1,1,3,light)}
      }
    }
    rect(0,0,160,88,dark);
    if(selected===0){
      // A moonlit window, warm desk lamp, twin screens and a potted plant.
      for(let i=0;i<8;i++)rect(i*5,0,160-i*10,72,['#273e34','#344938','#41543d','#4b593e','#565e40','#616444','#6a6641','#726b42'][i]);
      rect(6,3,62,57,dark);rect(9,6,56,51,'#173f39');stars(11,7,52,33);
      disk(45,19,9,light);disk(49,16,8,'#173f39');
      for(let i=0;i<14;i++){
        const h=6+(i*13)%16;
        rect(9+4*i,57-h,4,h,dark);
        if(i%3)rect(10+4*i,59-h,1,2,gold);
      }
      rect(34,6,2,50,dark);rect(9,31,56,2,dark);rect(4,58,66,3,'#c8995d');
      for(let i=0;i<6;i++)rect(i*2,0,2,60+(i%2)*3,i%2?'#be8656':'#f0bd7a');
      rect(83,19,51,3,dark);rect(82,18,53,2,gold);
      for(let i=0;i<6;i++)rect(87+i*4,5+i%3*2,3,13-i%3*2,[rust,light,pine][i%3]);
      rect(116,7,13,11,dark);rect(118,9,9,7,light);rect(120,11,5,5,rust);
      disk(139,51,16,'#916a3c');disk(139,51,12,'#b87c42');disk(139,51,8,gold);
      rect(0,70,160,18,'#342c20');rect(0,69,160,4,'#cc8852');rect(0,68,160,2,gold);
      rect(139,51,2,17,dark);rect(134,67,12,2,dark);
      for(let i=0;i<9;i++)rect(135-(i>>1),41+i,10+2*(i>>1),1,i===8?light:'#ef9448');
      [43,84].forEach((x,j)=>{
        rect(x+17,58,4,9,dark);rect(x+10,66,18,2,dark);rect(x,35,39,27,dark);rect(x+2,37,35,22,'#183930');
        if(!j){
          for(let i=0;i<6;i++)rect(x+5+i%3*2,40+i*3,7+i*7%17,1,[light,'#86d7a5',gold][i%3]);
          if(tick%4<2)rect(x+19,55,2,2,light);
        }else{
          rect(x+2,37,35,22,'#dc8251');disk(x+21,45,6,light);
          for(let i=0;i<35;i++){const h=6+Math.round(3*Math.sin(i*.3));rect(x+2+i,59-h,1,h,pine)}
        }
      });
      rect(24,58,11,9,rust);rect(22,56,15,3,gold);
      for(let i=0;i<5;i++)for(let j=0;j<10;j++)rect(28+(i-2)*j*.52,55-j-(i%2)*4,3,4,j>6?'#93b964':'#385b31');
      rect(17,73,5,15,dark);rect(141,73,5,15,dark);
      rect(65,65,31,21,dark);rect(68,62,25,25,dark);rect(68,65,23,4,'#39493a');
      rect(53,80,54,4,dark);
    }else if(selected===1){
      for(let r=80;r>0;r-=4)disk(80,44,r,r%8?pine:dark);
      for(let x=-53;x<=53;x++){
        const h=Math.round(26*(1-Math.pow(x/53,2)));
        rect(80+x,44-h,1,2*h+1,light);
      }
      const x=80+Math.round(Math.sin(tick*.24)*15);
      disk(x,44,20,rust);disk(x,44,16,gold);disk(x,44,12,dark);disk(x-5,38,4,light);
    }else{
      stars(1,2,156,82);
      rect(24,21,112,61,rust);
      for(let j=0;j<2;j++)for(let i=0;i<50;i++){
        const x=j?80+i:79-i,y=12+Math.round(Math.pow(i-30,2)/100);
        rect(x,y,1,55,j?'#e7cd97':light);
        for(let l=0;l<7;l++)if(i>6&&i<42-l%3*4)rect(x,y+10+l*5,1,1,pine);
      }
      rect(77,19,5,56,'#c69252');rect(103,11,7,19,rust);
      rect(45+tick%6*4,56,2,5,dark);
    }
  }
  function cycle(step){
    selected=(selected+step+previews.length)%previews.length;
    const [name,url]=previews[selected];
    screenLink.href=url;
    one('.display strong').textContent=name;
    one('.brand small').textContent=(selected+1)+' / 3';
    one('.launch').setAttribute('aria-label','Open '+name);
    drawScene();
  }
  pocket.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>cycle(Number(b.dataset.step)));
  one('.launch').onclick=()=>screenLink.click();
  pocket.onkeydown=e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();cycle(e.key==='ArrowLeft'?-1:1)}
    if(e.key.toLowerCase()==='a')screenLink.click();
  };
  function animate(){
    clearInterval(timer);
    if(visible&&!document.hidden&&!reduce.matches)timer=setInterval(()=>{tick++;drawScene()},220);
  }
  drawScene();
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;animate()}).observe(pocket);
  document.addEventListener('visibilitychange',animate);
  reduce.addEventListener('change',animate);

  const notes = [
    ['Perception Lab','Try a different perspective','Choose a study, then move the intensity slider. Watch how the same scene changes as you adjust it. Try combining two perspectives with Mix +.'],
    ['Corpus Vivens','Read the engraving','Look at the heart, lungs and legs. Each tells a different part of the day’s story through resting pulse, breathing rate and walking distance.']
  ];
  document.querySelectorAll('#gh-repos > .h-card').forEach((front, i) => {
    if (!notes[i]) return;
    const [name, title, text] = notes[i];
    const box = document.createElement('div');
    box.className = 'folio';
    box.innerHTML = '<div class="rotor"><div class="reverse notes-back"><small></small><h3></h3><p></p><a></a></div></div><button type="button"></button>';
    const panel = box.firstChild, reverse = panel.firstChild, button = box.lastChild;
    reverse.querySelector('small').textContent = '0' + (i+1) + ' / ' + name;
    reverse.querySelector('h3').textContent = title;
    reverse.querySelector('p').textContent = text;
    const visit = reverse.querySelector('a');
    visit.href = (front.matches('a') ? front : front.querySelector('a')).href;
    visit.textContent = 'Open ' + name + ' ↗';
    visit.target = '_blank';
    visit.rel = 'noopener';
    front.replaceWith(box);
    panel.prepend(front);
    bindFlip(button, panel, back => {
      front.inert = back;
      reverse.inert = !back;
      button.textContent = back ? '↶ Back to project' : '↻ Flip for notes';
      button.title = 'Drag sideways or click to flip';
      button.setAttribute('aria-label', name + ' · ' + button.textContent.slice(2));
    });
  });

  one('#refresh').addEventListener('click', () => {
    if (reduce.matches) return;
    document.querySelectorAll('.feed > :not([hidden]) b').forEach((row, i) => {
      row.animate([{transform:'rotateX(0)'},{transform:'rotateX(-90deg)',offset:.49},
        {transform:'rotateX(90deg)',offset:.51},{transform:'rotateX(0)'}],
        {duration:360,delay:i*65});
    });
  });
  const copy = one('#copy-email');
  new MutationObserver(() => {
    one('.h-contact').classList.toggle('stamped', copy.textContent === 'Copied');
  }).observe(copy,{childList:true});
})();
