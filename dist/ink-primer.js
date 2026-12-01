import {makeFragment} from './ink-model.js?v=20261201-crop04';
import {t} from './i18n.js?v=20261201-crop04';

const lessons = [
  ['01 / THE INPUT','Keep the depth. Follow the surface.',
   'The CT is read at 17 depths through the surface the segmentation found. The middle slice is that surface; one side goes into the sheet, the other toward the next wrap, often pressed close. Ink lies on the surface, so it shows near the middle slices, and one flat image can miss it.',
   'Move the slider through the 17 slices and watch where the letters appear. The surface tells the model where to look; it does not say where the ink is.'],
  ['02 / THE SUPERVISION','Unlabelled is an unanswered question.',
   'An ink label tells the model what to predict. A separate supervision mask tells the loss where that label is trusted. Inside it, both ink and clean background teach the detector. Outside it, pixels are ignored.',
   'Reveal the mask. The teaching region is deliberately smaller than the fragment. A held-out region stays outside training.'],
  ['03 / THE NETWORK','Learn a rule. Reuse it elsewhere.',
   'One shared 9 µm model family takes 17 slices, combines local depth features in a 3D stem, then feeds a 2D U-Net. The encoder gathers context; decoder connections bring fine spatial detail back into the ink map.',
   'Switch operations. Training adds a loss and a weight update. Inference applies the saved weights to new CT.'],
  ['04 / THE OUTPUT','A score is an invitation to investigate.',
   'At inference, overlapping patches produce scores that are blended into a map. Inspect repeatable strokes, background false positives and reserved evidence. A threshold can make the same output look dramatically different.',
   'Move the display cutoff. This schematic includes a false-positive blob: a confident-looking mark can still be wrong.']
];

// All imagery here is an explicit synthetic schematic, separate from the trainable lab.
export function primerPixels(fragment,{depth=8,view='ct',cutoff=.3}={}) {
  const rgba=new Uint8ClampedArray(fragment.w*fragment.h*4);
  for(let i=0;i<fragment.valid.length;i++) {
    let color=[11,16,13];
    if(fragment.valid[i]) {
      const x=i%fragment.w*216/fragment.w,y=Math.floor(i/fragment.w)*144/fragment.h;
      const trusted=x>24&&x<103&&y>35&&y<105;
      // Schematic depth profile. The stack is centred on the segmented surface (slice 9 of 17).
      // This sheet fills slices 9–16, the ink lies on its surface (slices 8–10), slices 4–8 cross
      // the gap, and slices 1–3 reach the next wrap pressed close, which carries no ink here.
      const sheet=1/(1+Math.exp(-(depth-7.5)*2.5))/(1+Math.exp((depth-15.5)*2.5)),next=.7/(1+Math.exp((depth-2.5)*2.5));
      const inkBand=Math.exp(-((depth-8)**2));
      const ct=Math.min(1,.08+(fragment.slices[0][i]-.08)*Math.max(sheet,next)+fragment.truth[i]*.35*inkBand);
      const truth=fragment.truth[i];
      const score=Math.max(0,Math.min(1,.08+truth*.76+.05*Math.sin(x*.7+y*.3)+.58*Math.exp(-((x-163)**2+(y-111)**2)/55)));
      color=[ct*225,ct*230,ct*224];
      if(view==='labels')color=trusted?(truth>.4?[255,145,121]:[32,48,39]):[57,65,57];
      if(view==='mask')color=trusted?[181,229,125]:[32,39,33];
      if(view==='map')color=score>=cutoff?[score*240,score*245,score*228]:[11,16,13];
    }
    rgba.set([...color,255],i*4);
  }
  return rgba;
}

export function initInkPrimer() {
  const root=document.getElementById('ink-primer');if(!root)return;
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');if(!ctx)return;
  const fragment=makeFragment(17,3),scratch=document.createElement('canvas');
  scratch.width=fragment.w;scratch.height=fragment.h;
  const sx=scratch.getContext('2d'),tabs=[...root.querySelectorAll('[data-primer-step]')];
  let step=0,depth=2,mask=false,training=true,cutoff=.3,oldWidth=0;
  const $=s=>root.querySelector(s);
  function text(value,x,y,size=13,color='#bac6b6') {const r=canvas.getBoundingClientRect().width,m=ctx.getTransform(),k=Math.hypot(m.a,m.b)*(r/canvas.width);if(k>0&&size*k<12)size=12/k;ctx.fillStyle=color;ctx.font=`${size}px system-ui,sans-serif`;ctx.fillText(value,x,y);}
  // Box labels are translated first, then wrapped (and shrunk only if needed) to stay inside the box.
  function box(x,y,w,h,label,color='#d3f87a') {
    ctx.fillStyle='#172218';ctx.strokeStyle=color;ctx.lineWidth=1;ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h);
    const r=canvas.getBoundingClientRect().width,m=ctx.getTransform(),k=Math.hypot(m.a,m.b)*(r/canvas.width);
    let size=k>0&&13*k<12?12/k:13,lines=[];const words=t(label).split(/\s+/),room=w-16;
    for(let tries=0;tries<6;tries++){
      ctx.font=`${size}px system-ui,sans-serif`;lines=[];let line='';
      for(const word of words){const next=line?`${line} ${word}`:word;if(line&&ctx.measureText(next).width>room){lines.push(line);line=word;}else line=next;}
      if(line)lines.push(line);
      if(Math.max(...lines.map(l=>ctx.measureText(l).width))<=room&&lines.length*size*1.25<=h-8)break;
      size*=.9;
    }
    const lead=size*1.25,top=y+h/2-(lines.length*lead)/2+size*.9;
    ctx.fillStyle=color;lines.forEach((l,i)=>ctx.fillText(l,x+8,top+i*lead));
  }
  // A sentence wrapped to a width (translated first, so the words of the reader's language wrap).
  function para(value,x,y,width,size=13,color='#bac6b6') {
    const r=canvas.getBoundingClientRect().width,m=ctx.getTransform(),k=Math.hypot(m.a,m.b)*(r/canvas.width);if(k>0&&size*k<12)size=12/k;
    ctx.font=`${size}px system-ui,sans-serif`;const lines=[];let line='';
    for(const word of t(value).split(/\s+/)){const next=line?`${line} ${word}`:word;if(line&&ctx.measureText(next).width>width){lines.push(line);line=word;}else line=next;}
    if(line)lines.push(line);
    ctx.fillStyle=color;lines.forEach((l,i)=>ctx.fillText(l,x,y+i*size*1.3));
    return y+lines.length*size*1.3;
  }
  function arrow(x1,y1,x2,y2,color='#d3f87a') {ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();const a=Math.atan2(y2-y1,x2-x1);ctx.beginPath();ctx.moveTo(x2-7*Math.cos(a-.5),y2-7*Math.sin(a-.5));ctx.lineTo(x2,y2);ctx.lineTo(x2-7*Math.cos(a+.5),y2-7*Math.sin(a+.5));ctx.stroke();}
  function image(view,x,y,w,h,d=depth) {sx.putImageData(new ImageData(primerPixels(fragment,{view,depth:d,cutoff}),fragment.w,fragment.h),0,0);ctx.drawImage(scratch,x,y,w,h);}
  function draw() {
    const narrow=canvas.clientWidth<500,w=narrow?360:600,h=narrow?(step===0?470:step===2?365:330):330;
    const ratio=Math.min(devicePixelRatio||1,3),scale=canvas.clientWidth/w*ratio;
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);canvas.style.aspectRatio=`${w}/${h}`;
    ctx.setTransform(scale,0,0,scale,0,0);ctx.fillStyle='#0b100d';ctx.fillRect(0,0,w,h);
    const x=20,gap=narrow?24:40,pw=(w-40-gap)/2,ph=pw*2/3,right=x+pw+gap,top=narrow?92:76;
    if(step===0) {
      // Left: the stack seen from the side, one line per slice. Right: the chosen slice.
      // On a phone the two sit one above the other, each at full width.
      const sw=narrow?w-40:pw,sh=narrow?160:ph,stop=narrow?48:top;
      text('SIDE VIEW · 17 SLICES',x,32,13,'#d3f87a');if(!narrow)text('THE CHOSEN SLICE',right,32,13,'#d3f87a');
      const row=sh/16,yOf=k=>stop+k*row;
      // Next wrap at the top, a gap, then this sheet from the surface (the middle slice) down.
      ctx.fillStyle='#2e2a21';ctx.fillRect(x,yOf(0)-row/2,sw,row*3);
      ctx.fillStyle='#3a3427';ctx.fillRect(x,yOf(8),sw,row*7.5);
      ctx.fillStyle='rgba(255,145,121,.55)';ctx.fillRect(x,yOf(8)-row*.45,sw,row*.9);
      for(let k=0;k<17;k++){const on=k===depth;ctx.strokeStyle=on?'#d3f87a':'#56634f';ctx.lineWidth=on?3:1;ctx.beginPath();ctx.moveTo(x,yOf(k));ctx.lineTo(x+sw,yOf(k));ctx.stroke();}
      // Labels sit on a dark chip at the right edge, so the slice lines never cross the words.
      const chip=(label,k,color)=>{ctx.font='12px system-ui,sans-serif';text('',0,0,12);const size=parseFloat(ctx.font),tw=ctx.measureText(label).width,cx=x+sw-tw-14,cy=yOf(k);
        ctx.fillStyle='#0b100d';ctx.fillRect(cx-6,cy-size*.75,tw+12,size*1.5);text(label,cx,cy+size*.35,12,color);};
      chip('next wrap, pressed close',1,'#bac6b6');chip('gap',5,'#bac6b6');chip('ink on the surface',8,'#ff9179');chip('this sheet',12,'#d8c9a8');
      const visible=Math.abs(depth-8)<=1,note=visible?'Ink visible at this depth':'No ink at this depth',noteColor=visible?'#ff9179':'#bac6b6';
      if(narrow) {
        const it=262,iw=210,ih=140,tx=x+iw+14;
        text('THE CHOSEN SLICE',x,248,13,'#d3f87a');image('ct',x,it,iw,ih);
        text(`Slice ${depth+1} / 17`,tx,it+16,13,'#e9ecde');para(note,tx,it+42,w-20-tx,12,noteColor);
        para('The stack is centred on the surface, so the ink shows near the middle slices.',x,it+ih+30,w-40,12);
      } else {
        image('ct',right,top,pw,ph);
        text(`Slice ${depth+1} / 17`,right,top+ph+28,13,'#e9ecde');
        text(note,right+110,top+ph+28,13,noteColor);
        text('The stack is centred on the surface, so the ink shows near the middle slices.',x,h-25,13);
      }
    } else if(step===1) {
      if(narrow){para('INK LABELS',x,30,pw,12,'#ff9179');para('SUPERVISION MASK',right,30,pw,12,'#d3f87a');}else{text('INK LABELS',x,32,13,'#ff9179');text('SUPERVISION MASK',right,32,13,'#d3f87a');}
      image('labels',x,top,pw,ph);image(mask?'mask':'ct',right,top,pw,ph);
      para('Coral: known ink',x,top+ph+30,pw,12,'#ff9179');para(mask?'Lime: trusted pixels':'Reveal which pixels count',right,top+ph+30,pw,12,mask?'#d3f87a':'#bac6b6');
      if(narrow)para('The rest of the fragment contributes no training loss.',x,h-42,w-40,12);else text('The rest of the fragment contributes no training loss.',x,h-25,13);
    } else if(step===2) {
      if(narrow) {
        [['17-slice CT patch','#bac6b6'],['Local 3D stem','#93caca'],['2D U-Net: context + detail','#d3f87a'],['2D ink scores','#e9ecde']].forEach(([label,color],i)=>{box(28,18+i*65,w-56,44,label,color);if(i<3)arrow(w/2,64+i*65,w/2,79+i*65);});
        text(training?'Labels → loss → weight update':'New CT → saved weights → scores',28,314,13,training?'#ff9179':'#93caca');
        text(training?'Repeat with ink and background examples.':'Weights remain fixed during inference.',28,342,12);
      } else {
        box(15,88,108,100,'17 CT slices','#bac6b6');arrow(125,138,151,138);
        box(155,88,103,100,'3D stem','#93caca');arrow(261,138,285,138);
        box(290,59,151,160,'2D U-Net');
        for(let k=0;k<3;k++){ctx.strokeStyle='#7b9456';ctx.strokeRect(304+k*17,77+k*12,20,22);ctx.strokeRect(404-k*17,77+k*12,20,22);ctx.beginPath();ctx.moveTo(324+k*17,88+k*12);ctx.lineTo(404-k*17,88+k*12);ctx.stroke();}
        text('context + detail',308,194,12);arrow(445,138,468,138);box(472,88,111,100,'Ink scores','#e9ecde');
        if(training){box(392,257,188,38,'Compare with labels','#ff9179');arrow(528,190,528,252,'#ff9179');arrow(389,276,208,276,'#ff9179');arrow(208,276,208,192,'#ff9179');text('loss → gradients → update weights',31,318,13,'#ff9179');}
        else{text('New CT patches pass through the saved detector.',30,275,15,'#93caca');text('No loss calculation or optimizer step is needed.',30,305,13);}
      }
    } else {
      if(narrow){para('OVERLAPPING CT PATCHES',x,30,pw,12,'#93caca');para('BLENDED INK SCORES',right,30,pw,12,'#d3f87a');}else{text('OVERLAPPING CT PATCHES',x,32,13,'#93caca');text('BLENDED INK SCORES',right,32,13,'#d3f87a');}
      image('ct',x,top,pw,ph);image('map',right,top,pw,ph);
      ctx.strokeStyle='#93caca';ctx.setLineDash([4,4]);for(let k=0;k<3;k++)ctx.strokeRect(x+pw*.12+k*pw*.19,top+ph*.24,pw*.35,ph*.5);ctx.setLineDash([]);
      para(`Display cutoff: ${cutoff.toFixed(2)}`,right,top+ph+28,pw,12,'#e9ecde');
      if(narrow)para('Compare strokes, depth windows and background.',x,h-42,w-40,12);else text('Compare strokes, depth windows and background.',x,h-25,13);
    }
  }
  function render() {
    const [kicker,title,description,detail]=lessons[step];
    $('#primer-kicker').textContent=kicker;$('#primer-title').textContent=title;$('#primer-description').textContent=description;$('#primer-detail').textContent=detail;
    tabs.forEach((b,i)=>{b.setAttribute('aria-selected',String(i===step));b.tabIndex=i===step?0:-1;});
    $('#primer-panel').setAttribute('aria-labelledby',`primer-tab-${step}`);
    root.querySelectorAll('[data-primer-controls]').forEach(e=>e.hidden=Number(e.dataset.primerControls)!==step);
    canvas.setAttribute('aria-label',`${title} ${detail} Synthetic schematic.`);draw();
  }
  tabs.forEach((b,i)=>b.addEventListener('click',()=>{step=i;render();}));
  $('.primer-tabs').addEventListener('keydown',e=>{const i=tabs.indexOf(document.activeElement);if(i<0||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();step=e.key==='Home'?0:e.key==='End'?3:(i+(e.key==='ArrowRight'?1:-1)+4)%4;render();tabs[step].focus();});
  $('#primer-depth').addEventListener('input',e=>{depth=Number(e.target.value);$('#primer-depth-value').textContent=`${depth+1} / 17`;draw();});
  $('#primer-mask').addEventListener('click',e=>{mask=!mask;e.currentTarget.setAttribute('aria-pressed',String(mask));e.currentTarget.textContent=mask?'Hide the supervision mask':'Reveal the supervision mask';draw();});
  root.querySelectorAll('[data-primer-operation]').forEach(b=>b.addEventListener('click',()=>{training=b.dataset.primerOperation==='train';root.querySelectorAll('[data-primer-operation]').forEach(e=>e.setAttribute('aria-pressed',String((e.dataset.primerOperation==='train')===training)));$('#primer-operation-note').textContent=training?'Training compares scores with trusted labels, then updates the weights.':'Inference uses the saved weights. New fragments do not update them.';draw();}));
  $('#primer-cutoff').addEventListener('input',e=>{cutoff=Number(e.target.value)/100;$('#primer-cutoff-value').textContent=cutoff.toFixed(2);draw();});
  new ResizeObserver(()=>{if(canvas.clientWidth!==oldWidth){oldWidth=canvas.clientWidth;draw();}}).observe(canvas.parentElement);
  render();
}
