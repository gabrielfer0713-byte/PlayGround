(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))n(i);new MutationObserver(i=>{for(const r of i)if(r.type==="childList")for(const o of r.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&n(o)}).observe(document,{childList:!0,subtree:!0});function e(i){const r={};return i.integrity&&(r.integrity=i.integrity),i.referrerPolicy&&(r.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?r.credentials="include":i.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function n(i){if(i.ep)return;i.ep=!0;const r=e(i);fetch(i.href,r)}})();const on=s=>440*Math.pow(2,(s-69)/12);class Ch{constructor(){this.ctx=null,this.musicOn=!0,this.paused=!1,this.musicBus=null,this.sfxBus=null,this.loops={},this.step=0,this.nextStepTime=0,this.timer=null}init(){if(this.ctx){this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{});return}const t=window.AudioContext||window.webkitAudioContext;if(t)try{this.ctx=new t,this.master=this.ctx.createGain(),this.master.gain.value=.9;const e=this.ctx.createDynamicsCompressor();e.threshold.value=-16,e.ratio.value=5,this.master.connect(e).connect(this.ctx.destination),this.musicBus=this.ctx.createGain(),this.musicBus.gain.value=this.musicOn?.3:0,this.musicBus.connect(this.master),this.sfxBus=this.ctx.createGain(),this.sfxBus.gain.value=.8,this.sfxBus.connect(this.master),this.noiseBuf=this._makeNoise(),this._startSequencer()}catch(e){console.warn("Audio indisponível:",e),this.ctx=null}}_makeNoise(){const t=this.ctx.sampleRate*1.2,e=this.ctx.createBuffer(1,t,this.ctx.sampleRate),n=e.getChannelData(0);for(let i=0;i<t;i++)n[i]=Math.random()*2-1;return e}setMusic(t){this.musicOn=t,this.musicBus&&this.ctx&&(this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime),this.musicBus.gain.linearRampToValueAtTime(t?this.paused?.14:.3:0,this.ctx.currentTime+.12))}setPaused(t){this.paused=t,this.musicBus&&this.ctx&&(this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime),this.musicBus.gain.linearRampToValueAtTime(this.musicOn?t?.14:.3:0,this.ctx.currentTime+.15))}_osc(t,e,n,i,r,{endFreq:o,attack:a=.008,filter:l,dest:c}={}){if(!this.ctx)return;const h=Math.max(n??this.ctx.currentTime,this.ctx.currentTime),u=this.ctx.createOscillator(),d=this.ctx.createGain();u.type=t,u.frequency.setValueAtTime(e,h),o&&u.frequency.exponentialRampToValueAtTime(Math.max(20,o),h+i),d.gain.setValueAtTime(1e-4,h),d.gain.exponentialRampToValueAtTime(Math.max(2e-4,r),h+a),d.gain.exponentialRampToValueAtTime(1e-4,h+i);let f=u;if(l){const m=this.ctx.createBiquadFilter();m.type=l.type||"lowpass",m.frequency.value=l.freq||1200,m.Q.value=l.q||.7,f.connect(m),f=m}f.connect(d).connect(c||this.sfxBus),u.start(h),u.stop(h+i+.03)}_noise(t,e,n,{type:i="bandpass",freq:r=1200,endFreq:o,q:a=.8,attack:l=.006,dest:c}={}){if(!this.ctx||!this.noiseBuf)return;const h=Math.max(t??this.ctx.currentTime,this.ctx.currentTime),u=this.ctx.createBufferSource();u.buffer=this.noiseBuf,u.loop=!0;const d=this.ctx.createBiquadFilter();d.type=i,d.frequency.setValueAtTime(r,h),o&&d.frequency.exponentialRampToValueAtTime(Math.max(30,o),h+e),d.Q.value=a;const f=this.ctx.createGain();f.gain.setValueAtTime(1e-4,h),f.gain.exponentialRampToValueAtTime(Math.max(2e-4,n),h+l),f.gain.exponentialRampToValueAtTime(1e-4,h+e),u.connect(d).connect(f).connect(c||this.sfxBus),u.start(h,Math.random()),u.stop(h+e+.05)}_startSequencer(){this.nextStepTime=this.ctx.currentTime+.08,this.timer=setInterval(()=>this._schedule(),60)}_schedule(){if(!this.ctx)return;const t=60/112/4;for(;this.nextStepTime<this.ctx.currentTime+.26;)this.paused||this._musicStep(this.step,this.nextStepTime),this.nextStepTime+=t,this.step=(this.step+1)%64}_musicStep(t,e){if(!this.musicBus)return;const n=Math.floor(t/16)%4,i=t%16,r=[40,36,43,38],o=[[52,55,59,64],[48,52,55,60],[55,59,62,67],[50,54,57,62]],a=r[n],l=o[n],c=this.musicBus;if(i%4===0&&(this._osc("sine",150,e,.22,.62,{endFreq:44,dest:c}),this._noise(e,.03,.16,{type:"highpass",freq:2400,dest:c})),(i===4||i===12)&&(this._noise(e,.14,.22,{type:"bandpass",freq:1900,q:.9,dest:c}),this._osc("triangle",190,e,.08,.1,{endFreq:120,dest:c})),i%2===1&&this._noise(e,.035,.055,{type:"highpass",freq:7e3,dest:c}),[0,2,3,6,8,10,11,14].includes(i)){const u=i===6||i===14?12:0;this._osc("sawtooth",on(a+u),e,.17,.2,{endFreq:on(a+u)*.98,filter:{type:"lowpass",freq:520,q:4},dest:c}),this._osc("square",on(a+u-12),e,.18,.12,{filter:{type:"lowpass",freq:260},dest:c})}const h=[0,2,1,3,2,1,3,2];if(i%2===0){const u=l[h[i/2%h.length]]+12;this._osc("triangle",on(u),e,.19,.075,{endFreq:on(u)*1.005,dest:c}),this._osc("sawtooth",on(u),e,.1,.022,{filter:{type:"lowpass",freq:2800},dest:c})}if(i===0&&l.forEach((u,d)=>{this._osc("sawtooth",on(u),e,2.1,.032,{attack:.35,filter:{type:"lowpass",freq:900+d*120,q:1.2},dest:c})}),t>=32&&[0,4,7,10,12].includes(i)){const d=[l[3]+12,l[2]+12,l[3]+12,l[1]+12,l[2]+12][[0,4,7,10,12].indexOf(i)];this._osc("triangle",on(d),e,.36,.09,{dest:c,attack:.02})}}ui(){this._osc("triangle",720,void 0,.07,.08,{endFreq:980})}punch(t=!1){this._noise(void 0,t?.09:.055,t?.28:.2,{type:"bandpass",freq:t?900:1700,endFreq:300,q:1.2}),this._osc("sine",t?150:190,void 0,.09,.28,{endFreq:55})}hit(t=1){this._osc("triangle",260*t,void 0,.1,.2,{endFreq:70}),this._noise(void 0,.08,.14,{type:"highpass",freq:1800})}jump(){this._osc("sine",220,void 0,.22,.16,{endFreq:520}),this._noise(void 0,.12,.07,{type:"highpass",freq:2500})}land(){this._osc("sine",120,void 0,.25,.4,{endFreq:40}),this._noise(void 0,.22,.24,{type:"lowpass",freq:900,endFreq:180})}boltCharge(){this._osc("sawtooth",180,void 0,.32,.1,{endFreq:880,filter:{type:"bandpass",freq:1200,q:3}}),this._noise(void 0,.3,.07,{type:"highpass",freq:3e3})}boltFire(){this._osc("sawtooth",1400,void 0,.24,.16,{endFreq:180,filter:{type:"bandpass",freq:1600,q:2}}),this._noise(void 0,.2,.26,{type:"bandpass",freq:2200,endFreq:500,q:1.5})}zap(){this._noise(void 0,.16,.2,{type:"highpass",freq:2600}),this._osc("square",860,void 0,.1,.08,{endFreq:160})}tornadoStart(){if(!this.ctx)return;this.tornadoStop(.05);const t=this.ctx.createBufferSource();t.buffer=this.noiseBuf,t.loop=!0;const e=this.ctx.createBiquadFilter();e.type="bandpass",e.frequency.value=380,e.Q.value=1.8;const n=this.ctx.createOscillator(),i=this.ctx.createGain();n.frequency.value=7.5,i.gain.value=.18,n.connect(i).connect(e.frequency);const r=this.ctx.createGain();r.gain.setValueAtTime(1e-4,this.ctx.currentTime),r.gain.exponentialRampToValueAtTime(.32,this.ctx.currentTime+.25),t.connect(e).connect(r).connect(this.sfxBus),t.start(),n.start(),this.loops.tornado={src:t,lfo:n,gain:r},this._osc("sawtooth",110,void 0,.5,.1,{endFreq:260,filter:{type:"lowpass",freq:700}})}tornadoStop(t=.35){const e=this.loops.tornado;if(!e||!this.ctx)return;const n=this.ctx.currentTime;e.gain.gain.cancelScheduledValues(n),e.gain.gain.setValueAtTime(Math.max(1e-4,e.gain.gain.value),n),e.gain.gain.exponentialRampToValueAtTime(1e-4,n+t);try{e.src.stop(n+t+.05),e.lfo.stop(n+t+.05)}catch{}this.loops.tornado=null}tornadoBurst(){this._noise(void 0,.7,.5,{type:"lowpass",freq:2400,endFreq:140,q:.7}),this._osc("sine",130,void 0,.55,.45,{endFreq:34}),this._osc("triangle",320,void 0,.4,.15,{endFreq:60})}phaseStart(){if(!this.ctx)return;this.phaseStop(.04);const t=this.ctx.currentTime,e=this.ctx.createGain();e.gain.setValueAtTime(1e-4,t),e.gain.exponentialRampToValueAtTime(.1,t+.08);const n=this.ctx.createBiquadFilter();n.type="bandpass",n.frequency.value=1300,n.Q.value=1.1;const i=[];[61,122,183].forEach((l,c)=>{const h=this.ctx.createOscillator();h.type=c===0?"sawtooth":"square",h.frequency.value=l;const u=this.ctx.createGain();u.gain.value=c===0?.5:.22,h.connect(u).connect(n),h.start(),i.push(h)});const r=this.ctx.createOscillator(),o=this.ctx.createGain();r.type="square",r.frequency.value=34,o.gain.value=.045;const a=this.ctx.createGain();a.gain.value=.055,r.connect(o).connect(a.gain),a.connect(e),n.connect(e).connect(this.sfxBus),r.start(),i.push(r),this.loops.phase={oscs:i,gain:e}}phaseStop(t=.25){const e=this.loops.phase;if(!e||!this.ctx)return;const n=this.ctx.currentTime;e.gain.gain.cancelScheduledValues(n),e.gain.gain.setValueAtTime(Math.max(1e-4,e.gain.gain.value),n),e.gain.gain.exponentialRampToValueAtTime(1e-4,n+t),e.oscs.forEach(i=>{try{i.stop(n+t+.05)}catch{}}),this.loops.phase=null}timeStopStart(){this._osc("sine",180,void 0,1.3,.6,{endFreq:26,attack:.01}),this._osc("sawtooth",1320,void 0,.7,.13,{endFreq:110,filter:{type:"lowpass",freq:1600,q:3}}),this._noise(void 0,.9,.38,{type:"bandpass",freq:3200,endFreq:180,q:1.1}),[72,76,79,84].forEach((t,e)=>this._osc("sine",on(t),void 0,1.4,.1,{attack:.02+e*.01}))}timeStopTick(t=!1){this._osc("square",t?1500:1100,void 0,.035,t?.12:.07,{endFreq:700})}timeStopRelease(){this._noise(void 0,1.05,.62,{type:"lowpass",freq:4200,endFreq:120,q:.6}),this._osc("sine",90,void 0,.9,.65,{endFreq:28}),this._osc("sawtooth",220,void 0,.75,.22,{endFreq:880,filter:{type:"lowpass",freq:2400,q:2}}),[64,67,71,76,79].forEach((t,e)=>this._osc("triangle",on(t),void 0,.7,.12,{attack:.01+e*.025}))}targetDown(){this._osc("sawtooth",560,void 0,.55,.14,{endFreq:55,filter:{type:"lowpass",freq:900}}),this._noise(void 0,.35,.25,{type:"bandpass",freq:1200,endFreq:150})}targetReboot(){this._osc("sine",180,void 0,.45,.12,{endFreq:760}),this._osc("triangle",760,void 0,.12,.08,{endFreq:980})}victory(){[60,64,67,72,76,79].forEach((t,e)=>this._osc("triangle",on(t),this.ctx?this.ctx.currentTime+e*.11:void 0,.7,.16,{attack:.015}))}defeat(){[57,53,50,45].forEach((t,e)=>this._osc("sawtooth",on(t),this.ctx?this.ctx.currentTime+e*.16:void 0,.6,.14,{filter:{type:"lowpass",freq:900}}))}stopAllLoops(){this.tornadoStop(.12),this.phaseStop(.12)}}const Ya={KeyJ:"p1",Digit1:"p1",KeyK:"p2",Digit2:"p2",KeyL:"p3",Digit3:"p3",KeyI:"p4",Digit4:"p4",KeyQ:"ult",KeyF:"ult",Space:"jump"};class Lh{constructor({onPause:t,onOrbit:e,joystickEl:n,knobEl:i,canvas:r,buttons:o}){this.enabled=!1,this.keys=new Set,this.held=new Set,this.queue=[],this.joy={x:0,y:0,mag:0,pointerId:null,active:!1},this.orbit={pointerId:null,lastX:0,lastY:0},this.onPause=t,this.onOrbit=e,this.knobEl=i,this.joystickEl=n,this.buttons=o,window.addEventListener("keydown",c=>{if(c.code==="Escape"){c.preventDefault(),this.onPause?.();return}if(!this.enabled)return;const h=Ya[c.code];h&&(c.preventDefault(),c.repeat||this.press(h)),this.keys.add(c.code)}),window.addEventListener("keyup",c=>{this.keys.delete(c.code);const h=Ya[c.code];h&&this.held.delete(h)}),window.addEventListener("blur",()=>this.clear()),n.addEventListener("pointerdown",c=>{!this.enabled||this.joy.pointerId!==null||(c.preventDefault(),n.setPointerCapture?.(c.pointerId),this.joy.pointerId=c.pointerId,this.joy.active=!0,this.updateJoystick(c))}),n.addEventListener("pointermove",c=>{c.pointerId===this.joy.pointerId&&(c.preventDefault(),this.updateJoystick(c))});const a=c=>{c.pointerId===this.joy.pointerId&&(this.joy.pointerId=null,this.joy.active=!1,this.joy.x=this.joy.y=this.joy.mag=0,this.knobEl.style.transform="translate(-50%, -50%)",n.classList.remove("active"))};n.addEventListener("pointerup",a),n.addEventListener("pointercancel",a),n.addEventListener("lostpointercapture",a),o.forEach(c=>{const h=c.dataset.action;c.addEventListener("pointerdown",d=>{this.enabled&&(d.preventDefault(),d.stopPropagation(),c.setPointerCapture?.(d.pointerId),c.classList.add("down"),this.press(h))});const u=d=>{d.preventDefault?.(),d.stopPropagation?.(),c.classList.remove("down"),this.held.delete(h)};c.addEventListener("pointerup",u),c.addEventListener("pointercancel",u),c.addEventListener("lostpointercapture",u),c.addEventListener("contextmenu",d=>d.preventDefault())}),r.addEventListener("pointerdown",c=>{!this.enabled||this.orbit.pointerId!==null||(this.orbit.pointerId=c.pointerId,this.orbit.lastX=c.clientX,this.orbit.lastY=c.clientY,r.setPointerCapture?.(c.pointerId))}),r.addEventListener("pointermove",c=>{if(c.pointerId!==this.orbit.pointerId)return;const h=c.clientX-this.orbit.lastX,u=c.clientY-this.orbit.lastY;this.orbit.lastX=c.clientX,this.orbit.lastY=c.clientY,this.onOrbit?.(h,u)});const l=c=>{c.pointerId===this.orbit.pointerId&&(this.orbit.pointerId=null)};r.addEventListener("pointerup",l),r.addEventListener("pointercancel",l),r.addEventListener("contextmenu",c=>c.preventDefault())}updateJoystick(t){const e=this.joystickEl.getBoundingClientRect(),n=e.left+e.width/2,i=e.top+e.height/2,r=e.width*.31;let o=t.clientX-n,a=t.clientY-i;const l=Math.hypot(o,a);l>r&&(o=o/l*r,a=a/l*r);const c=o/r,h=-a/r;this.joy.x=c,this.joy.y=h,this.joy.mag=Math.min(1,Math.hypot(c,h)),this.joystickEl.classList.add("active"),this.knobEl.style.transform=`translate(calc(-50% + ${o}px), calc(-50% + ${a}px))`}press(t){this.enabled&&(this.queue.push(t),this.held.add(t))}keyboardVector(){let t=0,e=0;(this.keys.has("KeyW")||this.keys.has("ArrowUp"))&&(e+=1),(this.keys.has("KeyS")||this.keys.has("ArrowDown"))&&(e-=1),(this.keys.has("KeyA")||this.keys.has("ArrowLeft"))&&(t-=1),(this.keys.has("KeyD")||this.keys.has("ArrowRight"))&&(t+=1);const n=Math.hypot(t,e);return n>1&&(t/=n,e/=n),{x:t,y:e,mag:Math.min(1,n)}}getMoveVector(){const t=this.keyboardVector();return this.joy.mag>.08?{x:this.joy.x,y:this.joy.y,mag:this.joy.mag}:t}isHeld(t){return this.held.has(t)||t==="p1"&&this.keys.has("KeyJ")||t==="p1"&&this.keys.has("Digit1")}drainPressed(){const t=this.queue.slice();return this.queue.length=0,t}clear(){this.keys.clear(),this.held.clear(),this.queue.length=0,this.joy.x=this.joy.y=this.joy.mag=0,this.joy.pointerId=null,this.joy.active=!1,this.knobEl&&(this.knobEl.style.transform="translate(-50%, -50%)"),this.buttons.forEach(t=>t.classList.remove("down"))}setEnabled(t){this.enabled=t,t||this.clear()}}const wa="180",Ph=0,ja=1,Ih=2,Mc=1,Sc=2,Pn=3,Yn=0,Xe=1,Fe=2,Wn=0,zi=1,Pe=2,$a=3,Ja=4,Dh=5,oi=100,Uh=101,Nh=102,Fh=103,Oh=104,Bh=200,kh=201,zh=202,Vh=203,Po=204,Io=205,Hh=206,Gh=207,Wh=208,Xh=209,qh=210,Yh=211,jh=212,$h=213,Jh=214,Do=0,Uo=1,No=2,Xi=3,Fo=4,Oo=5,Bo=6,ko=7,bc=0,Zh=1,Kh=2,Xn=0,Qh=1,tu=2,eu=3,Ec=4,nu=5,iu=6,su=7,Za="attached",ru="detached",wc=300,qi=301,Yi=302,zo=303,Vo=304,Ur=306,Sr=1e3,Gn=1001,Ho=1002,en=1003,ou=1004,Fs=1005,vn=1006,Hr=1007,li=1008,Sn=1009,Tc=1010,Ac=1011,Ss=1012,Ta=1013,hi=1014,xn=1015,Us=1016,Aa=1017,Ra=1018,bs=1020,Rc=35902,Cc=35899,Lc=1021,Pc=1022,cn=1023,Es=1026,ws=1027,Ic=1028,Ca=1029,Dc=1030,La=1031,Pa=1033,gr=33776,_r=33777,vr=33778,xr=33779,Go=35840,Wo=35841,Xo=35842,qo=35843,Yo=36196,jo=37492,$o=37496,Jo=37808,Zo=37809,Ko=37810,Qo=37811,ta=37812,ea=37813,na=37814,ia=37815,sa=37816,ra=37817,oa=37818,aa=37819,la=37820,ca=37821,ha=36492,ua=36494,da=36495,fa=36283,pa=36284,ma=36285,ga=36286,Uc=2200,_a=2201,au=2202,br=2300,va=2301,Gr=2302,Ni=2400,Fi=2401,Er=2402,Ia=2500,Nc=2501,lu=3200,cu=3201,Fc=0,hu=1,Vn="",Ye="srgb",ji="srgb-linear",wr="linear",oe="srgb",xi=7680,Ka=519,uu=512,du=513,fu=514,Oc=515,pu=516,mu=517,gu=518,_u=519,Qa=35044,tl="300 es",yn=2e3,Tr=2001;class pi{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){const n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){const n=this._listeners;if(n===void 0)return;const i=n[t];if(i!==void 0){const r=i.indexOf(e);r!==-1&&i.splice(r,1)}}dispatchEvent(t){const e=this._listeners;if(e===void 0)return;const n=e[t.type];if(n!==void 0){t.target=this;const i=n.slice(0);for(let r=0,o=i.length;r<o;r++)i[r].call(this,t);t.target=null}}}const Be=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];let el=1234567;const _s=Math.PI/180,Ts=180/Math.PI;function Dn(){const s=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Be[s&255]+Be[s>>8&255]+Be[s>>16&255]+Be[s>>24&255]+"-"+Be[t&255]+Be[t>>8&255]+"-"+Be[t>>16&15|64]+Be[t>>24&255]+"-"+Be[e&63|128]+Be[e>>8&255]+"-"+Be[e>>16&255]+Be[e>>24&255]+Be[n&255]+Be[n>>8&255]+Be[n>>16&255]+Be[n>>24&255]).toLowerCase()}function Xt(s,t,e){return Math.max(t,Math.min(e,s))}function Da(s,t){return(s%t+t)%t}function vu(s,t,e,n,i){return n+(s-t)*(i-n)/(e-t)}function xu(s,t,e){return s!==t?(e-s)/(t-s):0}function vs(s,t,e){return(1-e)*s+e*t}function yu(s,t,e,n){return vs(s,t,1-Math.exp(-e*n))}function Mu(s,t=1){return t-Math.abs(Da(s,t*2)-t)}function Su(s,t,e){return s<=t?0:s>=e?1:(s=(s-t)/(e-t),s*s*(3-2*s))}function bu(s,t,e){return s<=t?0:s>=e?1:(s=(s-t)/(e-t),s*s*s*(s*(s*6-15)+10))}function Eu(s,t){return s+Math.floor(Math.random()*(t-s+1))}function wu(s,t){return s+Math.random()*(t-s)}function Tu(s){return s*(.5-Math.random())}function Au(s){s!==void 0&&(el=s);let t=el+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function Ru(s){return s*_s}function Cu(s){return s*Ts}function Lu(s){return(s&s-1)===0&&s!==0}function Pu(s){return Math.pow(2,Math.ceil(Math.log(s)/Math.LN2))}function Iu(s){return Math.pow(2,Math.floor(Math.log(s)/Math.LN2))}function Du(s,t,e,n,i){const r=Math.cos,o=Math.sin,a=r(e/2),l=o(e/2),c=r((t+n)/2),h=o((t+n)/2),u=r((t-n)/2),d=o((t-n)/2),f=r((n-t)/2),m=o((n-t)/2);switch(i){case"XYX":s.set(a*h,l*u,l*d,a*c);break;case"YZY":s.set(l*d,a*h,l*u,a*c);break;case"ZXZ":s.set(l*u,l*d,a*h,a*c);break;case"XZX":s.set(a*h,l*m,l*f,a*c);break;case"YXY":s.set(l*f,a*h,l*m,a*c);break;case"ZYZ":s.set(l*m,l*f,a*h,a*c);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+i)}}function Ui(s,t){switch(t.constructor){case Float32Array:return s;case Uint32Array:return s/4294967295;case Uint16Array:return s/65535;case Uint8Array:return s/255;case Int32Array:return Math.max(s/2147483647,-1);case Int16Array:return Math.max(s/32767,-1);case Int8Array:return Math.max(s/127,-1);default:throw new Error("Invalid component type.")}}function Ge(s,t){switch(t.constructor){case Float32Array:return s;case Uint32Array:return Math.round(s*4294967295);case Uint16Array:return Math.round(s*65535);case Uint8Array:return Math.round(s*255);case Int32Array:return Math.round(s*2147483647);case Int16Array:return Math.round(s*32767);case Int8Array:return Math.round(s*127);default:throw new Error("Invalid component type.")}}const Vi={DEG2RAD:_s,RAD2DEG:Ts,generateUUID:Dn,clamp:Xt,euclideanModulo:Da,mapLinear:vu,inverseLerp:xu,lerp:vs,damp:yu,pingpong:Mu,smoothstep:Su,smootherstep:bu,randInt:Eu,randFloat:wu,randFloatSpread:Tu,seededRandom:Au,degToRad:Ru,radToDeg:Cu,isPowerOfTwo:Lu,ceilPowerOfTwo:Pu,floorPowerOfTwo:Iu,setQuaternionFromProperEuler:Du,normalize:Ge,denormalize:Ui};class xt{constructor(t=0,e=0){xt.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){const e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Xt(this.x,t.x,e.x),this.y=Xt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Xt(this.x,t,e),this.y=Xt(this.y,t,e),this}clampLength(t,e){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Xt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const n=this.dot(t)/e;return Math.acos(Xt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){const n=Math.cos(e),i=Math.sin(e),r=this.x-t.x,o=this.y-t.y;return this.x=r*n-o*i+t.x,this.y=r*i+o*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Oe{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,r,o,a){let l=n[i+0],c=n[i+1],h=n[i+2],u=n[i+3];const d=r[o+0],f=r[o+1],m=r[o+2],_=r[o+3];if(a===0){t[e+0]=l,t[e+1]=c,t[e+2]=h,t[e+3]=u;return}if(a===1){t[e+0]=d,t[e+1]=f,t[e+2]=m,t[e+3]=_;return}if(u!==_||l!==d||c!==f||h!==m){let g=1-a;const p=l*d+c*f+h*m+u*_,y=p>=0?1:-1,b=1-p*p;if(b>Number.EPSILON){const R=Math.sqrt(b),C=Math.atan2(R,p*y);g=Math.sin(g*C)/R,a=Math.sin(a*C)/R}const v=a*y;if(l=l*g+d*v,c=c*g+f*v,h=h*g+m*v,u=u*g+_*v,g===1-a){const R=1/Math.sqrt(l*l+c*c+h*h+u*u);l*=R,c*=R,h*=R,u*=R}}t[e]=l,t[e+1]=c,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,i,r,o){const a=n[i],l=n[i+1],c=n[i+2],h=n[i+3],u=r[o],d=r[o+1],f=r[o+2],m=r[o+3];return t[e]=a*m+h*u+l*f-c*d,t[e+1]=l*m+h*d+c*u-a*f,t[e+2]=c*m+h*f+a*d-l*u,t[e+3]=h*m-a*u-l*d-c*f,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){const n=t._x,i=t._y,r=t._z,o=t._order,a=Math.cos,l=Math.sin,c=a(n/2),h=a(i/2),u=a(r/2),d=l(n/2),f=l(i/2),m=l(r/2);switch(o){case"XYZ":this._x=d*h*u+c*f*m,this._y=c*f*u-d*h*m,this._z=c*h*m+d*f*u,this._w=c*h*u-d*f*m;break;case"YXZ":this._x=d*h*u+c*f*m,this._y=c*f*u-d*h*m,this._z=c*h*m-d*f*u,this._w=c*h*u+d*f*m;break;case"ZXY":this._x=d*h*u-c*f*m,this._y=c*f*u+d*h*m,this._z=c*h*m+d*f*u,this._w=c*h*u-d*f*m;break;case"ZYX":this._x=d*h*u-c*f*m,this._y=c*f*u+d*h*m,this._z=c*h*m-d*f*u,this._w=c*h*u+d*f*m;break;case"YZX":this._x=d*h*u+c*f*m,this._y=c*f*u+d*h*m,this._z=c*h*m-d*f*u,this._w=c*h*u-d*f*m;break;case"XZY":this._x=d*h*u-c*f*m,this._y=c*f*u-d*h*m,this._z=c*h*m+d*f*u,this._w=c*h*u+d*f*m;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){const n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){const e=t.elements,n=e[0],i=e[4],r=e[8],o=e[1],a=e[5],l=e[9],c=e[2],h=e[6],u=e[10],d=n+a+u;if(d>0){const f=.5/Math.sqrt(d+1);this._w=.25/f,this._x=(h-l)*f,this._y=(r-c)*f,this._z=(o-i)*f}else if(n>a&&n>u){const f=2*Math.sqrt(1+n-a-u);this._w=(h-l)/f,this._x=.25*f,this._y=(i+o)/f,this._z=(r+c)/f}else if(a>u){const f=2*Math.sqrt(1+a-n-u);this._w=(r-c)/f,this._x=(i+o)/f,this._y=.25*f,this._z=(l+h)/f}else{const f=2*Math.sqrt(1+u-n-a);this._w=(o-i)/f,this._x=(r+c)/f,this._y=(l+h)/f,this._z=.25*f}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Xt(this.dot(t),-1,1)))}rotateTowards(t,e){const n=this.angleTo(t);if(n===0)return this;const i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){const n=t._x,i=t._y,r=t._z,o=t._w,a=e._x,l=e._y,c=e._z,h=e._w;return this._x=n*h+o*a+i*c-r*l,this._y=i*h+o*l+r*a-n*c,this._z=r*h+o*c+n*l-i*a,this._w=o*h-n*a-i*l-r*c,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);const n=this._x,i=this._y,r=this._z,o=this._w;let a=o*t._w+n*t._x+i*t._y+r*t._z;if(a<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,a=-a):this.copy(t),a>=1)return this._w=o,this._x=n,this._y=i,this._z=r,this;const l=1-a*a;if(l<=Number.EPSILON){const f=1-e;return this._w=f*o+e*this._w,this._x=f*n+e*this._x,this._y=f*i+e*this._y,this._z=f*r+e*this._z,this.normalize(),this}const c=Math.sqrt(l),h=Math.atan2(c,a),u=Math.sin((1-e)*h)/c,d=Math.sin(e*h)/c;return this._w=o*u+this._w*d,this._x=n*u+this._x*d,this._y=i*u+this._y*d,this._z=r*u+this._z*d,this._onChangeCallback(),this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){const t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class w{constructor(t=0,e=0,n=0){w.prototype.isVector3=!0,this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(nl.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(nl.setFromAxisAngle(t,e))}applyMatrix3(t){const e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*i,this.y=r[1]*e+r[4]*n+r[7]*i,this.z=r[2]*e+r[5]*n+r[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){const e=this.x,n=this.y,i=this.z,r=t.elements,o=1/(r[3]*e+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*i+r[12])*o,this.y=(r[1]*e+r[5]*n+r[9]*i+r[13])*o,this.z=(r[2]*e+r[6]*n+r[10]*i+r[14])*o,this}applyQuaternion(t){const e=this.x,n=this.y,i=this.z,r=t.x,o=t.y,a=t.z,l=t.w,c=2*(o*i-a*n),h=2*(a*e-r*i),u=2*(r*n-o*e);return this.x=e+l*c+o*u-a*h,this.y=n+l*h+a*c-r*u,this.z=i+l*u+r*h-o*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){const e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*i,this.y=r[1]*e+r[5]*n+r[9]*i,this.z=r[2]*e+r[6]*n+r[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Xt(this.x,t.x,e.x),this.y=Xt(this.y,t.y,e.y),this.z=Xt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Xt(this.x,t,e),this.y=Xt(this.y,t,e),this.z=Xt(this.z,t,e),this}clampLength(t,e){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Xt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){const n=t.x,i=t.y,r=t.z,o=e.x,a=e.y,l=e.z;return this.x=i*l-r*a,this.y=r*o-n*l,this.z=n*a-i*o,this}projectOnVector(t){const e=t.lengthSq();if(e===0)return this.set(0,0,0);const n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return Wr.copy(this).projectOnVector(t),this.sub(Wr)}reflect(t){return this.sub(Wr.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const n=this.dot(t)/e;return Math.acos(Xt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){const i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){const e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const Wr=new w,nl=new Oe;class Vt{constructor(t,e,n,i,r,o,a,l,c){Vt.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,o,a,l,c)}set(t,e,n,i,r,o,a,l,c){const h=this.elements;return h[0]=t,h[1]=i,h[2]=a,h[3]=e,h[4]=r,h[5]=l,h[6]=n,h[7]=o,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){const e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){const e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const n=t.elements,i=e.elements,r=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],h=n[4],u=n[7],d=n[2],f=n[5],m=n[8],_=i[0],g=i[3],p=i[6],y=i[1],b=i[4],v=i[7],R=i[2],C=i[5],I=i[8];return r[0]=o*_+a*y+l*R,r[3]=o*g+a*b+l*C,r[6]=o*p+a*v+l*I,r[1]=c*_+h*y+u*R,r[4]=c*g+h*b+u*C,r[7]=c*p+h*v+u*I,r[2]=d*_+f*y+m*R,r[5]=d*g+f*b+m*C,r[8]=d*p+f*v+m*I,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){const t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8];return e*o*h-e*a*c-n*r*h+n*a*l+i*r*c-i*o*l}invert(){const t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8],u=h*o-a*c,d=a*l-h*r,f=c*r-o*l,m=e*u+n*d+i*f;if(m===0)return this.set(0,0,0,0,0,0,0,0,0);const _=1/m;return t[0]=u*_,t[1]=(i*c-h*n)*_,t[2]=(a*n-i*o)*_,t[3]=d*_,t[4]=(h*e-i*l)*_,t[5]=(i*r-a*e)*_,t[6]=f*_,t[7]=(n*l-c*e)*_,t[8]=(o*e-n*r)*_,this}transpose(){let t;const e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){const e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,r,o,a){const l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*o+c*a)+o+t,-i*c,i*l,-i*(-c*o+l*a)+a+e,0,0,1),this}scale(t,e){return this.premultiply(Xr.makeScale(t,e)),this}rotate(t){return this.premultiply(Xr.makeRotation(-t)),this}translate(t,e){return this.premultiply(Xr.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){const e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){const e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){const n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}}const Xr=new Vt;function Bc(s){for(let t=s.length-1;t>=0;--t)if(s[t]>=65535)return!0;return!1}function Ar(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}function Uu(){const s=Ar("canvas");return s.style.display="block",s}const il={};function As(s){s in il||(il[s]=!0,console.warn(s))}function Nu(s,t,e){return new Promise(function(n,i){function r(){switch(s.clientWaitSync(t,s.SYNC_FLUSH_COMMANDS_BIT,0)){case s.WAIT_FAILED:i();break;case s.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}const sl=new Vt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),rl=new Vt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Fu(){const s={enabled:!0,workingColorSpace:ji,spaces:{},convert:function(i,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===oe&&(i.r=In(i.r),i.g=In(i.g),i.b=In(i.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===oe&&(i.r=Hi(i.r),i.g=Hi(i.g),i.b=Hi(i.b))),i},workingToColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},colorSpaceToWorking:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===Vn?wr:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,o){return i.copy(this.spaces[r].toXYZ).multiply(this.spaces[o].fromXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(i,r){return As("THREE.ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),s.workingToColorSpace(i,r)},toWorkingColorSpace:function(i,r){return As("THREE.ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),s.colorSpaceToWorking(i,r)}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[ji]:{primaries:t,whitePoint:n,transfer:wr,toXYZ:sl,fromXYZ:rl,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Ye},outputColorSpaceConfig:{drawingBufferColorSpace:Ye}},[Ye]:{primaries:t,whitePoint:n,transfer:oe,toXYZ:sl,fromXYZ:rl,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Ye}}}),s}const te=Fu();function In(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function Hi(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}let yi;class Ou{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{yi===void 0&&(yi=Ar("canvas")),yi.width=t.width,yi.height=t.height;const i=yi.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=yi}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){const e=Ar("canvas");e.width=t.width,e.height=t.height;const n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);const i=n.getImageData(0,0,t.width,t.height),r=i.data;for(let o=0;o<r.length;o++)r[o]=In(r[o]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){const e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(In(e[n]/255)*255):e[n]=In(e[n]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}}let Bu=0;class Ua{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Bu++}),this.uuid=Dn(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){const e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):e instanceof VideoFrame?t.set(e.displayHeight,e.displayWidth,0):e!==null?t.set(e.width,e.height,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];const n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let o=0,a=i.length;o<a;o++)i[o].isDataTexture?r.push(qr(i[o].image)):r.push(qr(i[o]))}else r=qr(i);n.url=r}return e||(t.images[this.uuid]=n),n}}function qr(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?Ou.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let ku=0;const Yr=new w;class ze extends pi{constructor(t=ze.DEFAULT_IMAGE,e=ze.DEFAULT_MAPPING,n=Gn,i=Gn,r=vn,o=li,a=cn,l=Sn,c=ze.DEFAULT_ANISOTROPY,h=Vn){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:ku++}),this.uuid=Dn(),this.name="",this.source=new Ua(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new xt(0,0),this.repeat=new xt(1,1),this.center=new xt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Vt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0}get width(){return this.source.getSize(Yr).x}get height(){return this.source.getSize(Yr).y}get depth(){return this.source.getSize(Yr).z}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(const e in t){const n=t[e];if(n===void 0){console.warn(`THREE.Texture.setValues(): parameter '${e}' has value of undefined.`);continue}const i=this[e];if(i===void 0){console.warn(`THREE.Texture.setValues(): property '${e}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[e]=n}}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];const n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==wc)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Sr:t.x=t.x-Math.floor(t.x);break;case Gn:t.x=t.x<0?0:1;break;case Ho:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Sr:t.y=t.y-Math.floor(t.y);break;case Gn:t.y=t.y<0?0:1;break;case Ho:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}}ze.DEFAULT_IMAGE=null;ze.DEFAULT_MAPPING=wc;ze.DEFAULT_ANISOTROPY=1;class ne{constructor(t=0,e=0,n=0,i=1){ne.prototype.isVector4=!0,this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){const e=this.x,n=this.y,i=this.z,r=this.w,o=t.elements;return this.x=o[0]*e+o[4]*n+o[8]*i+o[12]*r,this.y=o[1]*e+o[5]*n+o[9]*i+o[13]*r,this.z=o[2]*e+o[6]*n+o[10]*i+o[14]*r,this.w=o[3]*e+o[7]*n+o[11]*i+o[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);const e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,i,r;const l=t.elements,c=l[0],h=l[4],u=l[8],d=l[1],f=l[5],m=l[9],_=l[2],g=l[6],p=l[10];if(Math.abs(h-d)<.01&&Math.abs(u-_)<.01&&Math.abs(m-g)<.01){if(Math.abs(h+d)<.1&&Math.abs(u+_)<.1&&Math.abs(m+g)<.1&&Math.abs(c+f+p-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;const b=(c+1)/2,v=(f+1)/2,R=(p+1)/2,C=(h+d)/4,I=(u+_)/4,L=(m+g)/4;return b>v&&b>R?b<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(b),i=C/n,r=I/n):v>R?v<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(v),n=C/i,r=L/i):R<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(R),n=I/r,i=L/r),this.set(n,i,r,e),this}let y=Math.sqrt((g-m)*(g-m)+(u-_)*(u-_)+(d-h)*(d-h));return Math.abs(y)<.001&&(y=1),this.x=(g-m)/y,this.y=(u-_)/y,this.z=(d-h)/y,this.w=Math.acos((c+f+p-1)/2),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Xt(this.x,t.x,e.x),this.y=Xt(this.y,t.y,e.y),this.z=Xt(this.z,t.z,e.z),this.w=Xt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Xt(this.x,t,e),this.y=Xt(this.y,t,e),this.z=Xt(this.z,t,e),this.w=Xt(this.w,t,e),this}clampLength(t,e){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Xt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class zu extends pi{constructor(t=1,e=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:vn,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1},n),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=n.depth,this.scissor=new ne(0,0,t,e),this.scissorTest=!1,this.viewport=new ne(0,0,t,e);const i={width:t,height:e,depth:n.depth},r=new ze(i);this.textures=[];const o=n.count;for(let a=0;a<o;a++)this.textures[a]=r.clone(),this.textures[a].isRenderTargetTexture=!0,this.textures[a].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview}_setTextureOptions(t={}){const e={minFilter:vn,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),t!==null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let i=0,r=this.textures.length;i<r;i++)this.textures[i].image.width=t,this.textures[i].image.height=e,this.textures[i].image.depth=n,this.textures[i].isArrayTexture=this.textures[i].image.depth>1;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;const i=Object.assign({},t.textures[e].image);this.textures[e].source=new Ua(i)}return this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class ui extends zu{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}}class kc extends ze{constructor(t=null,e=1,n=1,i=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:i},this.magFilter=en,this.minFilter=en,this.wrapR=Gn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}}class Vu extends ze{constructor(t=null,e=1,n=1,i=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:i},this.magFilter=en,this.minFilter=en,this.wrapR=Gn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class Ki{constructor(t=new w(1/0,1/0,1/0),e=new w(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(hn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(hn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){const n=hn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);const n=t.geometry;if(n!==void 0){const r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let o=0,a=r.count;o<a;o++)t.isMesh===!0?t.getVertexPosition(o,hn):hn.fromBufferAttribute(r,o),hn.applyMatrix4(t.matrixWorld),this.expandByPoint(hn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Os.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Os.copy(n.boundingBox)),Os.applyMatrix4(t.matrixWorld),this.union(Os)}const i=t.children;for(let r=0,o=i.length;r<o;r++)this.expandByObject(i[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,hn),hn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(os),Bs.subVectors(this.max,os),Mi.subVectors(t.a,os),Si.subVectors(t.b,os),bi.subVectors(t.c,os),Un.subVectors(Si,Mi),Nn.subVectors(bi,Si),Zn.subVectors(Mi,bi);let e=[0,-Un.z,Un.y,0,-Nn.z,Nn.y,0,-Zn.z,Zn.y,Un.z,0,-Un.x,Nn.z,0,-Nn.x,Zn.z,0,-Zn.x,-Un.y,Un.x,0,-Nn.y,Nn.x,0,-Zn.y,Zn.x,0];return!jr(e,Mi,Si,bi,Bs)||(e=[1,0,0,0,1,0,0,0,1],!jr(e,Mi,Si,bi,Bs))?!1:(ks.crossVectors(Un,Nn),e=[ks.x,ks.y,ks.z],jr(e,Mi,Si,bi,Bs))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,hn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(hn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Tn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Tn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Tn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Tn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Tn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Tn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Tn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Tn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Tn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}}const Tn=[new w,new w,new w,new w,new w,new w,new w,new w],hn=new w,Os=new Ki,Mi=new w,Si=new w,bi=new w,Un=new w,Nn=new w,Zn=new w,os=new w,Bs=new w,ks=new w,Kn=new w;function jr(s,t,e,n,i){for(let r=0,o=s.length-3;r<=o;r+=3){Kn.fromArray(s,r);const a=i.x*Math.abs(Kn.x)+i.y*Math.abs(Kn.y)+i.z*Math.abs(Kn.z),l=t.dot(Kn),c=e.dot(Kn),h=n.dot(Kn);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>a)return!1}return!0}const Hu=new Ki,as=new w,$r=new w;class jn{constructor(t=new w,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){const n=this.center;e!==void 0?n.copy(e):Hu.setFromPoints(t).getCenter(n);let i=0;for(let r=0,o=t.length;r<o;r++)i=Math.max(i,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){const e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){const n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;as.subVectors(t,this.center);const e=as.lengthSq();if(e>this.radius*this.radius){const n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector(as,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):($r.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(as.copy(t.center).add($r)),this.expandByPoint(as.copy(t.center).sub($r))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}}const An=new w,Jr=new w,zs=new w,Fn=new w,Zr=new w,Vs=new w,Kr=new w;class Nr{constructor(t=new w,e=new w(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,An)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);const n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){const e=An.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(An.copy(this.origin).addScaledVector(this.direction,e),An.distanceToSquared(t))}distanceSqToSegment(t,e,n,i){Jr.copy(t).add(e).multiplyScalar(.5),zs.copy(e).sub(t).normalize(),Fn.copy(this.origin).sub(Jr);const r=t.distanceTo(e)*.5,o=-this.direction.dot(zs),a=Fn.dot(this.direction),l=-Fn.dot(zs),c=Fn.lengthSq(),h=Math.abs(1-o*o);let u,d,f,m;if(h>0)if(u=o*l-a,d=o*a-l,m=r*h,u>=0)if(d>=-m)if(d<=m){const _=1/h;u*=_,d*=_,f=u*(u+o*d+2*a)+d*(o*u+d+2*l)+c}else d=r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*l)+c;else d=-r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*l)+c;else d<=-m?(u=Math.max(0,-(-o*r+a)),d=u>0?-r:Math.min(Math.max(-r,-l),r),f=-u*u+d*(d+2*l)+c):d<=m?(u=0,d=Math.min(Math.max(-r,-l),r),f=d*(d+2*l)+c):(u=Math.max(0,-(o*r+a)),d=u>0?r:Math.min(Math.max(-r,-l),r),f=-u*u+d*(d+2*l)+c);else d=o>0?-r:r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),i&&i.copy(Jr).addScaledVector(zs,d),f}intersectSphere(t,e){An.subVectors(t.center,this.origin);const n=An.dot(this.direction),i=An.dot(An)-n*n,r=t.radius*t.radius;if(i>r)return null;const o=Math.sqrt(r-i),a=n-o,l=n+o;return l<0?null:a<0?this.at(l,e):this.at(a,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){const e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){const n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){const e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,i,r,o,a,l;const c=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(t.min.x-d.x)*c,i=(t.max.x-d.x)*c):(n=(t.max.x-d.x)*c,i=(t.min.x-d.x)*c),h>=0?(r=(t.min.y-d.y)*h,o=(t.max.y-d.y)*h):(r=(t.max.y-d.y)*h,o=(t.min.y-d.y)*h),n>o||r>i||((r>n||isNaN(n))&&(n=r),(o<i||isNaN(i))&&(i=o),u>=0?(a=(t.min.z-d.z)*u,l=(t.max.z-d.z)*u):(a=(t.max.z-d.z)*u,l=(t.min.z-d.z)*u),n>l||a>i)||((a>n||n!==n)&&(n=a),(l<i||i!==i)&&(i=l),i<0)?null:this.at(n>=0?n:i,e)}intersectsBox(t){return this.intersectBox(t,An)!==null}intersectTriangle(t,e,n,i,r){Zr.subVectors(e,t),Vs.subVectors(n,t),Kr.crossVectors(Zr,Vs);let o=this.direction.dot(Kr),a;if(o>0){if(i)return null;a=1}else if(o<0)a=-1,o=-o;else return null;Fn.subVectors(this.origin,t);const l=a*this.direction.dot(Vs.crossVectors(Fn,Vs));if(l<0)return null;const c=a*this.direction.dot(Zr.cross(Fn));if(c<0||l+c>o)return null;const h=-a*Fn.dot(Kr);return h<0?null:this.at(h/o,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class Zt{constructor(t,e,n,i,r,o,a,l,c,h,u,d,f,m,_,g){Zt.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,o,a,l,c,h,u,d,f,m,_,g)}set(t,e,n,i,r,o,a,l,c,h,u,d,f,m,_,g){const p=this.elements;return p[0]=t,p[4]=e,p[8]=n,p[12]=i,p[1]=r,p[5]=o,p[9]=a,p[13]=l,p[2]=c,p[6]=h,p[10]=u,p[14]=d,p[3]=f,p[7]=m,p[11]=_,p[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new Zt().fromArray(this.elements)}copy(t){const e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){const e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){const e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){const e=this.elements,n=t.elements,i=1/Ei.setFromMatrixColumn(t,0).length(),r=1/Ei.setFromMatrixColumn(t,1).length(),o=1/Ei.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*o,e[9]=n[9]*o,e[10]=n[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){const e=this.elements,n=t.x,i=t.y,r=t.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(i),c=Math.sin(i),h=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){const d=o*h,f=o*u,m=a*h,_=a*u;e[0]=l*h,e[4]=-l*u,e[8]=c,e[1]=f+m*c,e[5]=d-_*c,e[9]=-a*l,e[2]=_-d*c,e[6]=m+f*c,e[10]=o*l}else if(t.order==="YXZ"){const d=l*h,f=l*u,m=c*h,_=c*u;e[0]=d+_*a,e[4]=m*a-f,e[8]=o*c,e[1]=o*u,e[5]=o*h,e[9]=-a,e[2]=f*a-m,e[6]=_+d*a,e[10]=o*l}else if(t.order==="ZXY"){const d=l*h,f=l*u,m=c*h,_=c*u;e[0]=d-_*a,e[4]=-o*u,e[8]=m+f*a,e[1]=f+m*a,e[5]=o*h,e[9]=_-d*a,e[2]=-o*c,e[6]=a,e[10]=o*l}else if(t.order==="ZYX"){const d=o*h,f=o*u,m=a*h,_=a*u;e[0]=l*h,e[4]=m*c-f,e[8]=d*c+_,e[1]=l*u,e[5]=_*c+d,e[9]=f*c-m,e[2]=-c,e[6]=a*l,e[10]=o*l}else if(t.order==="YZX"){const d=o*l,f=o*c,m=a*l,_=a*c;e[0]=l*h,e[4]=_-d*u,e[8]=m*u+f,e[1]=u,e[5]=o*h,e[9]=-a*h,e[2]=-c*h,e[6]=f*u+m,e[10]=d-_*u}else if(t.order==="XZY"){const d=o*l,f=o*c,m=a*l,_=a*c;e[0]=l*h,e[4]=-u,e[8]=c*h,e[1]=d*u+_,e[5]=o*h,e[9]=f*u-m,e[2]=m*u-f,e[6]=a*h,e[10]=_*u+d}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Gu,t,Wu)}lookAt(t,e,n){const i=this.elements;return Je.subVectors(t,e),Je.lengthSq()===0&&(Je.z=1),Je.normalize(),On.crossVectors(n,Je),On.lengthSq()===0&&(Math.abs(n.z)===1?Je.x+=1e-4:Je.z+=1e-4,Je.normalize(),On.crossVectors(n,Je)),On.normalize(),Hs.crossVectors(Je,On),i[0]=On.x,i[4]=Hs.x,i[8]=Je.x,i[1]=On.y,i[5]=Hs.y,i[9]=Je.y,i[2]=On.z,i[6]=Hs.z,i[10]=Je.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const n=t.elements,i=e.elements,r=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],h=n[1],u=n[5],d=n[9],f=n[13],m=n[2],_=n[6],g=n[10],p=n[14],y=n[3],b=n[7],v=n[11],R=n[15],C=i[0],I=i[4],L=i[8],E=i[12],M=i[1],D=i[5],F=i[9],X=i[13],Q=i[2],$=i[6],tt=i[10],st=i[14],j=i[3],dt=i[7],gt=i[11],wt=i[15];return r[0]=o*C+a*M+l*Q+c*j,r[4]=o*I+a*D+l*$+c*dt,r[8]=o*L+a*F+l*tt+c*gt,r[12]=o*E+a*X+l*st+c*wt,r[1]=h*C+u*M+d*Q+f*j,r[5]=h*I+u*D+d*$+f*dt,r[9]=h*L+u*F+d*tt+f*gt,r[13]=h*E+u*X+d*st+f*wt,r[2]=m*C+_*M+g*Q+p*j,r[6]=m*I+_*D+g*$+p*dt,r[10]=m*L+_*F+g*tt+p*gt,r[14]=m*E+_*X+g*st+p*wt,r[3]=y*C+b*M+v*Q+R*j,r[7]=y*I+b*D+v*$+R*dt,r[11]=y*L+b*F+v*tt+R*gt,r[15]=y*E+b*X+v*st+R*wt,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){const t=this.elements,e=t[0],n=t[4],i=t[8],r=t[12],o=t[1],a=t[5],l=t[9],c=t[13],h=t[2],u=t[6],d=t[10],f=t[14],m=t[3],_=t[7],g=t[11],p=t[15];return m*(+r*l*u-i*c*u-r*a*d+n*c*d+i*a*f-n*l*f)+_*(+e*l*f-e*c*d+r*o*d-i*o*f+i*c*h-r*l*h)+g*(+e*c*u-e*a*f-r*o*u+n*o*f+r*a*h-n*c*h)+p*(-i*a*h-e*l*u+e*a*d+i*o*u-n*o*d+n*l*h)}transpose(){const t=this.elements;let e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){const i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){const t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8],u=t[9],d=t[10],f=t[11],m=t[12],_=t[13],g=t[14],p=t[15],y=u*g*c-_*d*c+_*l*f-a*g*f-u*l*p+a*d*p,b=m*d*c-h*g*c-m*l*f+o*g*f+h*l*p-o*d*p,v=h*_*c-m*u*c+m*a*f-o*_*f-h*a*p+o*u*p,R=m*u*l-h*_*l-m*a*d+o*_*d+h*a*g-o*u*g,C=e*y+n*b+i*v+r*R;if(C===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const I=1/C;return t[0]=y*I,t[1]=(_*d*r-u*g*r-_*i*f+n*g*f+u*i*p-n*d*p)*I,t[2]=(a*g*r-_*l*r+_*i*c-n*g*c-a*i*p+n*l*p)*I,t[3]=(u*l*r-a*d*r-u*i*c+n*d*c+a*i*f-n*l*f)*I,t[4]=b*I,t[5]=(h*g*r-m*d*r+m*i*f-e*g*f-h*i*p+e*d*p)*I,t[6]=(m*l*r-o*g*r-m*i*c+e*g*c+o*i*p-e*l*p)*I,t[7]=(o*d*r-h*l*r+h*i*c-e*d*c-o*i*f+e*l*f)*I,t[8]=v*I,t[9]=(m*u*r-h*_*r-m*n*f+e*_*f+h*n*p-e*u*p)*I,t[10]=(o*_*r-m*a*r+m*n*c-e*_*c-o*n*p+e*a*p)*I,t[11]=(h*a*r-o*u*r-h*n*c+e*u*c+o*n*f-e*a*f)*I,t[12]=R*I,t[13]=(h*_*i-m*u*i+m*n*d-e*_*d-h*n*g+e*u*g)*I,t[14]=(m*a*i-o*_*i-m*n*l+e*_*l+o*n*g-e*a*g)*I,t[15]=(o*u*i-h*a*i+h*n*l-e*u*l-o*n*d+e*a*d)*I,this}scale(t){const e=this.elements,n=t.x,i=t.y,r=t.z;return e[0]*=n,e[4]*=i,e[8]*=r,e[1]*=n,e[5]*=i,e[9]*=r,e[2]*=n,e[6]*=i,e[10]*=r,e[3]*=n,e[7]*=i,e[11]*=r,this}getMaxScaleOnAxis(){const t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){const e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){const e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){const e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){const n=Math.cos(e),i=Math.sin(e),r=1-n,o=t.x,a=t.y,l=t.z,c=r*o,h=r*a;return this.set(c*o+n,c*a-i*l,c*l+i*a,0,c*a+i*l,h*a+n,h*l-i*o,0,c*l-i*a,h*l+i*o,r*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,r,o){return this.set(1,n,r,0,t,1,o,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){const i=this.elements,r=e._x,o=e._y,a=e._z,l=e._w,c=r+r,h=o+o,u=a+a,d=r*c,f=r*h,m=r*u,_=o*h,g=o*u,p=a*u,y=l*c,b=l*h,v=l*u,R=n.x,C=n.y,I=n.z;return i[0]=(1-(_+p))*R,i[1]=(f+v)*R,i[2]=(m-b)*R,i[3]=0,i[4]=(f-v)*C,i[5]=(1-(d+p))*C,i[6]=(g+y)*C,i[7]=0,i[8]=(m+b)*I,i[9]=(g-y)*I,i[10]=(1-(d+_))*I,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){const i=this.elements;let r=Ei.set(i[0],i[1],i[2]).length();const o=Ei.set(i[4],i[5],i[6]).length(),a=Ei.set(i[8],i[9],i[10]).length();this.determinant()<0&&(r=-r),t.x=i[12],t.y=i[13],t.z=i[14],un.copy(this);const c=1/r,h=1/o,u=1/a;return un.elements[0]*=c,un.elements[1]*=c,un.elements[2]*=c,un.elements[4]*=h,un.elements[5]*=h,un.elements[6]*=h,un.elements[8]*=u,un.elements[9]*=u,un.elements[10]*=u,e.setFromRotationMatrix(un),n.x=r,n.y=o,n.z=a,this}makePerspective(t,e,n,i,r,o,a=yn,l=!1){const c=this.elements,h=2*r/(e-t),u=2*r/(n-i),d=(e+t)/(e-t),f=(n+i)/(n-i);let m,_;if(l)m=r/(o-r),_=o*r/(o-r);else if(a===yn)m=-(o+r)/(o-r),_=-2*o*r/(o-r);else if(a===Tr)m=-o/(o-r),_=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=m,c[14]=_,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,e,n,i,r,o,a=yn,l=!1){const c=this.elements,h=2/(e-t),u=2/(n-i),d=-(e+t)/(e-t),f=-(n+i)/(n-i);let m,_;if(l)m=1/(o-r),_=o/(o-r);else if(a===yn)m=-2/(o-r),_=-(o+r)/(o-r);else if(a===Tr)m=-1/(o-r),_=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=m,c[14]=_,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){const e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){const n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}}const Ei=new w,un=new Zt,Gu=new w(0,0,0),Wu=new w(1,1,1),On=new w,Hs=new w,Je=new w,ol=new Zt,al=new Oe;class nn{constructor(t=0,e=0,n=0,i=nn.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){const i=t.elements,r=i[0],o=i[4],a=i[8],l=i[1],c=i[5],h=i[9],u=i[2],d=i[6],f=i[10];switch(e){case"XYZ":this._y=Math.asin(Xt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,f),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Xt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,f),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(Xt(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Xt(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(Xt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(a,f));break;case"XZY":this._z=Math.asin(-Xt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,f),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return ol.makeRotationFromQuaternion(t),this.setFromRotationMatrix(ol,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return al.setFromEuler(this),this.setFromQuaternion(al,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}nn.DEFAULT_ORDER="XYZ";class zc{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}}let Xu=0;const ll=new w,wi=new Oe,Rn=new Zt,Gs=new w,ls=new w,qu=new w,Yu=new Oe,cl=new w(1,0,0),hl=new w(0,1,0),ul=new w(0,0,1),dl={type:"added"},ju={type:"removed"},Ti={type:"childadded",child:null},Qr={type:"childremoved",child:null};class Re extends pi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Xu++}),this.uuid=Dn(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=Re.DEFAULT_UP.clone();const t=new w,e=new nn,n=new Oe,i=new w(1,1,1);function r(){n.setFromEuler(e,!1)}function o(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new Zt},normalMatrix:{value:new Vt}}),this.matrix=new Zt,this.matrixWorld=new Zt,this.matrixAutoUpdate=Re.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=Re.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new zc,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return wi.setFromAxisAngle(t,e),this.quaternion.multiply(wi),this}rotateOnWorldAxis(t,e){return wi.setFromAxisAngle(t,e),this.quaternion.premultiply(wi),this}rotateX(t){return this.rotateOnAxis(cl,t)}rotateY(t){return this.rotateOnAxis(hl,t)}rotateZ(t){return this.rotateOnAxis(ul,t)}translateOnAxis(t,e){return ll.copy(t).applyQuaternion(this.quaternion),this.position.add(ll.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(cl,t)}translateY(t){return this.translateOnAxis(hl,t)}translateZ(t){return this.translateOnAxis(ul,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Rn.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?Gs.copy(t):Gs.set(t,e,n);const i=this.parent;this.updateWorldMatrix(!0,!1),ls.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Rn.lookAt(ls,Gs,this.up):Rn.lookAt(Gs,ls,this.up),this.quaternion.setFromRotationMatrix(Rn),i&&(Rn.extractRotation(i.matrixWorld),wi.setFromRotationMatrix(Rn),this.quaternion.premultiply(wi.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(dl),Ti.child=t,this.dispatchEvent(Ti),Ti.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(ju),Qr.child=t,this.dispatchEvent(Qr),Qr.child=null),this}removeFromParent(){const t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Rn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Rn.multiply(t.parent.matrixWorld)),t.applyMatrix4(Rn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(dl),Ti.child=t,this.dispatchEvent(Ti),Ti.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){const o=this.children[n].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);const i=this.children;for(let r=0,o=i.length;r<o;r++)i[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ls,t,qu),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ls,Yu,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);const e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);const e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);const e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){const e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);const e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e){const n=this.parent;if(t===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){const i=this.children;for(let r=0,o=i.length;r<o;r++)i[r].updateWorldMatrix(!1,!0)}}toJSON(t){const e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});const i={};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.castShadow===!0&&(i.castShadow=!0),this.receiveShadow===!0&&(i.receiveShadow=!0),this.visible===!1&&(i.visible=!1),this.frustumCulled===!1&&(i.frustumCulled=!1),this.renderOrder!==0&&(i.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(i.matrixAutoUpdate=!1),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(a=>({...a})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(t),i.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(t.geometries,this.geometry);const a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){const l=a.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){const u=l[c];r(t.shapes,u)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(t.materials,this.material[l]));i.material=a}else i.material=r(t.materials,this.material);if(this.children.length>0){i.children=[];for(let a=0;a<this.children.length;a++)i.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let a=0;a<this.animations.length;a++){const l=this.animations[a];i.animations.push(r(t.animations,l))}}if(e){const a=o(t.geometries),l=o(t.materials),c=o(t.textures),h=o(t.images),u=o(t.shapes),d=o(t.skeletons),f=o(t.animations),m=o(t.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),d.length>0&&(n.skeletons=d),f.length>0&&(n.animations=f),m.length>0&&(n.nodes=m)}return n.object=i,n;function o(a){const l=[];for(const c in a){const h=a[c];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){const i=t.children[n];this.add(i.clone())}return this}}Re.DEFAULT_UP=new w(0,1,0);Re.DEFAULT_MATRIX_AUTO_UPDATE=!0;Re.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const dn=new w,Cn=new w,to=new w,Ln=new w,Ai=new w,Ri=new w,fl=new w,eo=new w,no=new w,io=new w,so=new ne,ro=new ne,oo=new ne;class fn{constructor(t=new w,e=new w,n=new w){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,i){i.subVectors(n,e),dn.subVectors(t,e),i.cross(dn);const r=i.lengthSq();return r>0?i.multiplyScalar(1/Math.sqrt(r)):i.set(0,0,0)}static getBarycoord(t,e,n,i,r){dn.subVectors(i,e),Cn.subVectors(n,e),to.subVectors(t,e);const o=dn.dot(dn),a=dn.dot(Cn),l=dn.dot(to),c=Cn.dot(Cn),h=Cn.dot(to),u=o*c-a*a;if(u===0)return r.set(0,0,0),null;const d=1/u,f=(c*l-a*h)*d,m=(o*h-a*l)*d;return r.set(1-f-m,m,f)}static containsPoint(t,e,n,i){return this.getBarycoord(t,e,n,i,Ln)===null?!1:Ln.x>=0&&Ln.y>=0&&Ln.x+Ln.y<=1}static getInterpolation(t,e,n,i,r,o,a,l){return this.getBarycoord(t,e,n,i,Ln)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Ln.x),l.addScaledVector(o,Ln.y),l.addScaledVector(a,Ln.z),l)}static getInterpolatedAttribute(t,e,n,i,r,o){return so.setScalar(0),ro.setScalar(0),oo.setScalar(0),so.fromBufferAttribute(t,e),ro.fromBufferAttribute(t,n),oo.fromBufferAttribute(t,i),o.setScalar(0),o.addScaledVector(so,r.x),o.addScaledVector(ro,r.y),o.addScaledVector(oo,r.z),o}static isFrontFacing(t,e,n,i){return dn.subVectors(n,e),Cn.subVectors(t,e),dn.cross(Cn).dot(i)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,i){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[i]),this}setFromAttributeAndIndices(t,e,n,i){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,i),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return dn.subVectors(this.c,this.b),Cn.subVectors(this.a,this.b),dn.cross(Cn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return fn.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return fn.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,i,r){return fn.getInterpolation(t,this.a,this.b,this.c,e,n,i,r)}containsPoint(t){return fn.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return fn.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){const n=this.a,i=this.b,r=this.c;let o,a;Ai.subVectors(i,n),Ri.subVectors(r,n),eo.subVectors(t,n);const l=Ai.dot(eo),c=Ri.dot(eo);if(l<=0&&c<=0)return e.copy(n);no.subVectors(t,i);const h=Ai.dot(no),u=Ri.dot(no);if(h>=0&&u<=h)return e.copy(i);const d=l*u-h*c;if(d<=0&&l>=0&&h<=0)return o=l/(l-h),e.copy(n).addScaledVector(Ai,o);io.subVectors(t,r);const f=Ai.dot(io),m=Ri.dot(io);if(m>=0&&f<=m)return e.copy(r);const _=f*c-l*m;if(_<=0&&c>=0&&m<=0)return a=c/(c-m),e.copy(n).addScaledVector(Ri,a);const g=h*m-f*u;if(g<=0&&u-h>=0&&f-m>=0)return fl.subVectors(r,i),a=(u-h)/(u-h+(f-m)),e.copy(i).addScaledVector(fl,a);const p=1/(g+_+d);return o=_*p,a=d*p,e.copy(n).addScaledVector(Ai,o).addScaledVector(Ri,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}}const Vc={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Bn={h:0,s:0,l:0},Ws={h:0,s:0,l:0};function ao(s,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?s+(t-s)*6*e:e<1/2?t:e<2/3?s+(t-s)*6*(2/3-e):s}class Ot{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){const i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Ye){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,te.colorSpaceToWorking(this,e),this}setRGB(t,e,n,i=te.workingColorSpace){return this.r=t,this.g=e,this.b=n,te.colorSpaceToWorking(this,i),this}setHSL(t,e,n,i=te.workingColorSpace){if(t=Da(t,1),e=Xt(e,0,1),n=Xt(n,0,1),e===0)this.r=this.g=this.b=n;else{const r=n<=.5?n*(1+e):n+e-n*e,o=2*n-r;this.r=ao(o,r,t+1/3),this.g=ao(o,r,t),this.b=ao(o,r,t-1/3)}return te.colorSpaceToWorking(this,i),this}setStyle(t,e=Ye){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let r;const o=i[1],a=i[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){const r=i[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Ye){const n=Vc[t.toLowerCase()];return n!==void 0?this.setHex(n,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=In(t.r),this.g=In(t.g),this.b=In(t.b),this}copyLinearToSRGB(t){return this.r=Hi(t.r),this.g=Hi(t.g),this.b=Hi(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Ye){return te.workingToColorSpace(ke.copy(this),t),Math.round(Xt(ke.r*255,0,255))*65536+Math.round(Xt(ke.g*255,0,255))*256+Math.round(Xt(ke.b*255,0,255))}getHexString(t=Ye){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=te.workingColorSpace){te.workingToColorSpace(ke.copy(this),e);const n=ke.r,i=ke.g,r=ke.b,o=Math.max(n,i,r),a=Math.min(n,i,r);let l,c;const h=(a+o)/2;if(a===o)l=0,c=0;else{const u=o-a;switch(c=h<=.5?u/(o+a):u/(2-o-a),o){case n:l=(i-r)/u+(i<r?6:0);break;case i:l=(r-n)/u+2;break;case r:l=(n-i)/u+4;break}l/=6}return t.h=l,t.s=c,t.l=h,t}getRGB(t,e=te.workingColorSpace){return te.workingToColorSpace(ke.copy(this),e),t.r=ke.r,t.g=ke.g,t.b=ke.b,t}getStyle(t=Ye){te.workingToColorSpace(ke.copy(this),t);const e=ke.r,n=ke.g,i=ke.b;return t!==Ye?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(Bn),this.setHSL(Bn.h+t,Bn.s+e,Bn.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(Bn),t.getHSL(Ws);const n=vs(Bn.h,Ws.h,e),i=vs(Bn.s,Ws.s,e),r=vs(Bn.l,Ws.l,e);return this.setHSL(n,i,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){const e=this.r,n=this.g,i=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*i,this.g=r[1]*e+r[4]*n+r[7]*i,this.b=r[2]*e+r[5]*n+r[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const ke=new Ot;Ot.NAMES=Vc;let $u=0;class mi extends pi{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:$u++}),this.uuid=Dn(),this.name="",this.type="Material",this.blending=zi,this.side=Yn,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Po,this.blendDst=Io,this.blendEquation=oi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Ot(0,0,0),this.blendAlpha=0,this.depthFunc=Xi,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Ka,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=xi,this.stencilZFail=xi,this.stencilZPass=xi,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(const e in t){const n=t[e];if(n===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}const i=this[e];if(i===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[e]=n}}toJSON(t){const e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});const n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==zi&&(n.blending=this.blending),this.side!==Yn&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==Po&&(n.blendSrc=this.blendSrc),this.blendDst!==Io&&(n.blendDst=this.blendDst),this.blendEquation!==oi&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==Xi&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==Ka&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==xi&&(n.stencilFail=this.stencilFail),this.stencilZFail!==xi&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==xi&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(r){const o=[];for(const a in r){const l=r[a];delete l.metadata,o.push(l)}return o}if(e){const r=i(t.textures),o=i(t.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;const e=t.clippingPlanes;let n=null;if(e!==null){const i=e.length;n=new Array(i);for(let r=0;r!==i;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}}class ge extends mi{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Ot(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new nn,this.combine=bc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}}const Ee=new w,Xs=new xt;let Ju=0;class Ce{constructor(t,e,n=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Ju++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=Qa,this.updateRanges=[],this.gpuType=xn,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,r=this.itemSize;i<r;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)Xs.fromBufferAttribute(this,e),Xs.applyMatrix3(t),this.setXY(e,Xs.x,Xs.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Ee.fromBufferAttribute(this,e),Ee.applyMatrix3(t),this.setXYZ(e,Ee.x,Ee.y,Ee.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Ee.fromBufferAttribute(this,e),Ee.applyMatrix4(t),this.setXYZ(e,Ee.x,Ee.y,Ee.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Ee.fromBufferAttribute(this,e),Ee.applyNormalMatrix(t),this.setXYZ(e,Ee.x,Ee.y,Ee.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Ee.fromBufferAttribute(this,e),Ee.transformDirection(t),this.setXYZ(e,Ee.x,Ee.y,Ee.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=Ui(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=Ge(n,this.array)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=Ui(e,this.array)),e}setX(t,e){return this.normalized&&(e=Ge(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=Ui(e,this.array)),e}setY(t,e){return this.normalized&&(e=Ge(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=Ui(e,this.array)),e}setZ(t,e){return this.normalized&&(e=Ge(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=Ui(e,this.array)),e}setW(t,e){return this.normalized&&(e=Ge(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=Ge(e,this.array),n=Ge(n,this.array)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=Ge(e,this.array),n=Ge(n,this.array),i=Ge(i,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,r){return t*=this.itemSize,this.normalized&&(e=Ge(e,this.array),n=Ge(n,this.array),i=Ge(i,this.array),r=Ge(r,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==Qa&&(t.usage=this.usage),t}}class Na extends Ce{constructor(t,e,n){super(new Uint16Array(t),e,n)}}class Hc extends Ce{constructor(t,e,n){super(new Uint32Array(t),e,n)}}class Kt extends Ce{constructor(t,e,n){super(new Float32Array(t),e,n)}}let Zu=0;const an=new Zt,lo=new Re,Ci=new w,Ze=new Ki,cs=new Ki,Ne=new w;class _e extends pi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Zu++}),this.uuid=Dn(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Bc(t)?Hc:Na)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){const e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const r=new Vt().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}const i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return an.makeRotationFromQuaternion(t),this.applyMatrix4(an),this}rotateX(t){return an.makeRotationX(t),this.applyMatrix4(an),this}rotateY(t){return an.makeRotationY(t),this.applyMatrix4(an),this}rotateZ(t){return an.makeRotationZ(t),this.applyMatrix4(an),this}translate(t,e,n){return an.makeTranslation(t,e,n),this.applyMatrix4(an),this}scale(t,e,n){return an.makeScale(t,e,n),this.applyMatrix4(an),this}lookAt(t){return lo.lookAt(t),lo.updateMatrix(),this.applyMatrix4(lo.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ci).negate(),this.translate(Ci.x,Ci.y,Ci.z),this}setFromPoints(t){const e=this.getAttribute("position");if(e===void 0){const n=[];for(let i=0,r=t.length;i<r;i++){const o=t[i];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new Kt(n,3))}else{const n=Math.min(t.length,e.count);for(let i=0;i<n;i++){const r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Ki);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new w(-1/0,-1/0,-1/0),new w(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){const r=e[n];Ze.setFromBufferAttribute(r),this.morphTargetsRelative?(Ne.addVectors(this.boundingBox.min,Ze.min),this.boundingBox.expandByPoint(Ne),Ne.addVectors(this.boundingBox.max,Ze.max),this.boundingBox.expandByPoint(Ne)):(this.boundingBox.expandByPoint(Ze.min),this.boundingBox.expandByPoint(Ze.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new jn);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new w,1/0);return}if(t){const n=this.boundingSphere.center;if(Ze.setFromBufferAttribute(t),e)for(let r=0,o=e.length;r<o;r++){const a=e[r];cs.setFromBufferAttribute(a),this.morphTargetsRelative?(Ne.addVectors(Ze.min,cs.min),Ze.expandByPoint(Ne),Ne.addVectors(Ze.max,cs.max),Ze.expandByPoint(Ne)):(Ze.expandByPoint(cs.min),Ze.expandByPoint(cs.max))}Ze.getCenter(n);let i=0;for(let r=0,o=t.count;r<o;r++)Ne.fromBufferAttribute(t,r),i=Math.max(i,n.distanceToSquared(Ne));if(e)for(let r=0,o=e.length;r<o;r++){const a=e[r],l=this.morphTargetsRelative;for(let c=0,h=a.count;c<h;c++)Ne.fromBufferAttribute(a,c),l&&(Ci.fromBufferAttribute(t,c),Ne.add(Ci)),i=Math.max(i,n.distanceToSquared(Ne))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=e.position,i=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new Ce(new Float32Array(4*n.count),4));const o=this.getAttribute("tangent"),a=[],l=[];for(let L=0;L<n.count;L++)a[L]=new w,l[L]=new w;const c=new w,h=new w,u=new w,d=new xt,f=new xt,m=new xt,_=new w,g=new w;function p(L,E,M){c.fromBufferAttribute(n,L),h.fromBufferAttribute(n,E),u.fromBufferAttribute(n,M),d.fromBufferAttribute(r,L),f.fromBufferAttribute(r,E),m.fromBufferAttribute(r,M),h.sub(c),u.sub(c),f.sub(d),m.sub(d);const D=1/(f.x*m.y-m.x*f.y);isFinite(D)&&(_.copy(h).multiplyScalar(m.y).addScaledVector(u,-f.y).multiplyScalar(D),g.copy(u).multiplyScalar(f.x).addScaledVector(h,-m.x).multiplyScalar(D),a[L].add(_),a[E].add(_),a[M].add(_),l[L].add(g),l[E].add(g),l[M].add(g))}let y=this.groups;y.length===0&&(y=[{start:0,count:t.count}]);for(let L=0,E=y.length;L<E;++L){const M=y[L],D=M.start,F=M.count;for(let X=D,Q=D+F;X<Q;X+=3)p(t.getX(X+0),t.getX(X+1),t.getX(X+2))}const b=new w,v=new w,R=new w,C=new w;function I(L){R.fromBufferAttribute(i,L),C.copy(R);const E=a[L];b.copy(E),b.sub(R.multiplyScalar(R.dot(E))).normalize(),v.crossVectors(C,E);const D=v.dot(l[L])<0?-1:1;o.setXYZW(L,b.x,b.y,b.z,D)}for(let L=0,E=y.length;L<E;++L){const M=y[L],D=M.start,F=M.count;for(let X=D,Q=D+F;X<Q;X+=3)I(t.getX(X+0)),I(t.getX(X+1)),I(t.getX(X+2))}}computeVertexNormals(){const t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new Ce(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let d=0,f=n.count;d<f;d++)n.setXYZ(d,0,0,0);const i=new w,r=new w,o=new w,a=new w,l=new w,c=new w,h=new w,u=new w;if(t)for(let d=0,f=t.count;d<f;d+=3){const m=t.getX(d+0),_=t.getX(d+1),g=t.getX(d+2);i.fromBufferAttribute(e,m),r.fromBufferAttribute(e,_),o.fromBufferAttribute(e,g),h.subVectors(o,r),u.subVectors(i,r),h.cross(u),a.fromBufferAttribute(n,m),l.fromBufferAttribute(n,_),c.fromBufferAttribute(n,g),a.add(h),l.add(h),c.add(h),n.setXYZ(m,a.x,a.y,a.z),n.setXYZ(_,l.x,l.y,l.z),n.setXYZ(g,c.x,c.y,c.z)}else for(let d=0,f=e.count;d<f;d+=3)i.fromBufferAttribute(e,d+0),r.fromBufferAttribute(e,d+1),o.fromBufferAttribute(e,d+2),h.subVectors(o,r),u.subVectors(i,r),h.cross(u),n.setXYZ(d+0,h.x,h.y,h.z),n.setXYZ(d+1,h.x,h.y,h.z),n.setXYZ(d+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Ne.fromBufferAttribute(t,e),Ne.normalize(),t.setXYZ(e,Ne.x,Ne.y,Ne.z)}toNonIndexed(){function t(a,l){const c=a.array,h=a.itemSize,u=a.normalized,d=new c.constructor(l.length*h);let f=0,m=0;for(let _=0,g=l.length;_<g;_++){a.isInterleavedBufferAttribute?f=l[_]*a.data.stride+a.offset:f=l[_]*h;for(let p=0;p<h;p++)d[m++]=c[f++]}return new Ce(d,h,u)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const e=new _e,n=this.index.array,i=this.attributes;for(const a in i){const l=i[a],c=t(l,n);e.setAttribute(a,c)}const r=this.morphAttributes;for(const a in r){const l=[],c=r[a];for(let h=0,u=c.length;h<u;h++){const d=c[h],f=t(d,n);l.push(f)}e.morphAttributes[a]=l}e.morphTargetsRelative=this.morphTargetsRelative;const o=this.groups;for(let a=0,l=o.length;a<l;a++){const c=o[a];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){const t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){const l=this.parameters;for(const c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};const e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});const n=this.attributes;for(const l in n){const c=n[l];t.data.attributes[l]=c.toJSON(t.data)}const i={};let r=!1;for(const l in this.morphAttributes){const c=this.morphAttributes[l],h=[];for(let u=0,d=c.length;u<d;u++){const f=c[u];h.push(f.toJSON(t.data))}h.length>0&&(i[l]=h,r=!0)}r&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);const o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));const a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const e={};this.name=t.name;const n=t.index;n!==null&&this.setIndex(n.clone());const i=t.attributes;for(const c in i){const h=i[c];this.setAttribute(c,h.clone(e))}const r=t.morphAttributes;for(const c in r){const h=[],u=r[c];for(let d=0,f=u.length;d<f;d++)h.push(u[d].clone(e));this.morphAttributes[c]=h}this.morphTargetsRelative=t.morphTargetsRelative;const o=t.groups;for(let c=0,h=o.length;c<h;c++){const u=o[c];this.addGroup(u.start,u.count,u.materialIndex)}const a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());const l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const pl=new Zt,Qn=new Nr,qs=new jn,ml=new w,Ys=new w,js=new w,$s=new w,co=new w,Js=new w,gl=new w,Zs=new w;class at extends Re{constructor(t=new _e,e=new ge){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){const e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){const i=e[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=i.length;r<o;r++){const a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(t,e){const n=this.geometry,i=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;e.fromBufferAttribute(i,t);const a=this.morphTargetInfluences;if(r&&a){Js.set(0,0,0);for(let l=0,c=r.length;l<c;l++){const h=a[l],u=r[l];h!==0&&(co.fromBufferAttribute(u,t),o?Js.addScaledVector(co,h):Js.addScaledVector(co.sub(e),h))}e.add(Js)}return e}raycast(t,e){const n=this.geometry,i=this.material,r=this.matrixWorld;i!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),qs.copy(n.boundingSphere),qs.applyMatrix4(r),Qn.copy(t.ray).recast(t.near),!(qs.containsPoint(Qn.origin)===!1&&(Qn.intersectSphere(qs,ml)===null||Qn.origin.distanceToSquared(ml)>(t.far-t.near)**2))&&(pl.copy(r).invert(),Qn.copy(t.ray).applyMatrix4(pl),!(n.boundingBox!==null&&Qn.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,Qn)))}_computeIntersections(t,e,n){let i;const r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,d=r.groups,f=r.drawRange;if(a!==null)if(Array.isArray(o))for(let m=0,_=d.length;m<_;m++){const g=d[m],p=o[g.materialIndex],y=Math.max(g.start,f.start),b=Math.min(a.count,Math.min(g.start+g.count,f.start+f.count));for(let v=y,R=b;v<R;v+=3){const C=a.getX(v),I=a.getX(v+1),L=a.getX(v+2);i=Ks(this,p,t,n,c,h,u,C,I,L),i&&(i.faceIndex=Math.floor(v/3),i.face.materialIndex=g.materialIndex,e.push(i))}}else{const m=Math.max(0,f.start),_=Math.min(a.count,f.start+f.count);for(let g=m,p=_;g<p;g+=3){const y=a.getX(g),b=a.getX(g+1),v=a.getX(g+2);i=Ks(this,o,t,n,c,h,u,y,b,v),i&&(i.faceIndex=Math.floor(g/3),e.push(i))}}else if(l!==void 0)if(Array.isArray(o))for(let m=0,_=d.length;m<_;m++){const g=d[m],p=o[g.materialIndex],y=Math.max(g.start,f.start),b=Math.min(l.count,Math.min(g.start+g.count,f.start+f.count));for(let v=y,R=b;v<R;v+=3){const C=v,I=v+1,L=v+2;i=Ks(this,p,t,n,c,h,u,C,I,L),i&&(i.faceIndex=Math.floor(v/3),i.face.materialIndex=g.materialIndex,e.push(i))}}else{const m=Math.max(0,f.start),_=Math.min(l.count,f.start+f.count);for(let g=m,p=_;g<p;g+=3){const y=g,b=g+1,v=g+2;i=Ks(this,o,t,n,c,h,u,y,b,v),i&&(i.faceIndex=Math.floor(g/3),e.push(i))}}}}function Ku(s,t,e,n,i,r,o,a){let l;if(t.side===Xe?l=n.intersectTriangle(o,r,i,!0,a):l=n.intersectTriangle(i,r,o,t.side===Yn,a),l===null)return null;Zs.copy(a),Zs.applyMatrix4(s.matrixWorld);const c=e.ray.origin.distanceTo(Zs);return c<e.near||c>e.far?null:{distance:c,point:Zs.clone(),object:s}}function Ks(s,t,e,n,i,r,o,a,l,c){s.getVertexPosition(a,Ys),s.getVertexPosition(l,js),s.getVertexPosition(c,$s);const h=Ku(s,t,e,n,Ys,js,$s,gl);if(h){const u=new w;fn.getBarycoord(gl,Ys,js,$s,u),i&&(h.uv=fn.getInterpolatedAttribute(i,a,l,c,u,new xt)),r&&(h.uv1=fn.getInterpolatedAttribute(r,a,l,c,u,new xt)),o&&(h.normal=fn.getInterpolatedAttribute(o,a,l,c,u,new w),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));const d={a,b:l,c,normal:new w,materialIndex:0};fn.getNormal(Ys,js,$s,d.normal),h.face=d,h.barycoord=u}return h}class Wt extends _e{constructor(t=1,e=1,n=1,i=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:i,heightSegments:r,depthSegments:o};const a=this;i=Math.floor(i),r=Math.floor(r),o=Math.floor(o);const l=[],c=[],h=[],u=[];let d=0,f=0;m("z","y","x",-1,-1,n,e,t,o,r,0),m("z","y","x",1,-1,n,e,-t,o,r,1),m("x","z","y",1,1,t,n,e,i,o,2),m("x","z","y",1,-1,t,n,-e,i,o,3),m("x","y","z",1,-1,t,e,n,i,r,4),m("x","y","z",-1,-1,t,e,-n,i,r,5),this.setIndex(l),this.setAttribute("position",new Kt(c,3)),this.setAttribute("normal",new Kt(h,3)),this.setAttribute("uv",new Kt(u,2));function m(_,g,p,y,b,v,R,C,I,L,E){const M=v/I,D=R/L,F=v/2,X=R/2,Q=C/2,$=I+1,tt=L+1;let st=0,j=0;const dt=new w;for(let gt=0;gt<tt;gt++){const wt=gt*D-X;for(let Ht=0;Ht<$;Ht++){const se=Ht*M-F;dt[_]=se*y,dt[g]=wt*b,dt[p]=Q,c.push(dt.x,dt.y,dt.z),dt[_]=0,dt[g]=0,dt[p]=C>0?1:-1,h.push(dt.x,dt.y,dt.z),u.push(Ht/I),u.push(1-gt/L),st+=1}}for(let gt=0;gt<L;gt++)for(let wt=0;wt<I;wt++){const Ht=d+wt+$*gt,se=d+wt+$*(gt+1),ae=d+(wt+1)+$*(gt+1),qt=d+(wt+1)+$*gt;l.push(Ht,se,qt),l.push(se,ae,qt),j+=6}a.addGroup(f,j,E),f+=j,d+=st}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Wt(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}}function $i(s){const t={};for(const e in s){t[e]={};for(const n in s[e]){const i=s[e][n];i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)?i.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone():Array.isArray(i)?t[e][n]=i.slice():t[e][n]=i}}return t}function We(s){const t={};for(let e=0;e<s.length;e++){const n=$i(s[e]);for(const i in n)t[i]=n[i]}return t}function Qu(s){const t=[];for(let e=0;e<s.length;e++)t.push(s[e].clone());return t}function Gc(s){const t=s.getRenderTarget();return t===null?s.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:te.workingColorSpace}const td={clone:$i,merge:We};var ed=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,nd=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class bn extends mi{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=ed,this.fragmentShader=nd,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=$i(t.uniforms),this.uniformsGroups=Qu(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){const e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(const i in this.uniforms){const o=this.uniforms[i].value;o&&o.isTexture?e.uniforms[i]={type:"t",value:o.toJSON(t).uuid}:o&&o.isColor?e.uniforms[i]={type:"c",value:o.getHex()}:o&&o.isVector2?e.uniforms[i]={type:"v2",value:o.toArray()}:o&&o.isVector3?e.uniforms[i]={type:"v3",value:o.toArray()}:o&&o.isVector4?e.uniforms[i]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?e.uniforms[i]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?e.uniforms[i]={type:"m4",value:o.toArray()}:e.uniforms[i]={value:o}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;const n={};for(const i in this.extensions)this.extensions[i]===!0&&(n[i]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}}class Wc extends Re{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new Zt,this.projectionMatrix=new Zt,this.projectionMatrixInverse=new Zt,this.coordinateSystem=yn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const kn=new w,_l=new xt,vl=new xt;class Ke extends Wc{constructor(t=50,e=1,n=.1,i=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=i,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){const e=.5*this.getFilmHeight()/t;this.fov=Ts*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){const t=Math.tan(_s*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return Ts*2*Math.atan(Math.tan(_s*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){kn.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(kn.x,kn.y).multiplyScalar(-t/kn.z),kn.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(kn.x,kn.y).multiplyScalar(-t/kn.z)}getViewSize(t,e){return this.getViewBounds(t,_l,vl),e.subVectors(vl,_l)}setViewOffset(t,e,n,i,r,o){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=this.near;let e=t*Math.tan(_s*.5*this.fov)/this.zoom,n=2*e,i=this.aspect*n,r=-.5*i;const o=this.view;if(this.view!==null&&this.view.enabled){const l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*i/l,e-=o.offsetY*n/c,i*=o.width/l,n*=o.height/c}const a=this.filmOffset;a!==0&&(r+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+i,e,e-n,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}}const Li=-90,Pi=1;class id extends Re{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const i=new Ke(Li,Pi,t,e);i.layers=this.layers,this.add(i);const r=new Ke(Li,Pi,t,e);r.layers=this.layers,this.add(r);const o=new Ke(Li,Pi,t,e);o.layers=this.layers,this.add(o);const a=new Ke(Li,Pi,t,e);a.layers=this.layers,this.add(a);const l=new Ke(Li,Pi,t,e);l.layers=this.layers,this.add(l);const c=new Ke(Li,Pi,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){const t=this.coordinateSystem,e=this.children.concat(),[n,i,r,o,a,l]=e;for(const c of e)this.remove(c);if(t===yn)n.up.set(0,1,0),n.lookAt(1,0,0),i.up.set(0,1,0),i.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===Tr)n.up.set(0,-1,0),n.lookAt(-1,0,0),i.up.set(0,-1,0),i.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(const c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:i}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());const[r,o,a,l,c,h]=this.children,u=t.getRenderTarget(),d=t.getActiveCubeFace(),f=t.getActiveMipmapLevel(),m=t.xr.enabled;t.xr.enabled=!1;const _=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,t.setRenderTarget(n,0,i),t.render(e,r),t.setRenderTarget(n,1,i),t.render(e,o),t.setRenderTarget(n,2,i),t.render(e,a),t.setRenderTarget(n,3,i),t.render(e,l),t.setRenderTarget(n,4,i),t.render(e,c),n.texture.generateMipmaps=_,t.setRenderTarget(n,5,i),t.render(e,h),t.setRenderTarget(u,d,f),t.xr.enabled=m,n.texture.needsPMREMUpdate=!0}}class Xc extends ze{constructor(t=[],e=qi,n,i,r,o,a,l,c,h){super(t,e,n,i,r,o,a,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}}class sd extends ui{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;const n={width:t,height:t,depth:1},i=[n,n,n,n,n,n];this.texture=new Xc(i),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},i=new Wt(5,5,5),r=new bn({name:"CubemapFromEquirect",uniforms:$i(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Xe,blending:Wn});r.uniforms.tEquirect.value=e;const o=new at(i,r),a=e.minFilter;return e.minFilter===li&&(e.minFilter=vn),new id(1,10,this).update(t,o),e.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(t,e=!0,n=!0,i=!0){const r=t.getRenderTarget();for(let o=0;o<6;o++)t.setRenderTarget(this,o),t.clear(e,n,i);t.setRenderTarget(r)}}class Le extends Re{constructor(){super(),this.isGroup=!0,this.type="Group"}}const rd={type:"move"};class ho{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Le,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Le,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new w,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new w),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Le,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new w,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new w),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){const e=this._hand;if(e)for(const n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let i=null,r=null,o=null;const a=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){o=!0;for(const _ of t.hand.values()){const g=e.getJointPose(_,n),p=this._getHandJoint(c,_);g!==null&&(p.matrix.fromArray(g.transform.matrix),p.matrix.decompose(p.position,p.rotation,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=g.radius),p.visible=g!==null}const h=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],d=h.position.distanceTo(u.position),f=.02,m=.005;c.inputState.pinching&&d>f+m?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&d<=f-m&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1));a!==null&&(i=e.getPose(t.targetRaySpace,n),i===null&&r!==null&&(i=r),i!==null&&(a.matrix.fromArray(i.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,i.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(i.linearVelocity)):a.hasLinearVelocity=!1,i.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(i.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(rd)))}return a!==null&&(a.visible=i!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){const n=new Le;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}}class Fa{constructor(t,e=25e-5){this.isFogExp2=!0,this.name="",this.color=new Ot(t),this.density=e}clone(){return new Fa(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}}class od extends Re{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new nn,this.environmentIntensity=1,this.environmentRotation=new nn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){const e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}}const xl=new w,yl=new ne,Ml=new ne,ad=new w,Sl=new Zt,Qs=new w,uo=new jn,bl=new Zt,fo=new Nr;class ld extends at{constructor(t,e){super(t,e),this.isSkinnedMesh=!0,this.type="SkinnedMesh",this.bindMode=Za,this.bindMatrix=new Zt,this.bindMatrixInverse=new Zt,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){const t=this.geometry;this.boundingBox===null&&(this.boundingBox=new Ki),this.boundingBox.makeEmpty();const e=t.getAttribute("position");for(let n=0;n<e.count;n++)this.getVertexPosition(n,Qs),this.boundingBox.expandByPoint(Qs)}computeBoundingSphere(){const t=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new jn),this.boundingSphere.makeEmpty();const e=t.getAttribute("position");for(let n=0;n<e.count;n++)this.getVertexPosition(n,Qs),this.boundingSphere.expandByPoint(Qs)}copy(t,e){return super.copy(t,e),this.bindMode=t.bindMode,this.bindMatrix.copy(t.bindMatrix),this.bindMatrixInverse.copy(t.bindMatrixInverse),this.skeleton=t.skeleton,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}raycast(t,e){const n=this.material,i=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),uo.copy(this.boundingSphere),uo.applyMatrix4(i),t.ray.intersectsSphere(uo)!==!1&&(bl.copy(i).invert(),fo.copy(t.ray).applyMatrix4(bl),!(this.boundingBox!==null&&fo.intersectsBox(this.boundingBox)===!1)&&this._computeIntersections(t,e,fo)))}getVertexPosition(t,e){return super.getVertexPosition(t,e),this.applyBoneTransform(t,e),e}bind(t,e){this.skeleton=t,e===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),e=this.matrixWorld),this.bindMatrix.copy(e),this.bindMatrixInverse.copy(e).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){const t=new ne,e=this.geometry.attributes.skinWeight;for(let n=0,i=e.count;n<i;n++){t.fromBufferAttribute(e,n);const r=1/t.manhattanLength();r!==1/0?t.multiplyScalar(r):t.set(1,0,0,0),e.setXYZW(n,t.x,t.y,t.z,t.w)}}updateMatrixWorld(t){super.updateMatrixWorld(t),this.bindMode===Za?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===ru?this.bindMatrixInverse.copy(this.bindMatrix).invert():console.warn("THREE.SkinnedMesh: Unrecognized bindMode: "+this.bindMode)}applyBoneTransform(t,e){const n=this.skeleton,i=this.geometry;yl.fromBufferAttribute(i.attributes.skinIndex,t),Ml.fromBufferAttribute(i.attributes.skinWeight,t),xl.copy(e).applyMatrix4(this.bindMatrix),e.set(0,0,0);for(let r=0;r<4;r++){const o=Ml.getComponent(r);if(o!==0){const a=yl.getComponent(r);Sl.multiplyMatrices(n.bones[a].matrixWorld,n.boneInverses[a]),e.addScaledVector(ad.copy(xl).applyMatrix4(Sl),o)}}return e.applyMatrix4(this.bindMatrixInverse)}}class qc extends Re{constructor(){super(),this.isBone=!0,this.type="Bone"}}class cd extends ze{constructor(t=null,e=1,n=1,i,r,o,a,l,c=en,h=en,u,d){super(null,o,a,l,c,h,i,r,u,d),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}const El=new Zt,hd=new Zt;class Oa{constructor(t=[],e=[]){this.uuid=Dn(),this.bones=t.slice(0),this.boneInverses=e,this.boneMatrices=null,this.boneTexture=null,this.init()}init(){const t=this.bones,e=this.boneInverses;if(this.boneMatrices=new Float32Array(t.length*16),e.length===0)this.calculateInverses();else if(t.length!==e.length){console.warn("THREE.Skeleton: Number of inverse bone matrices does not match amount of bones."),this.boneInverses=[];for(let n=0,i=this.bones.length;n<i;n++)this.boneInverses.push(new Zt)}}calculateInverses(){this.boneInverses.length=0;for(let t=0,e=this.bones.length;t<e;t++){const n=new Zt;this.bones[t]&&n.copy(this.bones[t].matrixWorld).invert(),this.boneInverses.push(n)}}pose(){for(let t=0,e=this.bones.length;t<e;t++){const n=this.bones[t];n&&n.matrixWorld.copy(this.boneInverses[t]).invert()}for(let t=0,e=this.bones.length;t<e;t++){const n=this.bones[t];n&&(n.parent&&n.parent.isBone?(n.matrix.copy(n.parent.matrixWorld).invert(),n.matrix.multiply(n.matrixWorld)):n.matrix.copy(n.matrixWorld),n.matrix.decompose(n.position,n.quaternion,n.scale))}}update(){const t=this.bones,e=this.boneInverses,n=this.boneMatrices,i=this.boneTexture;for(let r=0,o=t.length;r<o;r++){const a=t[r]?t[r].matrixWorld:hd;El.multiplyMatrices(a,e[r]),El.toArray(n,r*16)}i!==null&&(i.needsUpdate=!0)}clone(){return new Oa(this.bones,this.boneInverses)}computeBoneTexture(){let t=Math.sqrt(this.bones.length*4);t=Math.ceil(t/4)*4,t=Math.max(t,4);const e=new Float32Array(t*t*4);e.set(this.boneMatrices);const n=new cd(e,t,t,cn,xn);return n.needsUpdate=!0,this.boneMatrices=e,this.boneTexture=n,this}getBoneByName(t){for(let e=0,n=this.bones.length;e<n;e++){const i=this.bones[e];if(i.name===t)return i}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null)}fromJSON(t,e){this.uuid=t.uuid;for(let n=0,i=t.bones.length;n<i;n++){const r=t.bones[n];let o=e[r];o===void 0&&(console.warn("THREE.Skeleton: No bone found with UUID:",r),o=new qc),this.bones.push(o),this.boneInverses.push(new Zt().fromArray(t.boneInverses[n]))}return this.init(),this}toJSON(){const t={metadata:{version:4.7,type:"Skeleton",generator:"Skeleton.toJSON"},bones:[],boneInverses:[]};t.uuid=this.uuid;const e=this.bones,n=this.boneInverses;for(let i=0,r=e.length;i<r;i++){const o=e[i];t.bones.push(o.uuid);const a=n[i];t.boneInverses.push(a.toArray())}return t}}const po=new w,ud=new w,dd=new Vt;class si{constructor(t=new w(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,i){return this.normal.set(t,e,n),this.constant=i,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){const i=po.subVectors(n,e).cross(ud.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(i,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){const t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){const n=t.delta(po),i=this.normal.dot(n);if(i===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;const r=-(t.start.dot(this.normal)+this.constant)/i;return r<0||r>1?null:e.copy(t.start).addScaledVector(n,r)}intersectsLine(t){const e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){const n=e||dd.getNormalMatrix(t),i=this.coplanarPoint(po).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}}const ti=new jn,fd=new xt(.5,.5),tr=new w;class Ba{constructor(t=new si,e=new si,n=new si,i=new si,r=new si,o=new si){this.planes=[t,e,n,i,r,o]}set(t,e,n,i,r,o){const a=this.planes;return a[0].copy(t),a[1].copy(e),a[2].copy(n),a[3].copy(i),a[4].copy(r),a[5].copy(o),this}copy(t){const e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=yn,n=!1){const i=this.planes,r=t.elements,o=r[0],a=r[1],l=r[2],c=r[3],h=r[4],u=r[5],d=r[6],f=r[7],m=r[8],_=r[9],g=r[10],p=r[11],y=r[12],b=r[13],v=r[14],R=r[15];if(i[0].setComponents(c-o,f-h,p-m,R-y).normalize(),i[1].setComponents(c+o,f+h,p+m,R+y).normalize(),i[2].setComponents(c+a,f+u,p+_,R+b).normalize(),i[3].setComponents(c-a,f-u,p-_,R-b).normalize(),n)i[4].setComponents(l,d,g,v).normalize(),i[5].setComponents(c-l,f-d,p-g,R-v).normalize();else if(i[4].setComponents(c-l,f-d,p-g,R-v).normalize(),e===yn)i[5].setComponents(c+l,f+d,p+g,R+v).normalize();else if(e===Tr)i[5].setComponents(l,d,g,v).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),ti.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{const e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),ti.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(ti)}intersectsSprite(t){ti.center.set(0,0,0);const e=fd.distanceTo(t.center);return ti.radius=.7071067811865476+e,ti.applyMatrix4(t.matrixWorld),this.intersectsSphere(ti)}intersectsSphere(t){const e=this.planes,n=t.center,i=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<i)return!1;return!0}intersectsBox(t){const e=this.planes;for(let n=0;n<6;n++){const i=e[n];if(tr.x=i.normal.x>0?t.max.x:t.min.x,tr.y=i.normal.y>0?t.max.y:t.min.y,tr.z=i.normal.z>0?t.max.z:t.min.z,i.distanceToPoint(tr)<0)return!1}return!0}containsPoint(t){const e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}class Yc extends mi{constructor(t){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new Ot(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}}const Rr=new w,Cr=new w,wl=new Zt,hs=new Nr,er=new jn,mo=new w,Tl=new w;class pd extends Re{constructor(t=new _e,e=new Yc){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){const t=this.geometry;if(t.index===null){const e=t.attributes.position,n=[0];for(let i=1,r=e.count;i<r;i++)Rr.fromBufferAttribute(e,i-1),Cr.fromBufferAttribute(e,i),n[i]=n[i-1],n[i]+=Rr.distanceTo(Cr);t.setAttribute("lineDistance",new Kt(n,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(t,e){const n=this.geometry,i=this.matrixWorld,r=t.params.Line.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),er.copy(n.boundingSphere),er.applyMatrix4(i),er.radius+=r,t.ray.intersectsSphere(er)===!1)return;wl.copy(i).invert(),hs.copy(t.ray).applyMatrix4(wl);const a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=this.isLineSegments?2:1,h=n.index,d=n.attributes.position;if(h!==null){const f=Math.max(0,o.start),m=Math.min(h.count,o.start+o.count);for(let _=f,g=m-1;_<g;_+=c){const p=h.getX(_),y=h.getX(_+1),b=nr(this,t,hs,l,p,y,_);b&&e.push(b)}if(this.isLineLoop){const _=h.getX(m-1),g=h.getX(f),p=nr(this,t,hs,l,_,g,m-1);p&&e.push(p)}}else{const f=Math.max(0,o.start),m=Math.min(d.count,o.start+o.count);for(let _=f,g=m-1;_<g;_+=c){const p=nr(this,t,hs,l,_,_+1,_);p&&e.push(p)}if(this.isLineLoop){const _=nr(this,t,hs,l,m-1,f,m-1);_&&e.push(_)}}}updateMorphTargets(){const e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){const i=e[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=i.length;r<o;r++){const a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}}function nr(s,t,e,n,i,r,o){const a=s.geometry.attributes.position;if(Rr.fromBufferAttribute(a,i),Cr.fromBufferAttribute(a,r),e.distanceSqToSegment(Rr,Cr,mo,Tl)>n)return;mo.applyMatrix4(s.matrixWorld);const c=t.ray.origin.distanceTo(mo);if(!(c<t.near||c>t.far))return{distance:c,point:Tl.clone().applyMatrix4(s.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:s}}const Al=new w,Rl=new w;class md extends pd{constructor(t,e){super(t,e),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){const t=this.geometry;if(t.index===null){const e=t.attributes.position,n=[];for(let i=0,r=e.count;i<r;i+=2)Al.fromBufferAttribute(e,i),Rl.fromBufferAttribute(e,i+1),n[i]=i===0?0:n[i-1],n[i+1]=n[i]+Al.distanceTo(Rl);t.setAttribute("lineDistance",new Kt(n,1))}else console.warn("THREE.LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}}class Rs extends mi{constructor(t){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new Ot(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.size=t.size,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}}const Cl=new Zt,xa=new Nr,ir=new jn,sr=new w;class Lr extends Re{constructor(t=new _e,e=new Rs){super(),this.isPoints=!0,this.type="Points",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}raycast(t,e){const n=this.geometry,i=this.matrixWorld,r=t.params.Points.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),ir.copy(n.boundingSphere),ir.applyMatrix4(i),ir.radius+=r,t.ray.intersectsSphere(ir)===!1)return;Cl.copy(i).invert(),xa.copy(t.ray).applyMatrix4(Cl);const a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=n.index,u=n.attributes.position;if(c!==null){const d=Math.max(0,o.start),f=Math.min(c.count,o.start+o.count);for(let m=d,_=f;m<_;m++){const g=c.getX(m);sr.fromBufferAttribute(u,g),Ll(sr,g,l,i,t,e,this)}}else{const d=Math.max(0,o.start),f=Math.min(u.count,o.start+o.count);for(let m=d,_=f;m<_;m++)sr.fromBufferAttribute(u,m),Ll(sr,m,l,i,t,e,this)}}updateMorphTargets(){const e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){const i=e[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=i.length;r<o;r++){const a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}}function Ll(s,t,e,n,i,r,o){const a=xa.distanceSqToPoint(s);if(a<e){const l=new w;xa.closestPointToPoint(s,l),l.applyMatrix4(n);const c=i.ray.origin.distanceTo(l);if(c<i.near||c>i.far)return;r.push({distance:c,distanceToRay:Math.sqrt(a),point:l,index:t,face:null,faceIndex:null,barycoord:null,object:o})}}class gd extends ze{constructor(t,e,n,i,r,o,a,l,c){super(t,e,n,i,r,o,a,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}}class jc extends ze{constructor(t,e,n=hi,i,r,o,a=en,l=en,c,h=Es,u=1){if(h!==Es&&h!==ws)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");const d={width:t,height:e,depth:u};super(d,i,r,o,a,l,h,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new Ua(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){const e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}}class $c extends ze{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}}class Gi extends _e{constructor(t=1,e=32,n=0,i=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:t,segments:e,thetaStart:n,thetaLength:i},e=Math.max(3,e);const r=[],o=[],a=[],l=[],c=new w,h=new xt;o.push(0,0,0),a.push(0,0,1),l.push(.5,.5);for(let u=0,d=3;u<=e;u++,d+=3){const f=n+u/e*i;c.x=t*Math.cos(f),c.y=t*Math.sin(f),o.push(c.x,c.y,c.z),a.push(0,0,1),h.x=(o[d]/t+1)/2,h.y=(o[d+1]/t+1)/2,l.push(h.x,h.y)}for(let u=1;u<=e;u++)r.push(u,u+1,0);this.setIndex(r),this.setAttribute("position",new Kt(o,3)),this.setAttribute("normal",new Kt(a,3)),this.setAttribute("uv",new Kt(l,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Gi(t.radius,t.segments,t.thetaStart,t.thetaLength)}}class tn extends _e{constructor(t=1,e=1,n=1,i=32,r=1,o=!1,a=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:n,radialSegments:i,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:l};const c=this;i=Math.floor(i),r=Math.floor(r);const h=[],u=[],d=[],f=[];let m=0;const _=[],g=n/2;let p=0;y(),o===!1&&(t>0&&b(!0),e>0&&b(!1)),this.setIndex(h),this.setAttribute("position",new Kt(u,3)),this.setAttribute("normal",new Kt(d,3)),this.setAttribute("uv",new Kt(f,2));function y(){const v=new w,R=new w;let C=0;const I=(e-t)/n;for(let L=0;L<=r;L++){const E=[],M=L/r,D=M*(e-t)+t;for(let F=0;F<=i;F++){const X=F/i,Q=X*l+a,$=Math.sin(Q),tt=Math.cos(Q);R.x=D*$,R.y=-M*n+g,R.z=D*tt,u.push(R.x,R.y,R.z),v.set($,I,tt).normalize(),d.push(v.x,v.y,v.z),f.push(X,1-M),E.push(m++)}_.push(E)}for(let L=0;L<i;L++)for(let E=0;E<r;E++){const M=_[E][L],D=_[E+1][L],F=_[E+1][L+1],X=_[E][L+1];(t>0||E!==0)&&(h.push(M,D,X),C+=3),(e>0||E!==r-1)&&(h.push(D,F,X),C+=3)}c.addGroup(p,C,0),p+=C}function b(v){const R=m,C=new xt,I=new w;let L=0;const E=v===!0?t:e,M=v===!0?1:-1;for(let F=1;F<=i;F++)u.push(0,g*M,0),d.push(0,M,0),f.push(.5,.5),m++;const D=m;for(let F=0;F<=i;F++){const Q=F/i*l+a,$=Math.cos(Q),tt=Math.sin(Q);I.x=E*tt,I.y=g*M,I.z=E*$,u.push(I.x,I.y,I.z),d.push(0,M,0),C.x=$*.5+.5,C.y=tt*.5*M+.5,f.push(C.x,C.y),m++}for(let F=0;F<i;F++){const X=R+F,Q=D+F;v===!0?h.push(Q,Q+1,X):h.push(Q+1,Q,X),L+=3}c.addGroup(p,L,v===!0?1:2),p+=L}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new tn(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}}class Hn extends tn{constructor(t=1,e=1,n=32,i=1,r=!1,o=0,a=Math.PI*2){super(0,t,e,n,i,r,o,a),this.type="ConeGeometry",this.parameters={radius:t,height:e,radialSegments:n,heightSegments:i,openEnded:r,thetaStart:o,thetaLength:a}}static fromJSON(t){return new Hn(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}}class Fr extends _e{constructor(t=[],e=[],n=1,i=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:i};const r=[],o=[];a(i),c(n),h(),this.setAttribute("position",new Kt(r,3)),this.setAttribute("normal",new Kt(r.slice(),3)),this.setAttribute("uv",new Kt(o,2)),i===0?this.computeVertexNormals():this.normalizeNormals();function a(y){const b=new w,v=new w,R=new w;for(let C=0;C<e.length;C+=3)f(e[C+0],b),f(e[C+1],v),f(e[C+2],R),l(b,v,R,y)}function l(y,b,v,R){const C=R+1,I=[];for(let L=0;L<=C;L++){I[L]=[];const E=y.clone().lerp(v,L/C),M=b.clone().lerp(v,L/C),D=C-L;for(let F=0;F<=D;F++)F===0&&L===C?I[L][F]=E:I[L][F]=E.clone().lerp(M,F/D)}for(let L=0;L<C;L++)for(let E=0;E<2*(C-L)-1;E++){const M=Math.floor(E/2);E%2===0?(d(I[L][M+1]),d(I[L+1][M]),d(I[L][M])):(d(I[L][M+1]),d(I[L+1][M+1]),d(I[L+1][M]))}}function c(y){const b=new w;for(let v=0;v<r.length;v+=3)b.x=r[v+0],b.y=r[v+1],b.z=r[v+2],b.normalize().multiplyScalar(y),r[v+0]=b.x,r[v+1]=b.y,r[v+2]=b.z}function h(){const y=new w;for(let b=0;b<r.length;b+=3){y.x=r[b+0],y.y=r[b+1],y.z=r[b+2];const v=g(y)/2/Math.PI+.5,R=p(y)/Math.PI+.5;o.push(v,1-R)}m(),u()}function u(){for(let y=0;y<o.length;y+=6){const b=o[y+0],v=o[y+2],R=o[y+4],C=Math.max(b,v,R),I=Math.min(b,v,R);C>.9&&I<.1&&(b<.2&&(o[y+0]+=1),v<.2&&(o[y+2]+=1),R<.2&&(o[y+4]+=1))}}function d(y){r.push(y.x,y.y,y.z)}function f(y,b){const v=y*3;b.x=t[v+0],b.y=t[v+1],b.z=t[v+2]}function m(){const y=new w,b=new w,v=new w,R=new w,C=new xt,I=new xt,L=new xt;for(let E=0,M=0;E<r.length;E+=9,M+=6){y.set(r[E+0],r[E+1],r[E+2]),b.set(r[E+3],r[E+4],r[E+5]),v.set(r[E+6],r[E+7],r[E+8]),C.set(o[M+0],o[M+1]),I.set(o[M+2],o[M+3]),L.set(o[M+4],o[M+5]),R.copy(y).add(b).add(v).divideScalar(3);const D=g(R);_(C,M+0,y,D),_(I,M+2,b,D),_(L,M+4,v,D)}}function _(y,b,v,R){R<0&&y.x===1&&(o[b]=y.x-1),v.x===0&&v.z===0&&(o[b]=R/2/Math.PI+.5)}function g(y){return Math.atan2(y.z,-y.x)}function p(y){return Math.atan2(-y.y,Math.sqrt(y.x*y.x+y.z*y.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Fr(t.vertices,t.indices,t.radius,t.details)}}class wn{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){console.warn("THREE.Curve: .getPoint() not implemented.")}getPointAt(t,e){const n=this.getUtoTmapping(t);return this.getPoint(n,e)}getPoints(t=5){const e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return e}getSpacedPoints(t=5){const e=[];for(let n=0;n<=t;n++)e.push(this.getPointAt(n/t));return e}getLength(){const t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;const e=[];let n,i=this.getPoint(0),r=0;e.push(0);for(let o=1;o<=t;o++)n=this.getPoint(o/t),r+=n.distanceTo(i),e.push(r),i=n;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){const n=this.getLengths();let i=0;const r=n.length;let o;e?o=e:o=t*n[r-1];let a=0,l=r-1,c;for(;a<=l;)if(i=Math.floor(a+(l-a)/2),c=n[i]-o,c<0)a=i+1;else if(c>0)l=i-1;else{l=i;break}if(i=l,n[i]===o)return i/(r-1);const h=n[i],d=n[i+1]-h,f=(o-h)/d;return(i+f)/(r-1)}getTangent(t,e){let i=t-1e-4,r=t+1e-4;i<0&&(i=0),r>1&&(r=1);const o=this.getPoint(i),a=this.getPoint(r),l=e||(o.isVector2?new xt:new w);return l.copy(a).sub(o).normalize(),l}getTangentAt(t,e){const n=this.getUtoTmapping(t);return this.getTangent(n,e)}computeFrenetFrames(t,e=!1){const n=new w,i=[],r=[],o=[],a=new w,l=new Zt;for(let f=0;f<=t;f++){const m=f/t;i[f]=this.getTangentAt(m,new w)}r[0]=new w,o[0]=new w;let c=Number.MAX_VALUE;const h=Math.abs(i[0].x),u=Math.abs(i[0].y),d=Math.abs(i[0].z);h<=c&&(c=h,n.set(1,0,0)),u<=c&&(c=u,n.set(0,1,0)),d<=c&&n.set(0,0,1),a.crossVectors(i[0],n).normalize(),r[0].crossVectors(i[0],a),o[0].crossVectors(i[0],r[0]);for(let f=1;f<=t;f++){if(r[f]=r[f-1].clone(),o[f]=o[f-1].clone(),a.crossVectors(i[f-1],i[f]),a.length()>Number.EPSILON){a.normalize();const m=Math.acos(Xt(i[f-1].dot(i[f]),-1,1));r[f].applyMatrix4(l.makeRotationAxis(a,m))}o[f].crossVectors(i[f],r[f])}if(e===!0){let f=Math.acos(Xt(r[0].dot(r[t]),-1,1));f/=t,i[0].dot(a.crossVectors(r[0],r[t]))>0&&(f=-f);for(let m=1;m<=t;m++)r[m].applyMatrix4(l.makeRotationAxis(i[m],f*m)),o[m].crossVectors(i[m],r[m])}return{tangents:i,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}toJSON(){const t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}}class ka extends wn{constructor(t=0,e=0,n=1,i=1,r=0,o=Math.PI*2,a=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=t,this.aY=e,this.xRadius=n,this.yRadius=i,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=l}getPoint(t,e=new xt){const n=e,i=Math.PI*2;let r=this.aEndAngle-this.aStartAngle;const o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=i;for(;r>i;)r-=i;r<Number.EPSILON&&(o?r=0:r=i),this.aClockwise===!0&&!o&&(r===i?r=-i:r=r-i);const a=this.aStartAngle+t*r;let l=this.aX+this.xRadius*Math.cos(a),c=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){const h=Math.cos(this.aRotation),u=Math.sin(this.aRotation),d=l-this.aX,f=c-this.aY;l=d*h-f*u+this.aX,c=d*u+f*h+this.aY}return n.set(l,c)}copy(t){return super.copy(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}toJSON(){const t=super.toJSON();return t.aX=this.aX,t.aY=this.aY,t.xRadius=this.xRadius,t.yRadius=this.yRadius,t.aStartAngle=this.aStartAngle,t.aEndAngle=this.aEndAngle,t.aClockwise=this.aClockwise,t.aRotation=this.aRotation,t}fromJSON(t){return super.fromJSON(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}}class _d extends ka{constructor(t,e,n,i,r,o){super(t,e,n,n,i,r,o),this.isArcCurve=!0,this.type="ArcCurve"}}function za(){let s=0,t=0,e=0,n=0;function i(r,o,a,l){s=r,t=a,e=-3*r+3*o-2*a-l,n=2*r-2*o+a+l}return{initCatmullRom:function(r,o,a,l,c){i(o,a,c*(a-r),c*(l-o))},initNonuniformCatmullRom:function(r,o,a,l,c,h,u){let d=(o-r)/c-(a-r)/(c+h)+(a-o)/h,f=(a-o)/h-(l-o)/(h+u)+(l-a)/u;d*=h,f*=h,i(o,a,d,f)},calc:function(r){const o=r*r,a=o*r;return s+t*r+e*o+n*a}}}const rr=new w,go=new za,_o=new za,vo=new za;class vd extends wn{constructor(t=[],e=!1,n="centripetal",i=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=n,this.tension=i}getPoint(t,e=new w){const n=e,i=this.points,r=i.length,o=(r-(this.closed?0:1))*t;let a=Math.floor(o),l=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:l===0&&a===r-1&&(a=r-2,l=1);let c,h;this.closed||a>0?c=i[(a-1)%r]:(rr.subVectors(i[0],i[1]).add(i[0]),c=rr);const u=i[a%r],d=i[(a+1)%r];if(this.closed||a+2<r?h=i[(a+2)%r]:(rr.subVectors(i[r-1],i[r-2]).add(i[r-1]),h=rr),this.curveType==="centripetal"||this.curveType==="chordal"){const f=this.curveType==="chordal"?.5:.25;let m=Math.pow(c.distanceToSquared(u),f),_=Math.pow(u.distanceToSquared(d),f),g=Math.pow(d.distanceToSquared(h),f);_<1e-4&&(_=1),m<1e-4&&(m=_),g<1e-4&&(g=_),go.initNonuniformCatmullRom(c.x,u.x,d.x,h.x,m,_,g),_o.initNonuniformCatmullRom(c.y,u.y,d.y,h.y,m,_,g),vo.initNonuniformCatmullRom(c.z,u.z,d.z,h.z,m,_,g)}else this.curveType==="catmullrom"&&(go.initCatmullRom(c.x,u.x,d.x,h.x,this.tension),_o.initCatmullRom(c.y,u.y,d.y,h.y,this.tension),vo.initCatmullRom(c.z,u.z,d.z,h.z,this.tension));return n.set(go.calc(l),_o.calc(l),vo.calc(l)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){const i=t.points[e];this.points.push(i.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){const t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){const i=this.points[e];t.points.push(i.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){const i=t.points[e];this.points.push(new w().fromArray(i))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}}function Pl(s,t,e,n,i){const r=(n-t)*.5,o=(i-e)*.5,a=s*s,l=s*a;return(2*e-2*n+r+o)*l+(-3*e+3*n-2*r-o)*a+r*s+e}function xd(s,t){const e=1-s;return e*e*t}function yd(s,t){return 2*(1-s)*s*t}function Md(s,t){return s*s*t}function xs(s,t,e,n){return xd(s,t)+yd(s,e)+Md(s,n)}function Sd(s,t){const e=1-s;return e*e*e*t}function bd(s,t){const e=1-s;return 3*e*e*s*t}function Ed(s,t){return 3*(1-s)*s*s*t}function wd(s,t){return s*s*s*t}function ys(s,t,e,n,i){return Sd(s,t)+bd(s,e)+Ed(s,n)+wd(s,i)}class Jc extends wn{constructor(t=new xt,e=new xt,n=new xt,i=new xt){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=t,this.v1=e,this.v2=n,this.v3=i}getPoint(t,e=new xt){const n=e,i=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(ys(t,i.x,r.x,o.x,a.x),ys(t,i.y,r.y,o.y,a.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){const t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}}class Td extends wn{constructor(t=new w,e=new w,n=new w,i=new w){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=t,this.v1=e,this.v2=n,this.v3=i}getPoint(t,e=new w){const n=e,i=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(ys(t,i.x,r.x,o.x,a.x),ys(t,i.y,r.y,o.y,a.y),ys(t,i.z,r.z,o.z,a.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){const t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}}class Zc extends wn{constructor(t=new xt,e=new xt){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=t,this.v2=e}getPoint(t,e=new xt){const n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new xt){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){const t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}}class Ad extends wn{constructor(t=new w,e=new w){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=t,this.v2=e}getPoint(t,e=new w){const n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new w){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){const t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}}class Kc extends wn{constructor(t=new xt,e=new xt,n=new xt){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new xt){const n=e,i=this.v0,r=this.v1,o=this.v2;return n.set(xs(t,i.x,r.x,o.x),xs(t,i.y,r.y,o.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){const t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}}class Rd extends wn{constructor(t=new w,e=new w,n=new w){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new w){const n=e,i=this.v0,r=this.v1,o=this.v2;return n.set(xs(t,i.x,r.x,o.x),xs(t,i.y,r.y,o.y),xs(t,i.z,r.z,o.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){const t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}}class Qc extends wn{constructor(t=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=t}getPoint(t,e=new xt){const n=e,i=this.points,r=(i.length-1)*t,o=Math.floor(r),a=r-o,l=i[o===0?o:o-1],c=i[o],h=i[o>i.length-2?i.length-1:o+1],u=i[o>i.length-3?i.length-1:o+2];return n.set(Pl(a,l.x,c.x,h.x,u.x),Pl(a,l.y,c.y,h.y,u.y)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){const i=t.points[e];this.points.push(i.clone())}return this}toJSON(){const t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){const i=this.points[e];t.points.push(i.toArray())}return t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){const i=t.points[e];this.points.push(new xt().fromArray(i))}return this}}var Il=Object.freeze({__proto__:null,ArcCurve:_d,CatmullRomCurve3:vd,CubicBezierCurve:Jc,CubicBezierCurve3:Td,EllipseCurve:ka,LineCurve:Zc,LineCurve3:Ad,QuadraticBezierCurve:Kc,QuadraticBezierCurve3:Rd,SplineCurve:Qc});class Cd extends wn{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(t){this.curves.push(t)}closePath(){const t=this.curves[0].getPoint(0),e=this.curves[this.curves.length-1].getPoint(1);if(!t.equals(e)){const n=t.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new Il[n](e,t))}return this}getPoint(t,e){const n=t*this.getLength(),i=this.getCurveLengths();let r=0;for(;r<i.length;){if(i[r]>=n){const o=i[r]-n,a=this.curves[r],l=a.getLength(),c=l===0?0:1-o/l;return a.getPointAt(c,e)}r++}return null}getLength(){const t=this.getCurveLengths();return t[t.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;const t=[];let e=0;for(let n=0,i=this.curves.length;n<i;n++)e+=this.curves[n].getLength(),t.push(e);return this.cacheLengths=t,t}getSpacedPoints(t=40){const e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return this.autoClose&&e.push(e[0]),e}getPoints(t=12){const e=[];let n;for(let i=0,r=this.curves;i<r.length;i++){const o=r[i],a=o.isEllipseCurve?t*2:o.isLineCurve||o.isLineCurve3?1:o.isSplineCurve?t*o.points.length:t,l=o.getPoints(a);for(let c=0;c<l.length;c++){const h=l[c];n&&n.equals(h)||(e.push(h),n=h)}}return this.autoClose&&e.length>1&&!e[e.length-1].equals(e[0])&&e.push(e[0]),e}copy(t){super.copy(t),this.curves=[];for(let e=0,n=t.curves.length;e<n;e++){const i=t.curves[e];this.curves.push(i.clone())}return this.autoClose=t.autoClose,this}toJSON(){const t=super.toJSON();t.autoClose=this.autoClose,t.curves=[];for(let e=0,n=this.curves.length;e<n;e++){const i=this.curves[e];t.curves.push(i.toJSON())}return t}fromJSON(t){super.fromJSON(t),this.autoClose=t.autoClose,this.curves=[];for(let e=0,n=t.curves.length;e<n;e++){const i=t.curves[e];this.curves.push(new Il[i.type]().fromJSON(i))}return this}}class Dl extends Cd{constructor(t){super(),this.type="Path",this.currentPoint=new xt,t&&this.setFromPoints(t)}setFromPoints(t){this.moveTo(t[0].x,t[0].y);for(let e=1,n=t.length;e<n;e++)this.lineTo(t[e].x,t[e].y);return this}moveTo(t,e){return this.currentPoint.set(t,e),this}lineTo(t,e){const n=new Zc(this.currentPoint.clone(),new xt(t,e));return this.curves.push(n),this.currentPoint.set(t,e),this}quadraticCurveTo(t,e,n,i){const r=new Kc(this.currentPoint.clone(),new xt(t,e),new xt(n,i));return this.curves.push(r),this.currentPoint.set(n,i),this}bezierCurveTo(t,e,n,i,r,o){const a=new Jc(this.currentPoint.clone(),new xt(t,e),new xt(n,i),new xt(r,o));return this.curves.push(a),this.currentPoint.set(r,o),this}splineThru(t){const e=[this.currentPoint.clone()].concat(t),n=new Qc(e);return this.curves.push(n),this.currentPoint.copy(t[t.length-1]),this}arc(t,e,n,i,r,o){const a=this.currentPoint.x,l=this.currentPoint.y;return this.absarc(t+a,e+l,n,i,r,o),this}absarc(t,e,n,i,r,o){return this.absellipse(t,e,n,n,i,r,o),this}ellipse(t,e,n,i,r,o,a,l){const c=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(t+c,e+h,n,i,r,o,a,l),this}absellipse(t,e,n,i,r,o,a,l){const c=new ka(t,e,n,i,r,o,a,l);if(this.curves.length>0){const u=c.getPoint(0);u.equals(this.currentPoint)||this.lineTo(u.x,u.y)}this.curves.push(c);const h=c.getPoint(1);return this.currentPoint.copy(h),this}copy(t){return super.copy(t),this.currentPoint.copy(t.currentPoint),this}toJSON(){const t=super.toJSON();return t.currentPoint=this.currentPoint.toArray(),t}fromJSON(t){return super.fromJSON(t),this.currentPoint.fromArray(t.currentPoint),this}}class th extends Dl{constructor(t){super(t),this.uuid=Dn(),this.type="Shape",this.holes=[]}getPointsHoles(t){const e=[];for(let n=0,i=this.holes.length;n<i;n++)e[n]=this.holes[n].getPoints(t);return e}extractPoints(t){return{shape:this.getPoints(t),holes:this.getPointsHoles(t)}}copy(t){super.copy(t),this.holes=[];for(let e=0,n=t.holes.length;e<n;e++){const i=t.holes[e];this.holes.push(i.clone())}return this}toJSON(){const t=super.toJSON();t.uuid=this.uuid,t.holes=[];for(let e=0,n=this.holes.length;e<n;e++){const i=this.holes[e];t.holes.push(i.toJSON())}return t}fromJSON(t){super.fromJSON(t),this.uuid=t.uuid,this.holes=[];for(let e=0,n=t.holes.length;e<n;e++){const i=t.holes[e];this.holes.push(new Dl().fromJSON(i))}return this}}function Ld(s,t,e=2){const n=t&&t.length,i=n?t[0]*e:s.length;let r=eh(s,0,i,e,!0);const o=[];if(!r||r.next===r.prev)return o;let a,l,c;if(n&&(r=Nd(s,t,r,e)),s.length>80*e){a=1/0,l=1/0;let h=-1/0,u=-1/0;for(let d=e;d<i;d+=e){const f=s[d],m=s[d+1];f<a&&(a=f),m<l&&(l=m),f>h&&(h=f),m>u&&(u=m)}c=Math.max(h-a,u-l),c=c!==0?32767/c:0}return Cs(r,o,e,a,l,c,0),o}function eh(s,t,e,n,i){let r;if(i===qd(s,t,e,n)>0)for(let o=t;o<e;o+=n)r=Ul(o/n|0,s[o],s[o+1],r);else for(let o=e-n;o>=t;o-=n)r=Ul(o/n|0,s[o],s[o+1],r);return r&&Ji(r,r.next)&&(Ps(r),r=r.next),r}function di(s,t){if(!s)return s;t||(t=s);let e=s,n;do if(n=!1,!e.steiner&&(Ji(e,e.next)||ye(e.prev,e,e.next)===0)){if(Ps(e),e=t=e.prev,e===e.next)break;n=!0}else e=e.next;while(n||e!==t);return t}function Cs(s,t,e,n,i,r,o){if(!s)return;!o&&r&&zd(s,n,i,r);let a=s;for(;s.prev!==s.next;){const l=s.prev,c=s.next;if(r?Id(s,n,i,r):Pd(s)){t.push(l.i,s.i,c.i),Ps(s),s=c.next,a=c.next;continue}if(s=c,s===a){o?o===1?(s=Dd(di(s),t),Cs(s,t,e,n,i,r,2)):o===2&&Ud(s,t,e,n,i,r):Cs(di(s),t,e,n,i,r,1);break}}}function Pd(s){const t=s.prev,e=s,n=s.next;if(ye(t,e,n)>=0)return!1;const i=t.x,r=e.x,o=n.x,a=t.y,l=e.y,c=n.y,h=Math.min(i,r,o),u=Math.min(a,l,c),d=Math.max(i,r,o),f=Math.max(a,l,c);let m=n.next;for(;m!==t;){if(m.x>=h&&m.x<=d&&m.y>=u&&m.y<=f&&ms(i,a,r,l,o,c,m.x,m.y)&&ye(m.prev,m,m.next)>=0)return!1;m=m.next}return!0}function Id(s,t,e,n){const i=s.prev,r=s,o=s.next;if(ye(i,r,o)>=0)return!1;const a=i.x,l=r.x,c=o.x,h=i.y,u=r.y,d=o.y,f=Math.min(a,l,c),m=Math.min(h,u,d),_=Math.max(a,l,c),g=Math.max(h,u,d),p=ya(f,m,t,e,n),y=ya(_,g,t,e,n);let b=s.prevZ,v=s.nextZ;for(;b&&b.z>=p&&v&&v.z<=y;){if(b.x>=f&&b.x<=_&&b.y>=m&&b.y<=g&&b!==i&&b!==o&&ms(a,h,l,u,c,d,b.x,b.y)&&ye(b.prev,b,b.next)>=0||(b=b.prevZ,v.x>=f&&v.x<=_&&v.y>=m&&v.y<=g&&v!==i&&v!==o&&ms(a,h,l,u,c,d,v.x,v.y)&&ye(v.prev,v,v.next)>=0))return!1;v=v.nextZ}for(;b&&b.z>=p;){if(b.x>=f&&b.x<=_&&b.y>=m&&b.y<=g&&b!==i&&b!==o&&ms(a,h,l,u,c,d,b.x,b.y)&&ye(b.prev,b,b.next)>=0)return!1;b=b.prevZ}for(;v&&v.z<=y;){if(v.x>=f&&v.x<=_&&v.y>=m&&v.y<=g&&v!==i&&v!==o&&ms(a,h,l,u,c,d,v.x,v.y)&&ye(v.prev,v,v.next)>=0)return!1;v=v.nextZ}return!0}function Dd(s,t){let e=s;do{const n=e.prev,i=e.next.next;!Ji(n,i)&&ih(n,e,e.next,i)&&Ls(n,i)&&Ls(i,n)&&(t.push(n.i,e.i,i.i),Ps(e),Ps(e.next),e=s=i),e=e.next}while(e!==s);return di(e)}function Ud(s,t,e,n,i,r){let o=s;do{let a=o.next.next;for(;a!==o.prev;){if(o.i!==a.i&&Gd(o,a)){let l=sh(o,a);o=di(o,o.next),l=di(l,l.next),Cs(o,t,e,n,i,r,0),Cs(l,t,e,n,i,r,0);return}a=a.next}o=o.next}while(o!==s)}function Nd(s,t,e,n){const i=[];for(let r=0,o=t.length;r<o;r++){const a=t[r]*n,l=r<o-1?t[r+1]*n:s.length,c=eh(s,a,l,n,!1);c===c.next&&(c.steiner=!0),i.push(Hd(c))}i.sort(Fd);for(let r=0;r<i.length;r++)e=Od(i[r],e);return e}function Fd(s,t){let e=s.x-t.x;if(e===0&&(e=s.y-t.y,e===0)){const n=(s.next.y-s.y)/(s.next.x-s.x),i=(t.next.y-t.y)/(t.next.x-t.x);e=n-i}return e}function Od(s,t){const e=Bd(s,t);if(!e)return t;const n=sh(e,s);return di(n,n.next),di(e,e.next)}function Bd(s,t){let e=t;const n=s.x,i=s.y;let r=-1/0,o;if(Ji(s,e))return e;do{if(Ji(s,e.next))return e.next;if(i<=e.y&&i>=e.next.y&&e.next.y!==e.y){const u=e.x+(i-e.y)*(e.next.x-e.x)/(e.next.y-e.y);if(u<=n&&u>r&&(r=u,o=e.x<e.next.x?e:e.next,u===n))return o}e=e.next}while(e!==t);if(!o)return null;const a=o,l=o.x,c=o.y;let h=1/0;e=o;do{if(n>=e.x&&e.x>=l&&n!==e.x&&nh(i<c?n:r,i,l,c,i<c?r:n,i,e.x,e.y)){const u=Math.abs(i-e.y)/(n-e.x);Ls(e,s)&&(u<h||u===h&&(e.x>o.x||e.x===o.x&&kd(o,e)))&&(o=e,h=u)}e=e.next}while(e!==a);return o}function kd(s,t){return ye(s.prev,s,t.prev)<0&&ye(t.next,s,s.next)<0}function zd(s,t,e,n){let i=s;do i.z===0&&(i.z=ya(i.x,i.y,t,e,n)),i.prevZ=i.prev,i.nextZ=i.next,i=i.next;while(i!==s);i.prevZ.nextZ=null,i.prevZ=null,Vd(i)}function Vd(s){let t,e=1;do{let n=s,i;s=null;let r=null;for(t=0;n;){t++;let o=n,a=0;for(let c=0;c<e&&(a++,o=o.nextZ,!!o);c++);let l=e;for(;a>0||l>0&&o;)a!==0&&(l===0||!o||n.z<=o.z)?(i=n,n=n.nextZ,a--):(i=o,o=o.nextZ,l--),r?r.nextZ=i:s=i,i.prevZ=r,r=i;n=o}r.nextZ=null,e*=2}while(t>1);return s}function ya(s,t,e,n,i){return s=(s-e)*i|0,t=(t-n)*i|0,s=(s|s<<8)&16711935,s=(s|s<<4)&252645135,s=(s|s<<2)&858993459,s=(s|s<<1)&1431655765,t=(t|t<<8)&16711935,t=(t|t<<4)&252645135,t=(t|t<<2)&858993459,t=(t|t<<1)&1431655765,s|t<<1}function Hd(s){let t=s,e=s;do(t.x<e.x||t.x===e.x&&t.y<e.y)&&(e=t),t=t.next;while(t!==s);return e}function nh(s,t,e,n,i,r,o,a){return(i-o)*(t-a)>=(s-o)*(r-a)&&(s-o)*(n-a)>=(e-o)*(t-a)&&(e-o)*(r-a)>=(i-o)*(n-a)}function ms(s,t,e,n,i,r,o,a){return!(s===o&&t===a)&&nh(s,t,e,n,i,r,o,a)}function Gd(s,t){return s.next.i!==t.i&&s.prev.i!==t.i&&!Wd(s,t)&&(Ls(s,t)&&Ls(t,s)&&Xd(s,t)&&(ye(s.prev,s,t.prev)||ye(s,t.prev,t))||Ji(s,t)&&ye(s.prev,s,s.next)>0&&ye(t.prev,t,t.next)>0)}function ye(s,t,e){return(t.y-s.y)*(e.x-t.x)-(t.x-s.x)*(e.y-t.y)}function Ji(s,t){return s.x===t.x&&s.y===t.y}function ih(s,t,e,n){const i=ar(ye(s,t,e)),r=ar(ye(s,t,n)),o=ar(ye(e,n,s)),a=ar(ye(e,n,t));return!!(i!==r&&o!==a||i===0&&or(s,e,t)||r===0&&or(s,n,t)||o===0&&or(e,s,n)||a===0&&or(e,t,n))}function or(s,t,e){return t.x<=Math.max(s.x,e.x)&&t.x>=Math.min(s.x,e.x)&&t.y<=Math.max(s.y,e.y)&&t.y>=Math.min(s.y,e.y)}function ar(s){return s>0?1:s<0?-1:0}function Wd(s,t){let e=s;do{if(e.i!==s.i&&e.next.i!==s.i&&e.i!==t.i&&e.next.i!==t.i&&ih(e,e.next,s,t))return!0;e=e.next}while(e!==s);return!1}function Ls(s,t){return ye(s.prev,s,s.next)<0?ye(s,t,s.next)>=0&&ye(s,s.prev,t)>=0:ye(s,t,s.prev)<0||ye(s,s.next,t)<0}function Xd(s,t){let e=s,n=!1;const i=(s.x+t.x)/2,r=(s.y+t.y)/2;do e.y>r!=e.next.y>r&&e.next.y!==e.y&&i<(e.next.x-e.x)*(r-e.y)/(e.next.y-e.y)+e.x&&(n=!n),e=e.next;while(e!==s);return n}function sh(s,t){const e=Ma(s.i,s.x,s.y),n=Ma(t.i,t.x,t.y),i=s.next,r=t.prev;return s.next=t,t.prev=s,e.next=i,i.prev=e,n.next=e,e.prev=n,r.next=n,n.prev=r,n}function Ul(s,t,e,n){const i=Ma(s,t,e);return n?(i.next=n.next,i.prev=n,n.next.prev=i,n.next=i):(i.prev=i,i.next=i),i}function Ps(s){s.next.prev=s.prev,s.prev.next=s.next,s.prevZ&&(s.prevZ.nextZ=s.nextZ),s.nextZ&&(s.nextZ.prevZ=s.prevZ)}function Ma(s,t,e){return{i:s,x:t,y:e,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function qd(s,t,e,n){let i=0;for(let r=t,o=e-n;r<e;r+=n)i+=(s[o]-s[r])*(s[r+1]+s[o+1]),o=r;return i}class Yd{static triangulate(t,e,n=2){return Ld(t,e,n)}}class Ms{static area(t){const e=t.length;let n=0;for(let i=e-1,r=0;r<e;i=r++)n+=t[i].x*t[r].y-t[r].x*t[i].y;return n*.5}static isClockWise(t){return Ms.area(t)<0}static triangulateShape(t,e){const n=[],i=[],r=[];Nl(t),Fl(n,t);let o=t.length;e.forEach(Nl);for(let l=0;l<e.length;l++)i.push(o),o+=e[l].length,Fl(n,e[l]);const a=Yd.triangulate(n,i);for(let l=0;l<a.length;l+=3)r.push(a.slice(l,l+3));return r}}function Nl(s){const t=s.length;t>2&&s[t-1].equals(s[0])&&s.pop()}function Fl(s,t){for(let e=0;e<t.length;e++)s.push(t[e].x),s.push(t[e].y)}class En extends Fr{constructor(t=1,e=0){const n=(1+Math.sqrt(5))/2,i=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(i,r,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new En(t.radius,t.detail)}}class Or extends Fr{constructor(t=1,e=0){const n=[1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],i=[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2];super(n,i,t,e),this.type="OctahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new Or(t.radius,t.detail)}}class fi extends _e{constructor(t=1,e=1,n=1,i=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:i};const r=t/2,o=e/2,a=Math.floor(n),l=Math.floor(i),c=a+1,h=l+1,u=t/a,d=e/l,f=[],m=[],_=[],g=[];for(let p=0;p<h;p++){const y=p*d-o;for(let b=0;b<c;b++){const v=b*u-r;m.push(v,-y,0),_.push(0,0,1),g.push(b/a),g.push(1-p/l)}}for(let p=0;p<l;p++)for(let y=0;y<a;y++){const b=y+c*p,v=y+c*(p+1),R=y+1+c*(p+1),C=y+1+c*p;f.push(b,v,C),f.push(v,R,C)}this.setIndex(f),this.setAttribute("position",new Kt(m,3)),this.setAttribute("normal",new Kt(_,3)),this.setAttribute("uv",new Kt(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new fi(t.width,t.height,t.widthSegments,t.heightSegments)}}class qn extends _e{constructor(t=.5,e=1,n=32,i=1,r=0,o=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:t,outerRadius:e,thetaSegments:n,phiSegments:i,thetaStart:r,thetaLength:o},n=Math.max(3,n),i=Math.max(1,i);const a=[],l=[],c=[],h=[];let u=t;const d=(e-t)/i,f=new w,m=new xt;for(let _=0;_<=i;_++){for(let g=0;g<=n;g++){const p=r+g/n*o;f.x=u*Math.cos(p),f.y=u*Math.sin(p),l.push(f.x,f.y,f.z),c.push(0,0,1),m.x=(f.x/e+1)/2,m.y=(f.y/e+1)/2,h.push(m.x,m.y)}u+=d}for(let _=0;_<i;_++){const g=_*(n+1);for(let p=0;p<n;p++){const y=p+g,b=y,v=y+n+1,R=y+n+2,C=y+1;a.push(b,v,C),a.push(v,R,C)}}this.setIndex(a),this.setAttribute("position",new Kt(l,3)),this.setAttribute("normal",new Kt(c,3)),this.setAttribute("uv",new Kt(h,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new qn(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}}class Va extends _e{constructor(t=new th([new xt(0,.5),new xt(-.5,-.5),new xt(.5,-.5)]),e=12){super(),this.type="ShapeGeometry",this.parameters={shapes:t,curveSegments:e};const n=[],i=[],r=[],o=[];let a=0,l=0;if(Array.isArray(t)===!1)c(t);else for(let h=0;h<t.length;h++)c(t[h]),this.addGroup(a,l,h),a+=l,l=0;this.setIndex(n),this.setAttribute("position",new Kt(i,3)),this.setAttribute("normal",new Kt(r,3)),this.setAttribute("uv",new Kt(o,2));function c(h){const u=i.length/3,d=h.extractPoints(e);let f=d.shape;const m=d.holes;Ms.isClockWise(f)===!1&&(f=f.reverse());for(let g=0,p=m.length;g<p;g++){const y=m[g];Ms.isClockWise(y)===!0&&(m[g]=y.reverse())}const _=Ms.triangulateShape(f,m);for(let g=0,p=m.length;g<p;g++){const y=m[g];f=f.concat(y)}for(let g=0,p=f.length;g<p;g++){const y=f[g];i.push(y.x,y.y,0),r.push(0,0,1),o.push(y.x,y.y)}for(let g=0,p=_.length;g<p;g++){const y=_[g],b=y[0]+u,v=y[1]+u,R=y[2]+u;n.push(b,v,R),l+=3}}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}toJSON(){const t=super.toJSON(),e=this.parameters.shapes;return jd(e,t)}static fromJSON(t,e){const n=[];for(let i=0,r=t.shapes.length;i<r;i++){const o=e[t.shapes[i]];n.push(o)}return new Va(n,t.curveSegments)}}function jd(s,t){if(t.shapes=[],Array.isArray(s))for(let e=0,n=s.length;e<n;e++){const i=s[e];t.shapes.push(i.uuid)}else t.shapes.push(s.uuid);return t}class Ha extends _e{constructor(t=1,e=32,n=16,i=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:n,phiStart:i,phiLength:r,thetaStart:o,thetaLength:a},e=Math.max(3,Math.floor(e)),n=Math.max(2,Math.floor(n));const l=Math.min(o+a,Math.PI);let c=0;const h=[],u=new w,d=new w,f=[],m=[],_=[],g=[];for(let p=0;p<=n;p++){const y=[],b=p/n;let v=0;p===0&&o===0?v=.5/e:p===n&&l===Math.PI&&(v=-.5/e);for(let R=0;R<=e;R++){const C=R/e;u.x=-t*Math.cos(i+C*r)*Math.sin(o+b*a),u.y=t*Math.cos(o+b*a),u.z=t*Math.sin(i+C*r)*Math.sin(o+b*a),m.push(u.x,u.y,u.z),d.copy(u).normalize(),_.push(d.x,d.y,d.z),g.push(C+v,1-b),y.push(c++)}h.push(y)}for(let p=0;p<n;p++)for(let y=0;y<e;y++){const b=h[p][y+1],v=h[p][y],R=h[p+1][y],C=h[p+1][y+1];(p!==0||o>0)&&f.push(b,v,C),(p!==n-1||l<Math.PI)&&f.push(v,R,C)}this.setIndex(f),this.setAttribute("position",new Kt(m,3)),this.setAttribute("normal",new Kt(_,3)),this.setAttribute("uv",new Kt(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Ha(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}}class Mn extends _e{constructor(t=1,e=.4,n=12,i=48,r=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:t,tube:e,radialSegments:n,tubularSegments:i,arc:r},n=Math.floor(n),i=Math.floor(i);const o=[],a=[],l=[],c=[],h=new w,u=new w,d=new w;for(let f=0;f<=n;f++)for(let m=0;m<=i;m++){const _=m/i*r,g=f/n*Math.PI*2;u.x=(t+e*Math.cos(g))*Math.cos(_),u.y=(t+e*Math.cos(g))*Math.sin(_),u.z=e*Math.sin(g),a.push(u.x,u.y,u.z),h.x=t*Math.cos(_),h.y=t*Math.sin(_),d.subVectors(u,h).normalize(),l.push(d.x,d.y,d.z),c.push(m/i),c.push(f/n)}for(let f=1;f<=n;f++)for(let m=1;m<=i;m++){const _=(i+1)*f+m-1,g=(i+1)*(f-1)+m-1,p=(i+1)*(f-1)+m,y=(i+1)*f+m;o.push(_,g,y),o.push(g,p,y)}this.setIndex(o),this.setAttribute("position",new Kt(a,3)),this.setAttribute("normal",new Kt(l,3)),this.setAttribute("uv",new Kt(c,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Mn(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc)}}class Te extends mi{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Ot(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Ot(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Fc,this.normalScale=new xt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new nn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}class $d extends mi{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=lu,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}}class Jd extends mi{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}}function lr(s,t){return!s||s.constructor===t?s:typeof t.BYTES_PER_ELEMENT=="number"?new t(s):Array.prototype.slice.call(s)}function Zd(s){return ArrayBuffer.isView(s)&&!(s instanceof DataView)}function Kd(s){function t(i,r){return s[i]-s[r]}const e=s.length,n=new Array(e);for(let i=0;i!==e;++i)n[i]=i;return n.sort(t),n}function Ol(s,t,e){const n=s.length,i=new s.constructor(n);for(let r=0,o=0;o!==n;++r){const a=e[r]*t;for(let l=0;l!==t;++l)i[o++]=s[a+l]}return i}function rh(s,t,e,n){let i=1,r=s[0];for(;r!==void 0&&r[n]===void 0;)r=s[i++];if(r===void 0)return;let o=r[n];if(o!==void 0)if(Array.isArray(o))do o=r[n],o!==void 0&&(t.push(r.time),e.push(...o)),r=s[i++];while(r!==void 0);else if(o.toArray!==void 0)do o=r[n],o!==void 0&&(t.push(r.time),o.toArray(e,e.length)),r=s[i++];while(r!==void 0);else do o=r[n],o!==void 0&&(t.push(r.time),e.push(o)),r=s[i++];while(r!==void 0)}class Br{constructor(t,e,n,i){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){const e=this.parameterPositions;let n=this._cachedIndex,i=e[n],r=e[n-1];t:{e:{let o;n:{i:if(!(t<i)){for(let a=n+2;;){if(i===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=i,i=e[++n],t<i)break e}o=e.length;break n}if(!(t>=r)){const a=e[1];t<a&&(n=2,r=a);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(i=r,r=e[--n-1],t>=r)break e}o=n,n=0;break n}break t}for(;n<o;){const a=n+o>>>1;t<e[a]?o=a:n=a+1}if(i=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,i)}return this.interpolate_(n,r,t,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){const e=this.resultBuffer,n=this.sampleValues,i=this.valueSize,r=t*i;for(let o=0;o!==i;++o)e[o]=n[r+o];return e}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}}class Qd extends Br{constructor(t,e,n,i){super(t,e,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Ni,endingEnd:Ni}}intervalChanged_(t,e,n){const i=this.parameterPositions;let r=t-2,o=t+1,a=i[r],l=i[o];if(a===void 0)switch(this.getSettings_().endingStart){case Fi:r=t,a=2*e-n;break;case Er:r=i.length-2,a=e+i[r]-i[r+1];break;default:r=t,a=n}if(l===void 0)switch(this.getSettings_().endingEnd){case Fi:o=t,l=2*n-e;break;case Er:o=1,l=n+i[1]-i[0];break;default:o=t-1,l=e}const c=(n-e)*.5,h=this.valueSize;this._weightPrev=c/(e-a),this._weightNext=c/(l-n),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(t,e,n,i){const r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,c=l-a,h=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,m=(n-e)/(i-e),_=m*m,g=_*m,p=-d*g+2*d*_-d*m,y=(1+d)*g+(-1.5-2*d)*_+(-.5+d)*m+1,b=(-1-f)*g+(1.5+f)*_+.5*m,v=f*g-f*_;for(let R=0;R!==a;++R)r[R]=p*o[h+R]+y*o[c+R]+b*o[l+R]+v*o[u+R];return r}}class oh extends Br{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){const r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,c=l-a,h=(n-e)/(i-e),u=1-h;for(let d=0;d!==a;++d)r[d]=o[c+d]*u+o[l+d]*h;return r}}class tf extends Br{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t){return this.copySampleValue_(t-1)}}class pn{constructor(t,e,n,i){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=lr(e,this.TimeBufferType),this.values=lr(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(t){const e=t.constructor;let n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:lr(t.times,Array),values:lr(t.values,Array)};const i=t.getInterpolation();i!==t.DefaultInterpolation&&(n.interpolation=i)}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new tf(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new oh(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Qd(this.times,this.values,this.getValueSize(),t)}setInterpolation(t){let e;switch(t){case br:e=this.InterpolantFactoryMethodDiscrete;break;case va:e=this.InterpolantFactoryMethodLinear;break;case Gr:e=this.InterpolantFactoryMethodSmooth;break}if(e===void 0){const n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return console.warn("THREE.KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return br;case this.InterpolantFactoryMethodLinear:return va;case this.InterpolantFactoryMethodSmooth:return Gr}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){const e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]+=t}return this}scale(t){if(t!==1){const e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]*=t}return this}trim(t,e){const n=this.times,i=n.length;let r=0,o=i-1;for(;r!==i&&n[r]<t;)++r;for(;o!==-1&&n[o]>e;)--o;if(++o,r!==0||o!==i){r>=o&&(o=Math.max(o,1),r=o-1);const a=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let t=!0;const e=this.getValueSize();e-Math.floor(e)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),t=!1);const n=this.times,i=this.values,r=n.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),t=!1);let o=null;for(let a=0;a!==r;a++){const l=n[a];if(typeof l=="number"&&isNaN(l)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,a,l),t=!1;break}if(o!==null&&o>l){console.error("THREE.KeyframeTrack: Out of order keys.",this,a,l,o),t=!1;break}o=l}if(i!==void 0&&Zd(i))for(let a=0,l=i.length;a!==l;++a){const c=i[a];if(isNaN(c)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,a,c),t=!1;break}}return t}optimize(){const t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===Gr,r=t.length-1;let o=1;for(let a=1;a<r;++a){let l=!1;const c=t[a],h=t[a+1];if(c!==h&&(a!==1||c!==t[0]))if(i)l=!0;else{const u=a*n,d=u-n,f=u+n;for(let m=0;m!==n;++m){const _=e[u+m];if(_!==e[d+m]||_!==e[f+m]){l=!0;break}}}if(l){if(a!==o){t[o]=t[a];const u=a*n,d=o*n;for(let f=0;f!==n;++f)e[d+f]=e[u+f]}++o}}if(r>0){t[o]=t[r];for(let a=r*n,l=o*n,c=0;c!==n;++c)e[l+c]=e[a+c];++o}return o!==t.length?(this.times=t.slice(0,o),this.values=e.slice(0,o*n)):(this.times=t,this.values=e),this}clone(){const t=this.times.slice(),e=this.values.slice(),n=this.constructor,i=new n(this.name,t,e);return i.createInterpolant=this.createInterpolant,i}}pn.prototype.ValueTypeName="";pn.prototype.TimeBufferType=Float32Array;pn.prototype.ValueBufferType=Float32Array;pn.prototype.DefaultInterpolation=va;class Qi extends pn{constructor(t,e,n){super(t,e,n)}}Qi.prototype.ValueTypeName="bool";Qi.prototype.ValueBufferType=Array;Qi.prototype.DefaultInterpolation=br;Qi.prototype.InterpolantFactoryMethodLinear=void 0;Qi.prototype.InterpolantFactoryMethodSmooth=void 0;class ah extends pn{constructor(t,e,n,i){super(t,e,n,i)}}ah.prototype.ValueTypeName="color";class Pr extends pn{constructor(t,e,n,i){super(t,e,n,i)}}Pr.prototype.ValueTypeName="number";class ef extends Br{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){const r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(n-e)/(i-e);let c=t*a;for(let h=c+a;c!==h;c+=4)Oe.slerpFlat(r,0,o,c-a,o,c,l);return r}}class ts extends pn{constructor(t,e,n,i){super(t,e,n,i)}InterpolantFactoryMethodLinear(t){return new ef(this.times,this.values,this.getValueSize(),t)}}ts.prototype.ValueTypeName="quaternion";ts.prototype.InterpolantFactoryMethodSmooth=void 0;class es extends pn{constructor(t,e,n){super(t,e,n)}}es.prototype.ValueTypeName="string";es.prototype.ValueBufferType=Array;es.prototype.DefaultInterpolation=br;es.prototype.InterpolantFactoryMethodLinear=void 0;es.prototype.InterpolantFactoryMethodSmooth=void 0;class Zi extends pn{constructor(t,e,n,i){super(t,e,n,i)}}Zi.prototype.ValueTypeName="vector";class Ir{constructor(t="",e=-1,n=[],i=Ia){this.name=t,this.tracks=n,this.duration=e,this.blendMode=i,this.uuid=Dn(),this.userData={},this.duration<0&&this.resetDuration()}static parse(t){const e=[],n=t.tracks,i=1/(t.fps||1);for(let o=0,a=n.length;o!==a;++o)e.push(sf(n[o]).scale(i));const r=new this(t.name,t.duration,e,t.blendMode);return r.uuid=t.uuid,r.userData=JSON.parse(t.userData||"{}"),r}static toJSON(t){const e=[],n=t.tracks,i={name:t.name,duration:t.duration,tracks:e,uuid:t.uuid,blendMode:t.blendMode,userData:JSON.stringify(t.userData)};for(let r=0,o=n.length;r!==o;++r)e.push(pn.toJSON(n[r]));return i}static CreateFromMorphTargetSequence(t,e,n,i){const r=e.length,o=[];for(let a=0;a<r;a++){let l=[],c=[];l.push((a+r-1)%r,a,(a+1)%r),c.push(0,1,0);const h=Kd(l);l=Ol(l,1,h),c=Ol(c,1,h),!i&&l[0]===0&&(l.push(r),c.push(c[0])),o.push(new Pr(".morphTargetInfluences["+e[a].name+"]",l,c).scale(1/n))}return new this(t,-1,o)}static findByName(t,e){let n=t;if(!Array.isArray(t)){const i=t;n=i.geometry&&i.geometry.animations||i.animations}for(let i=0;i<n.length;i++)if(n[i].name===e)return n[i];return null}static CreateClipsFromMorphTargetSequences(t,e,n){const i={},r=/^([\w-]*?)([\d]+)$/;for(let a=0,l=t.length;a<l;a++){const c=t[a],h=c.name.match(r);if(h&&h.length>1){const u=h[1];let d=i[u];d||(i[u]=d=[]),d.push(c)}}const o=[];for(const a in i)o.push(this.CreateFromMorphTargetSequence(a,i[a],e,n));return o}static parseAnimation(t,e){if(console.warn("THREE.AnimationClip: parseAnimation() is deprecated and will be removed with r185"),!t)return console.error("THREE.AnimationClip: No animation in JSONLoader data."),null;const n=function(u,d,f,m,_){if(f.length!==0){const g=[],p=[];rh(f,g,p,m),g.length!==0&&_.push(new u(d,g,p))}},i=[],r=t.name||"default",o=t.fps||30,a=t.blendMode;let l=t.length||-1;const c=t.hierarchy||[];for(let u=0;u<c.length;u++){const d=c[u].keys;if(!(!d||d.length===0))if(d[0].morphTargets){const f={};let m;for(m=0;m<d.length;m++)if(d[m].morphTargets)for(let _=0;_<d[m].morphTargets.length;_++)f[d[m].morphTargets[_]]=-1;for(const _ in f){const g=[],p=[];for(let y=0;y!==d[m].morphTargets.length;++y){const b=d[m];g.push(b.time),p.push(b.morphTarget===_?1:0)}i.push(new Pr(".morphTargetInfluence["+_+"]",g,p))}l=f.length*o}else{const f=".bones["+e[u].name+"]";n(Zi,f+".position",d,"pos",i),n(ts,f+".quaternion",d,"rot",i),n(Zi,f+".scale",d,"scl",i)}}return i.length===0?null:new this(r,l,i,a)}resetDuration(){const t=this.tracks;let e=0;for(let n=0,i=t.length;n!==i;++n){const r=this.tracks[n];e=Math.max(e,r.times[r.times.length-1])}return this.duration=e,this}trim(){for(let t=0;t<this.tracks.length;t++)this.tracks[t].trim(0,this.duration);return this}validate(){let t=!0;for(let e=0;e<this.tracks.length;e++)t=t&&this.tracks[e].validate();return t}optimize(){for(let t=0;t<this.tracks.length;t++)this.tracks[t].optimize();return this}clone(){const t=[];for(let n=0;n<this.tracks.length;n++)t.push(this.tracks[n].clone());const e=new this.constructor(this.name,this.duration,t,this.blendMode);return e.userData=JSON.parse(JSON.stringify(this.userData)),e}toJSON(){return this.constructor.toJSON(this)}}function nf(s){switch(s.toLowerCase()){case"scalar":case"double":case"float":case"number":case"integer":return Pr;case"vector":case"vector2":case"vector3":case"vector4":return Zi;case"color":return ah;case"quaternion":return ts;case"bool":case"boolean":return Qi;case"string":return es}throw new Error("THREE.KeyframeTrack: Unsupported typeName: "+s)}function sf(s){if(s.type===void 0)throw new Error("THREE.KeyframeTrack: track type undefined, can not parse");const t=nf(s.type);if(s.times===void 0){const e=[],n=[];rh(s.keys,e,n,"value"),s.times=e,s.values=n}return t.parse!==void 0?t.parse(s):new t(s.name,s.times,s.values,s.interpolation)}class Ga extends Re{constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Ot(t),this.intensity=e}dispose(){}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){const e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,this.groundColor!==void 0&&(e.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(e.object.distance=this.distance),this.angle!==void 0&&(e.object.angle=this.angle),this.decay!==void 0&&(e.object.decay=this.decay),this.penumbra!==void 0&&(e.object.penumbra=this.penumbra),this.shadow!==void 0&&(e.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(e.object.target=this.target.uuid),e}}class rf extends Ga{constructor(t,e,n){super(t,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Re.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Ot(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}}const xo=new Zt,Bl=new w,kl=new w;class lh{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new xt(512,512),this.mapType=Sn,this.map=null,this.mapPass=null,this.matrix=new Zt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Ba,this._frameExtents=new xt(1,1),this._viewportCount=1,this._viewports=[new ne(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){const e=this.camera,n=this.matrix;Bl.setFromMatrixPosition(t.matrixWorld),e.position.copy(Bl),kl.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(kl),e.updateMatrixWorld(),xo.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this._frustum.setFromProjectionMatrix(xo,e.coordinateSystem,e.reversedDepth),e.reversedDepth?n.set(.5,0,0,.5,0,.5,0,.5,0,0,1,0,0,0,0,1):n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(xo)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.autoUpdate=t.autoUpdate,this.needsUpdate=t.needsUpdate,this.normalBias=t.normalBias,this.blurSamples=t.blurSamples,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){const t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}}const zl=new Zt,us=new w,yo=new w;class of extends lh{constructor(){super(new Ke(90,1,.5,500)),this.isPointLightShadow=!0,this._frameExtents=new xt(4,2),this._viewportCount=6,this._viewports=[new ne(2,1,1,1),new ne(0,1,1,1),new ne(3,1,1,1),new ne(1,1,1,1),new ne(3,0,1,1),new ne(1,0,1,1)],this._cubeDirections=[new w(1,0,0),new w(-1,0,0),new w(0,0,1),new w(0,0,-1),new w(0,1,0),new w(0,-1,0)],this._cubeUps=[new w(0,1,0),new w(0,1,0),new w(0,1,0),new w(0,1,0),new w(0,0,1),new w(0,0,-1)]}updateMatrices(t,e=0){const n=this.camera,i=this.matrix,r=t.distance||n.far;r!==n.far&&(n.far=r,n.updateProjectionMatrix()),us.setFromMatrixPosition(t.matrixWorld),n.position.copy(us),yo.copy(n.position),yo.add(this._cubeDirections[e]),n.up.copy(this._cubeUps[e]),n.lookAt(yo),n.updateMatrixWorld(),i.makeTranslation(-us.x,-us.y,-us.z),zl.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse),this._frustum.setFromProjectionMatrix(zl,n.coordinateSystem,n.reversedDepth)}}class Oi extends Ga{constructor(t,e,n=0,i=2){super(t,e),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=i,this.shadow=new of}get power(){return this.intensity*4*Math.PI}set power(t){this.intensity=t/(4*Math.PI)}dispose(){this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.distance=t.distance,this.decay=t.decay,this.shadow=t.shadow.clone(),this}}class ch extends Wc{constructor(t=-1,e=1,n=1,i=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=i,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,i,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,i=(this.top+this.bottom)/2;let r=n-t,o=n+t,a=i+e,l=i-e;if(this.view!==null&&this.view.enabled){const c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=h*this.view.offsetY,l=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}}class af extends lh{constructor(){super(new ch(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class Vl extends Ga{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Re.DEFAULT_UP),this.updateMatrix(),this.target=new Re,this.shadow=new af}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}}class lf extends Ke{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t}}class cf{constructor(t,e,n){this.binding=t,this.valueSize=n;let i,r,o;switch(e){case"quaternion":i=this._slerp,r=this._slerpAdditive,o=this._setAdditiveIdentityQuaternion,this.buffer=new Float64Array(n*6),this._workIndex=5;break;case"string":case"bool":i=this._select,r=this._select,o=this._setAdditiveIdentityOther,this.buffer=new Array(n*5);break;default:i=this._lerp,r=this._lerpAdditive,o=this._setAdditiveIdentityNumeric,this.buffer=new Float64Array(n*5)}this._mixBufferRegion=i,this._mixBufferRegionAdditive=r,this._setIdentity=o,this._origIndex=3,this._addIndex=4,this.cumulativeWeight=0,this.cumulativeWeightAdditive=0,this.useCount=0,this.referenceCount=0}accumulate(t,e){const n=this.buffer,i=this.valueSize,r=t*i+i;let o=this.cumulativeWeight;if(o===0){for(let a=0;a!==i;++a)n[r+a]=n[a];o=e}else{o+=e;const a=e/o;this._mixBufferRegion(n,r,0,a,i)}this.cumulativeWeight=o}accumulateAdditive(t){const e=this.buffer,n=this.valueSize,i=n*this._addIndex;this.cumulativeWeightAdditive===0&&this._setIdentity(),this._mixBufferRegionAdditive(e,i,0,t,n),this.cumulativeWeightAdditive+=t}apply(t){const e=this.valueSize,n=this.buffer,i=t*e+e,r=this.cumulativeWeight,o=this.cumulativeWeightAdditive,a=this.binding;if(this.cumulativeWeight=0,this.cumulativeWeightAdditive=0,r<1){const l=e*this._origIndex;this._mixBufferRegion(n,i,l,1-r,e)}o>0&&this._mixBufferRegionAdditive(n,i,this._addIndex*e,1,e);for(let l=e,c=e+e;l!==c;++l)if(n[l]!==n[l+e]){a.setValue(n,i);break}}saveOriginalState(){const t=this.binding,e=this.buffer,n=this.valueSize,i=n*this._origIndex;t.getValue(e,i);for(let r=n,o=i;r!==o;++r)e[r]=e[i+r%n];this._setIdentity(),this.cumulativeWeight=0,this.cumulativeWeightAdditive=0}restoreOriginalState(){const t=this.valueSize*3;this.binding.setValue(this.buffer,t)}_setAdditiveIdentityNumeric(){const t=this._addIndex*this.valueSize,e=t+this.valueSize;for(let n=t;n<e;n++)this.buffer[n]=0}_setAdditiveIdentityQuaternion(){this._setAdditiveIdentityNumeric(),this.buffer[this._addIndex*this.valueSize+3]=1}_setAdditiveIdentityOther(){const t=this._origIndex*this.valueSize,e=this._addIndex*this.valueSize;for(let n=0;n<this.valueSize;n++)this.buffer[e+n]=this.buffer[t+n]}_select(t,e,n,i,r){if(i>=.5)for(let o=0;o!==r;++o)t[e+o]=t[n+o]}_slerp(t,e,n,i){Oe.slerpFlat(t,e,t,e,t,n,i)}_slerpAdditive(t,e,n,i,r){const o=this._workIndex*r;Oe.multiplyQuaternionsFlat(t,o,t,e,t,n),Oe.slerpFlat(t,e,t,e,t,o,i)}_lerp(t,e,n,i,r){const o=1-i;for(let a=0;a!==r;++a){const l=e+a;t[l]=t[l]*o+t[n+a]*i}}_lerpAdditive(t,e,n,i,r){for(let o=0;o!==r;++o){const a=e+o;t[a]=t[a]+t[n+o]*i}}}const Wa="\\[\\]\\.:\\/",hf=new RegExp("["+Wa+"]","g"),Xa="[^"+Wa+"]",uf="[^"+Wa.replace("\\.","")+"]",df=/((?:WC+[\/:])*)/.source.replace("WC",Xa),ff=/(WCOD+)?/.source.replace("WCOD",uf),pf=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Xa),mf=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Xa),gf=new RegExp("^"+df+ff+pf+mf+"$"),_f=["material","materials","bones","map"];class vf{constructor(t,e,n){const i=n||ie.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,i)}getValue(t,e){this.bind();const n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(t,e)}setValue(t,e){const n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=n.length;i!==r;++i)n[i].setValue(t,e)}bind(){const t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){const t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}}class ie{constructor(t,e,n){this.path=e,this.parsedPath=n||ie.parseTrackName(e),this.node=ie.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new ie.Composite(t,e,n):new ie(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(hf,"")}static parseTrackName(t){const e=gf.exec(t);if(e===null)throw new Error("PropertyBinding: Cannot parse trackName: "+t);const n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){const r=n.nodeName.substring(i+1);_f.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){const n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){const n=function(r){for(let o=0;o<r.length;o++){const a=r[o];if(a.name===e||a.uuid===e)return a;const l=n(a.children);if(l)return l}return null},i=n(t.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){const n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)t[e++]=n[i]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){const n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++]}_setValue_array_setNeedsUpdate(t,e){const n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){const n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node;const e=this.parsedPath,n=e.objectName,i=e.propertyName;let r=e.propertyIndex;if(t||(t=ie.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=e.objectIndex;switch(n){case"materials":if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===c){c=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(c!==void 0){if(t[c]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[c]}}const o=t[i];if(o===void 0){const c=e.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+c+"."+i+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(i==="morphTargetInfluences"){if(!t.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}}ie.Composite=vf;ie.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};ie.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};ie.prototype.GetterByBindingType=[ie.prototype._getValue_direct,ie.prototype._getValue_array,ie.prototype._getValue_arrayElement,ie.prototype._getValue_toArray];ie.prototype.SetterByBindingTypeAndVersioning=[[ie.prototype._setValue_direct,ie.prototype._setValue_direct_setNeedsUpdate,ie.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[ie.prototype._setValue_array,ie.prototype._setValue_array_setNeedsUpdate,ie.prototype._setValue_array_setMatrixWorldNeedsUpdate],[ie.prototype._setValue_arrayElement,ie.prototype._setValue_arrayElement_setNeedsUpdate,ie.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[ie.prototype._setValue_fromArray,ie.prototype._setValue_fromArray_setNeedsUpdate,ie.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];class xf{constructor(t,e,n=null,i=e.blendMode){this._mixer=t,this._clip=e,this._localRoot=n,this.blendMode=i;const r=e.tracks,o=r.length,a=new Array(o),l={endingStart:Ni,endingEnd:Ni};for(let c=0;c!==o;++c){const h=r[c].createInterpolant(null);a[c]=h,h.settings=l}this._interpolantSettings=l,this._interpolants=a,this._propertyBindings=new Array(o),this._cacheIndex=null,this._byClipCacheIndex=null,this._timeScaleInterpolant=null,this._weightInterpolant=null,this.loop=_a,this._loopCount=-1,this._startTime=null,this.time=0,this.timeScale=1,this._effectiveTimeScale=1,this.weight=1,this._effectiveWeight=1,this.repetitions=1/0,this.paused=!1,this.enabled=!0,this.clampWhenFinished=!1,this.zeroSlopeAtStart=!0,this.zeroSlopeAtEnd=!0}play(){return this._mixer._activateAction(this),this}stop(){return this._mixer._deactivateAction(this),this.reset()}reset(){return this.paused=!1,this.enabled=!0,this.time=0,this._loopCount=-1,this._startTime=null,this.stopFading().stopWarping()}isRunning(){return this.enabled&&!this.paused&&this.timeScale!==0&&this._startTime===null&&this._mixer._isActiveAction(this)}isScheduled(){return this._mixer._isActiveAction(this)}startAt(t){return this._startTime=t,this}setLoop(t,e){return this.loop=t,this.repetitions=e,this}setEffectiveWeight(t){return this.weight=t,this._effectiveWeight=this.enabled?t:0,this.stopFading()}getEffectiveWeight(){return this._effectiveWeight}fadeIn(t){return this._scheduleFading(t,0,1)}fadeOut(t){return this._scheduleFading(t,1,0)}crossFadeFrom(t,e,n=!1){if(t.fadeOut(e),this.fadeIn(e),n===!0){const i=this._clip.duration,r=t._clip.duration,o=r/i,a=i/r;t.warp(1,o,e),this.warp(a,1,e)}return this}crossFadeTo(t,e,n=!1){return t.crossFadeFrom(this,e,n)}stopFading(){const t=this._weightInterpolant;return t!==null&&(this._weightInterpolant=null,this._mixer._takeBackControlInterpolant(t)),this}setEffectiveTimeScale(t){return this.timeScale=t,this._effectiveTimeScale=this.paused?0:t,this.stopWarping()}getEffectiveTimeScale(){return this._effectiveTimeScale}setDuration(t){return this.timeScale=this._clip.duration/t,this.stopWarping()}syncWith(t){return this.time=t.time,this.timeScale=t.timeScale,this.stopWarping()}halt(t){return this.warp(this._effectiveTimeScale,0,t)}warp(t,e,n){const i=this._mixer,r=i.time,o=this.timeScale;let a=this._timeScaleInterpolant;a===null&&(a=i._lendControlInterpolant(),this._timeScaleInterpolant=a);const l=a.parameterPositions,c=a.sampleValues;return l[0]=r,l[1]=r+n,c[0]=t/o,c[1]=e/o,this}stopWarping(){const t=this._timeScaleInterpolant;return t!==null&&(this._timeScaleInterpolant=null,this._mixer._takeBackControlInterpolant(t)),this}getMixer(){return this._mixer}getClip(){return this._clip}getRoot(){return this._localRoot||this._mixer._root}_update(t,e,n,i){if(!this.enabled){this._updateWeight(t);return}const r=this._startTime;if(r!==null){const l=(t-r)*n;l<0||n===0?e=0:(this._startTime=null,e=n*l)}e*=this._updateTimeScale(t);const o=this._updateTime(e),a=this._updateWeight(t);if(a>0){const l=this._interpolants,c=this._propertyBindings;switch(this.blendMode){case Nc:for(let h=0,u=l.length;h!==u;++h)l[h].evaluate(o),c[h].accumulateAdditive(a);break;case Ia:default:for(let h=0,u=l.length;h!==u;++h)l[h].evaluate(o),c[h].accumulate(i,a)}}}_updateWeight(t){let e=0;if(this.enabled){e=this.weight;const n=this._weightInterpolant;if(n!==null){const i=n.evaluate(t)[0];e*=i,t>n.parameterPositions[1]&&(this.stopFading(),i===0&&(this.enabled=!1))}}return this._effectiveWeight=e,e}_updateTimeScale(t){let e=0;if(!this.paused){e=this.timeScale;const n=this._timeScaleInterpolant;if(n!==null){const i=n.evaluate(t)[0];e*=i,t>n.parameterPositions[1]&&(this.stopWarping(),e===0?this.paused=!0:this.timeScale=e)}}return this._effectiveTimeScale=e,e}_updateTime(t){const e=this._clip.duration,n=this.loop;let i=this.time+t,r=this._loopCount;const o=n===au;if(t===0)return r===-1?i:o&&(r&1)===1?e-i:i;if(n===Uc){r===-1&&(this._loopCount=0,this._setEndings(!0,!0,!1));t:{if(i>=e)i=e;else if(i<0)i=0;else{this.time=i;break t}this.clampWhenFinished?this.paused=!0:this.enabled=!1,this.time=i,this._mixer.dispatchEvent({type:"finished",action:this,direction:t<0?-1:1})}}else{if(r===-1&&(t>=0?(r=0,this._setEndings(!0,this.repetitions===0,o)):this._setEndings(this.repetitions===0,!0,o)),i>=e||i<0){const a=Math.floor(i/e);i-=e*a,r+=Math.abs(a);const l=this.repetitions-r;if(l<=0)this.clampWhenFinished?this.paused=!0:this.enabled=!1,i=t>0?e:0,this.time=i,this._mixer.dispatchEvent({type:"finished",action:this,direction:t>0?1:-1});else{if(l===1){const c=t<0;this._setEndings(c,!c,o)}else this._setEndings(!1,!1,o);this._loopCount=r,this.time=i,this._mixer.dispatchEvent({type:"loop",action:this,loopDelta:a})}}else this.time=i;if(o&&(r&1)===1)return e-i}return i}_setEndings(t,e,n){const i=this._interpolantSettings;n?(i.endingStart=Fi,i.endingEnd=Fi):(t?i.endingStart=this.zeroSlopeAtStart?Fi:Ni:i.endingStart=Er,e?i.endingEnd=this.zeroSlopeAtEnd?Fi:Ni:i.endingEnd=Er)}_scheduleFading(t,e,n){const i=this._mixer,r=i.time;let o=this._weightInterpolant;o===null&&(o=i._lendControlInterpolant(),this._weightInterpolant=o);const a=o.parameterPositions,l=o.sampleValues;return a[0]=r,l[0]=e,a[1]=r+t,l[1]=n,this}}const yf=new Float32Array(1);class Mf extends pi{constructor(t){super(),this._root=t,this._initMemoryManager(),this._accuIndex=0,this.time=0,this.timeScale=1}_bindAction(t,e){const n=t._localRoot||this._root,i=t._clip.tracks,r=i.length,o=t._propertyBindings,a=t._interpolants,l=n.uuid,c=this._bindingsByRootAndName;let h=c[l];h===void 0&&(h={},c[l]=h);for(let u=0;u!==r;++u){const d=i[u],f=d.name;let m=h[f];if(m!==void 0)++m.referenceCount,o[u]=m;else{if(m=o[u],m!==void 0){m._cacheIndex===null&&(++m.referenceCount,this._addInactiveBinding(m,l,f));continue}const _=e&&e._propertyBindings[u].binding.parsedPath;m=new cf(ie.create(n,f,_),d.ValueTypeName,d.getValueSize()),++m.referenceCount,this._addInactiveBinding(m,l,f),o[u]=m}a[u].resultBuffer=m.buffer}}_activateAction(t){if(!this._isActiveAction(t)){if(t._cacheIndex===null){const n=(t._localRoot||this._root).uuid,i=t._clip.uuid,r=this._actionsByClip[i];this._bindAction(t,r&&r.knownActions[0]),this._addInactiveAction(t,i,n)}const e=t._propertyBindings;for(let n=0,i=e.length;n!==i;++n){const r=e[n];r.useCount++===0&&(this._lendBinding(r),r.saveOriginalState())}this._lendAction(t)}}_deactivateAction(t){if(this._isActiveAction(t)){const e=t._propertyBindings;for(let n=0,i=e.length;n!==i;++n){const r=e[n];--r.useCount===0&&(r.restoreOriginalState(),this._takeBackBinding(r))}this._takeBackAction(t)}}_initMemoryManager(){this._actions=[],this._nActiveActions=0,this._actionsByClip={},this._bindings=[],this._nActiveBindings=0,this._bindingsByRootAndName={},this._controlInterpolants=[],this._nActiveControlInterpolants=0;const t=this;this.stats={actions:{get total(){return t._actions.length},get inUse(){return t._nActiveActions}},bindings:{get total(){return t._bindings.length},get inUse(){return t._nActiveBindings}},controlInterpolants:{get total(){return t._controlInterpolants.length},get inUse(){return t._nActiveControlInterpolants}}}}_isActiveAction(t){const e=t._cacheIndex;return e!==null&&e<this._nActiveActions}_addInactiveAction(t,e,n){const i=this._actions,r=this._actionsByClip;let o=r[e];if(o===void 0)o={knownActions:[t],actionByRoot:{}},t._byClipCacheIndex=0,r[e]=o;else{const a=o.knownActions;t._byClipCacheIndex=a.length,a.push(t)}t._cacheIndex=i.length,i.push(t),o.actionByRoot[n]=t}_removeInactiveAction(t){const e=this._actions,n=e[e.length-1],i=t._cacheIndex;n._cacheIndex=i,e[i]=n,e.pop(),t._cacheIndex=null;const r=t._clip.uuid,o=this._actionsByClip,a=o[r],l=a.knownActions,c=l[l.length-1],h=t._byClipCacheIndex;c._byClipCacheIndex=h,l[h]=c,l.pop(),t._byClipCacheIndex=null;const u=a.actionByRoot,d=(t._localRoot||this._root).uuid;delete u[d],l.length===0&&delete o[r],this._removeInactiveBindingsForAction(t)}_removeInactiveBindingsForAction(t){const e=t._propertyBindings;for(let n=0,i=e.length;n!==i;++n){const r=e[n];--r.referenceCount===0&&this._removeInactiveBinding(r)}}_lendAction(t){const e=this._actions,n=t._cacheIndex,i=this._nActiveActions++,r=e[i];t._cacheIndex=i,e[i]=t,r._cacheIndex=n,e[n]=r}_takeBackAction(t){const e=this._actions,n=t._cacheIndex,i=--this._nActiveActions,r=e[i];t._cacheIndex=i,e[i]=t,r._cacheIndex=n,e[n]=r}_addInactiveBinding(t,e,n){const i=this._bindingsByRootAndName,r=this._bindings;let o=i[e];o===void 0&&(o={},i[e]=o),o[n]=t,t._cacheIndex=r.length,r.push(t)}_removeInactiveBinding(t){const e=this._bindings,n=t.binding,i=n.rootNode.uuid,r=n.path,o=this._bindingsByRootAndName,a=o[i],l=e[e.length-1],c=t._cacheIndex;l._cacheIndex=c,e[c]=l,e.pop(),delete a[r],Object.keys(a).length===0&&delete o[i]}_lendBinding(t){const e=this._bindings,n=t._cacheIndex,i=this._nActiveBindings++,r=e[i];t._cacheIndex=i,e[i]=t,r._cacheIndex=n,e[n]=r}_takeBackBinding(t){const e=this._bindings,n=t._cacheIndex,i=--this._nActiveBindings,r=e[i];t._cacheIndex=i,e[i]=t,r._cacheIndex=n,e[n]=r}_lendControlInterpolant(){const t=this._controlInterpolants,e=this._nActiveControlInterpolants++;let n=t[e];return n===void 0&&(n=new oh(new Float32Array(2),new Float32Array(2),1,yf),n.__cacheIndex=e,t[e]=n),n}_takeBackControlInterpolant(t){const e=this._controlInterpolants,n=t.__cacheIndex,i=--this._nActiveControlInterpolants,r=e[i];t.__cacheIndex=i,e[i]=t,r.__cacheIndex=n,e[n]=r}clipAction(t,e,n){const i=e||this._root,r=i.uuid;let o=typeof t=="string"?Ir.findByName(i,t):t;const a=o!==null?o.uuid:t,l=this._actionsByClip[a];let c=null;if(n===void 0&&(o!==null?n=o.blendMode:n=Ia),l!==void 0){const u=l.actionByRoot[r];if(u!==void 0&&u.blendMode===n)return u;c=l.knownActions[0],o===null&&(o=c._clip)}if(o===null)return null;const h=new xf(this,o,e,n);return this._bindAction(h,c),this._addInactiveAction(h,a,r),h}existingAction(t,e){const n=e||this._root,i=n.uuid,r=typeof t=="string"?Ir.findByName(n,t):t,o=r?r.uuid:t,a=this._actionsByClip[o];return a!==void 0&&a.actionByRoot[i]||null}stopAllAction(){const t=this._actions,e=this._nActiveActions;for(let n=e-1;n>=0;--n)t[n].stop();return this}update(t){t*=this.timeScale;const e=this._actions,n=this._nActiveActions,i=this.time+=t,r=Math.sign(t),o=this._accuIndex^=1;for(let c=0;c!==n;++c)e[c]._update(i,t,r,o);const a=this._bindings,l=this._nActiveBindings;for(let c=0;c!==l;++c)a[c].apply(o);return this}setTime(t){this.time=0;for(let e=0;e<this._actions.length;e++)this._actions[e].time=0;return this.update(t)}getRoot(){return this._root}uncacheClip(t){const e=this._actions,n=t.uuid,i=this._actionsByClip,r=i[n];if(r!==void 0){const o=r.knownActions;for(let a=0,l=o.length;a!==l;++a){const c=o[a];this._deactivateAction(c);const h=c._cacheIndex,u=e[e.length-1];c._cacheIndex=null,c._byClipCacheIndex=null,u._cacheIndex=h,e[h]=u,e.pop(),this._removeInactiveBindingsForAction(c)}delete i[n]}}uncacheRoot(t){const e=t.uuid,n=this._actionsByClip;for(const o in n){const a=n[o].actionByRoot,l=a[e];l!==void 0&&(this._deactivateAction(l),this._removeInactiveAction(l))}const i=this._bindingsByRootAndName,r=i[e];if(r!==void 0)for(const o in r){const a=r[o];a.restoreOriginalState(),this._removeInactiveBinding(a)}}uncacheAction(t,e){const n=this.existingAction(t,e);n!==null&&(this._deactivateAction(n),this._removeInactiveAction(n))}}function Hl(s,t,e,n){const i=Sf(n);switch(e){case Lc:return s*t;case Ic:return s*t/i.components*i.byteLength;case Ca:return s*t/i.components*i.byteLength;case Dc:return s*t*2/i.components*i.byteLength;case La:return s*t*2/i.components*i.byteLength;case Pc:return s*t*3/i.components*i.byteLength;case cn:return s*t*4/i.components*i.byteLength;case Pa:return s*t*4/i.components*i.byteLength;case gr:case _r:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case vr:case xr:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Wo:case qo:return Math.max(s,16)*Math.max(t,8)/4;case Go:case Xo:return Math.max(s,8)*Math.max(t,8)/2;case Yo:case jo:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case $o:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Jo:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Zo:return Math.floor((s+4)/5)*Math.floor((t+3)/4)*16;case Ko:return Math.floor((s+4)/5)*Math.floor((t+4)/5)*16;case Qo:return Math.floor((s+5)/6)*Math.floor((t+4)/5)*16;case ta:return Math.floor((s+5)/6)*Math.floor((t+5)/6)*16;case ea:return Math.floor((s+7)/8)*Math.floor((t+4)/5)*16;case na:return Math.floor((s+7)/8)*Math.floor((t+5)/6)*16;case ia:return Math.floor((s+7)/8)*Math.floor((t+7)/8)*16;case sa:return Math.floor((s+9)/10)*Math.floor((t+4)/5)*16;case ra:return Math.floor((s+9)/10)*Math.floor((t+5)/6)*16;case oa:return Math.floor((s+9)/10)*Math.floor((t+7)/8)*16;case aa:return Math.floor((s+9)/10)*Math.floor((t+9)/10)*16;case la:return Math.floor((s+11)/12)*Math.floor((t+9)/10)*16;case ca:return Math.floor((s+11)/12)*Math.floor((t+11)/12)*16;case ha:case ua:case da:return Math.ceil(s/4)*Math.ceil(t/4)*16;case fa:case pa:return Math.ceil(s/4)*Math.ceil(t/4)*8;case ma:case ga:return Math.ceil(s/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function Sf(s){switch(s){case Sn:case Tc:return{byteLength:1,components:1};case Ss:case Ac:case Us:return{byteLength:2,components:1};case Aa:case Ra:return{byteLength:2,components:4};case hi:case Ta:case xn:return{byteLength:4,components:1};case Rc:case Cc:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${s}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:wa}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=wa);function hh(){let s=null,t=!1,e=null,n=null;function i(r,o){e(r,o),n=s.requestAnimationFrame(i)}return{start:function(){t!==!0&&e!==null&&(n=s.requestAnimationFrame(i),t=!0)},stop:function(){s.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){s=r}}}function bf(s){const t=new WeakMap;function e(a,l){const c=a.array,h=a.usage,u=c.byteLength,d=s.createBuffer();s.bindBuffer(l,d),s.bufferData(l,c,h),a.onUploadCallback();let f;if(c instanceof Float32Array)f=s.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)f=s.HALF_FLOAT;else if(c instanceof Uint16Array)a.isFloat16BufferAttribute?f=s.HALF_FLOAT:f=s.UNSIGNED_SHORT;else if(c instanceof Int16Array)f=s.SHORT;else if(c instanceof Uint32Array)f=s.UNSIGNED_INT;else if(c instanceof Int32Array)f=s.INT;else if(c instanceof Int8Array)f=s.BYTE;else if(c instanceof Uint8Array)f=s.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)f=s.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:f,bytesPerElement:c.BYTES_PER_ELEMENT,version:a.version,size:u}}function n(a,l,c){const h=l.array,u=l.updateRanges;if(s.bindBuffer(c,a),u.length===0)s.bufferSubData(c,0,h);else{u.sort((f,m)=>f.start-m.start);let d=0;for(let f=1;f<u.length;f++){const m=u[d],_=u[f];_.start<=m.start+m.count+1?m.count=Math.max(m.count,_.start+_.count-m.start):(++d,u[d]=_)}u.length=d+1;for(let f=0,m=u.length;f<m;f++){const _=u[f];s.bufferSubData(c,_.start*h.BYTES_PER_ELEMENT,h,_.start,_.count)}l.clearUpdateRanges()}l.onUploadCallback()}function i(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);const l=t.get(a);l&&(s.deleteBuffer(l.buffer),t.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){const h=t.get(a);(!h||h.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}const c=t.get(a);if(c===void 0)t.set(a,e(a,l));else if(c.version<a.version){if(c.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,a,l),c.version=a.version}}return{get:i,remove:r,update:o}}var Ef=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,wf=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Tf=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Af=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Rf=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Cf=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Lf=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,Pf=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,If=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,Df=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Uf=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Nf=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Ff=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,Of=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,Bf=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,kf=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,zf=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Vf=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Hf=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Gf=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,Wf=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,Xf=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,qf=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,Yf=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,jf=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,$f=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,Jf=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Zf=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Kf=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Qf=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,tp="gl_FragColor = linearToOutputTexel( gl_FragColor );",ep=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,np=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,ip=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,sp=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,rp=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,op=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,ap=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,lp=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,cp=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,hp=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,up=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,dp=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,fp=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,pp=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,mp=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,gp=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,_p=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,vp=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,xp=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,yp=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Mp=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Sp=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,bp=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,Ep=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,wp=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Tp=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Ap=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Rp=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Cp=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Lp=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Pp=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Ip=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,Dp=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Up=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Np=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Fp=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Op=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Bp=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,kp=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,zp=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Vp=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Hp=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Gp=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Wp=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Xp=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,qp=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Yp=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,jp=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,$p=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Jp=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Zp=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Kp=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,Qp=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,tm=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,em=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,nm=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,im=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,sm=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,rm=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		float depth = unpackRGBAToDepth( texture2D( depths, uv ) );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			return step( depth, compare );
		#else
			return step( compare, depth );
		#endif
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow( sampler2D shadow, vec2 uv, float compare ) {
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			float hard_shadow = step( distribution.x, compare );
		#else
			float hard_shadow = step( compare, distribution.x );
		#endif
		if ( hard_shadow != 1.0 ) {
			float distance = compare - distribution.x;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,om=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,am=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,lm=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,cm=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,hm=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,um=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,dm=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,fm=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,pm=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,mm=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,gm=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,_m=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,vm=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,xm=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,ym=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Mm=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Sm=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const bm=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Em=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,wm=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Tm=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Am=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Rm=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Cm=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Lm=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Pm=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Im=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,Dm=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Um=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Nm=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Fm=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Om=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Bm=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,km=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,zm=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Vm=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Hm=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Gm=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Wm=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Xm=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,qm=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ym=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,jm=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,$m=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Jm=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Zm=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Km=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Qm=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,t0=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,e0=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,n0=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Gt={alphahash_fragment:Ef,alphahash_pars_fragment:wf,alphamap_fragment:Tf,alphamap_pars_fragment:Af,alphatest_fragment:Rf,alphatest_pars_fragment:Cf,aomap_fragment:Lf,aomap_pars_fragment:Pf,batching_pars_vertex:If,batching_vertex:Df,begin_vertex:Uf,beginnormal_vertex:Nf,bsdfs:Ff,iridescence_fragment:Of,bumpmap_pars_fragment:Bf,clipping_planes_fragment:kf,clipping_planes_pars_fragment:zf,clipping_planes_pars_vertex:Vf,clipping_planes_vertex:Hf,color_fragment:Gf,color_pars_fragment:Wf,color_pars_vertex:Xf,color_vertex:qf,common:Yf,cube_uv_reflection_fragment:jf,defaultnormal_vertex:$f,displacementmap_pars_vertex:Jf,displacementmap_vertex:Zf,emissivemap_fragment:Kf,emissivemap_pars_fragment:Qf,colorspace_fragment:tp,colorspace_pars_fragment:ep,envmap_fragment:np,envmap_common_pars_fragment:ip,envmap_pars_fragment:sp,envmap_pars_vertex:rp,envmap_physical_pars_fragment:gp,envmap_vertex:op,fog_vertex:ap,fog_pars_vertex:lp,fog_fragment:cp,fog_pars_fragment:hp,gradientmap_pars_fragment:up,lightmap_pars_fragment:dp,lights_lambert_fragment:fp,lights_lambert_pars_fragment:pp,lights_pars_begin:mp,lights_toon_fragment:_p,lights_toon_pars_fragment:vp,lights_phong_fragment:xp,lights_phong_pars_fragment:yp,lights_physical_fragment:Mp,lights_physical_pars_fragment:Sp,lights_fragment_begin:bp,lights_fragment_maps:Ep,lights_fragment_end:wp,logdepthbuf_fragment:Tp,logdepthbuf_pars_fragment:Ap,logdepthbuf_pars_vertex:Rp,logdepthbuf_vertex:Cp,map_fragment:Lp,map_pars_fragment:Pp,map_particle_fragment:Ip,map_particle_pars_fragment:Dp,metalnessmap_fragment:Up,metalnessmap_pars_fragment:Np,morphinstance_vertex:Fp,morphcolor_vertex:Op,morphnormal_vertex:Bp,morphtarget_pars_vertex:kp,morphtarget_vertex:zp,normal_fragment_begin:Vp,normal_fragment_maps:Hp,normal_pars_fragment:Gp,normal_pars_vertex:Wp,normal_vertex:Xp,normalmap_pars_fragment:qp,clearcoat_normal_fragment_begin:Yp,clearcoat_normal_fragment_maps:jp,clearcoat_pars_fragment:$p,iridescence_pars_fragment:Jp,opaque_fragment:Zp,packing:Kp,premultiplied_alpha_fragment:Qp,project_vertex:tm,dithering_fragment:em,dithering_pars_fragment:nm,roughnessmap_fragment:im,roughnessmap_pars_fragment:sm,shadowmap_pars_fragment:rm,shadowmap_pars_vertex:om,shadowmap_vertex:am,shadowmask_pars_fragment:lm,skinbase_vertex:cm,skinning_pars_vertex:hm,skinning_vertex:um,skinnormal_vertex:dm,specularmap_fragment:fm,specularmap_pars_fragment:pm,tonemapping_fragment:mm,tonemapping_pars_fragment:gm,transmission_fragment:_m,transmission_pars_fragment:vm,uv_pars_fragment:xm,uv_pars_vertex:ym,uv_vertex:Mm,worldpos_vertex:Sm,background_vert:bm,background_frag:Em,backgroundCube_vert:wm,backgroundCube_frag:Tm,cube_vert:Am,cube_frag:Rm,depth_vert:Cm,depth_frag:Lm,distanceRGBA_vert:Pm,distanceRGBA_frag:Im,equirect_vert:Dm,equirect_frag:Um,linedashed_vert:Nm,linedashed_frag:Fm,meshbasic_vert:Om,meshbasic_frag:Bm,meshlambert_vert:km,meshlambert_frag:zm,meshmatcap_vert:Vm,meshmatcap_frag:Hm,meshnormal_vert:Gm,meshnormal_frag:Wm,meshphong_vert:Xm,meshphong_frag:qm,meshphysical_vert:Ym,meshphysical_frag:jm,meshtoon_vert:$m,meshtoon_frag:Jm,points_vert:Zm,points_frag:Km,shadow_vert:Qm,shadow_frag:t0,sprite_vert:e0,sprite_frag:n0},ft={common:{diffuse:{value:new Ot(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Vt},alphaMap:{value:null},alphaMapTransform:{value:new Vt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Vt}},envmap:{envMap:{value:null},envMapRotation:{value:new Vt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Vt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Vt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Vt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Vt},normalScale:{value:new xt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Vt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Vt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Vt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Vt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ot(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Ot(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Vt},alphaTest:{value:0},uvTransform:{value:new Vt}},sprite:{diffuse:{value:new Ot(16777215)},opacity:{value:1},center:{value:new xt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Vt},alphaMap:{value:null},alphaMapTransform:{value:new Vt},alphaTest:{value:0}}},_n={basic:{uniforms:We([ft.common,ft.specularmap,ft.envmap,ft.aomap,ft.lightmap,ft.fog]),vertexShader:Gt.meshbasic_vert,fragmentShader:Gt.meshbasic_frag},lambert:{uniforms:We([ft.common,ft.specularmap,ft.envmap,ft.aomap,ft.lightmap,ft.emissivemap,ft.bumpmap,ft.normalmap,ft.displacementmap,ft.fog,ft.lights,{emissive:{value:new Ot(0)}}]),vertexShader:Gt.meshlambert_vert,fragmentShader:Gt.meshlambert_frag},phong:{uniforms:We([ft.common,ft.specularmap,ft.envmap,ft.aomap,ft.lightmap,ft.emissivemap,ft.bumpmap,ft.normalmap,ft.displacementmap,ft.fog,ft.lights,{emissive:{value:new Ot(0)},specular:{value:new Ot(1118481)},shininess:{value:30}}]),vertexShader:Gt.meshphong_vert,fragmentShader:Gt.meshphong_frag},standard:{uniforms:We([ft.common,ft.envmap,ft.aomap,ft.lightmap,ft.emissivemap,ft.bumpmap,ft.normalmap,ft.displacementmap,ft.roughnessmap,ft.metalnessmap,ft.fog,ft.lights,{emissive:{value:new Ot(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Gt.meshphysical_vert,fragmentShader:Gt.meshphysical_frag},toon:{uniforms:We([ft.common,ft.aomap,ft.lightmap,ft.emissivemap,ft.bumpmap,ft.normalmap,ft.displacementmap,ft.gradientmap,ft.fog,ft.lights,{emissive:{value:new Ot(0)}}]),vertexShader:Gt.meshtoon_vert,fragmentShader:Gt.meshtoon_frag},matcap:{uniforms:We([ft.common,ft.bumpmap,ft.normalmap,ft.displacementmap,ft.fog,{matcap:{value:null}}]),vertexShader:Gt.meshmatcap_vert,fragmentShader:Gt.meshmatcap_frag},points:{uniforms:We([ft.points,ft.fog]),vertexShader:Gt.points_vert,fragmentShader:Gt.points_frag},dashed:{uniforms:We([ft.common,ft.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Gt.linedashed_vert,fragmentShader:Gt.linedashed_frag},depth:{uniforms:We([ft.common,ft.displacementmap]),vertexShader:Gt.depth_vert,fragmentShader:Gt.depth_frag},normal:{uniforms:We([ft.common,ft.bumpmap,ft.normalmap,ft.displacementmap,{opacity:{value:1}}]),vertexShader:Gt.meshnormal_vert,fragmentShader:Gt.meshnormal_frag},sprite:{uniforms:We([ft.sprite,ft.fog]),vertexShader:Gt.sprite_vert,fragmentShader:Gt.sprite_frag},background:{uniforms:{uvTransform:{value:new Vt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Gt.background_vert,fragmentShader:Gt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Vt}},vertexShader:Gt.backgroundCube_vert,fragmentShader:Gt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Gt.cube_vert,fragmentShader:Gt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Gt.equirect_vert,fragmentShader:Gt.equirect_frag},distanceRGBA:{uniforms:We([ft.common,ft.displacementmap,{referencePosition:{value:new w},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Gt.distanceRGBA_vert,fragmentShader:Gt.distanceRGBA_frag},shadow:{uniforms:We([ft.lights,ft.fog,{color:{value:new Ot(0)},opacity:{value:1}}]),vertexShader:Gt.shadow_vert,fragmentShader:Gt.shadow_frag}};_n.physical={uniforms:We([_n.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Vt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Vt},clearcoatNormalScale:{value:new xt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Vt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Vt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Vt},sheen:{value:0},sheenColor:{value:new Ot(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Vt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Vt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Vt},transmissionSamplerSize:{value:new xt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Vt},attenuationDistance:{value:0},attenuationColor:{value:new Ot(0)},specularColor:{value:new Ot(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Vt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Vt},anisotropyVector:{value:new xt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Vt}}]),vertexShader:Gt.meshphysical_vert,fragmentShader:Gt.meshphysical_frag};const cr={r:0,b:0,g:0},ei=new nn,i0=new Zt;function s0(s,t,e,n,i,r,o){const a=new Ot(0);let l=r===!0?0:1,c,h,u=null,d=0,f=null;function m(b){let v=b.isScene===!0?b.background:null;return v&&v.isTexture&&(v=(b.backgroundBlurriness>0?e:t).get(v)),v}function _(b){let v=!1;const R=m(b);R===null?p(a,l):R&&R.isColor&&(p(R,1),v=!0);const C=s.xr.getEnvironmentBlendMode();C==="additive"?n.buffers.color.setClear(0,0,0,1,o):C==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,o),(s.autoClear||v)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),s.clear(s.autoClearColor,s.autoClearDepth,s.autoClearStencil))}function g(b,v){const R=m(v);R&&(R.isCubeTexture||R.mapping===Ur)?(h===void 0&&(h=new at(new Wt(1,1,1),new bn({name:"BackgroundCubeMaterial",uniforms:$i(_n.backgroundCube.uniforms),vertexShader:_n.backgroundCube.vertexShader,fragmentShader:_n.backgroundCube.fragmentShader,side:Xe,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(C,I,L){this.matrixWorld.copyPosition(L.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(h)),ei.copy(v.backgroundRotation),ei.x*=-1,ei.y*=-1,ei.z*=-1,R.isCubeTexture&&R.isRenderTargetTexture===!1&&(ei.y*=-1,ei.z*=-1),h.material.uniforms.envMap.value=R,h.material.uniforms.flipEnvMap.value=R.isCubeTexture&&R.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=v.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(i0.makeRotationFromEuler(ei)),h.material.toneMapped=te.getTransfer(R.colorSpace)!==oe,(u!==R||d!==R.version||f!==s.toneMapping)&&(h.material.needsUpdate=!0,u=R,d=R.version,f=s.toneMapping),h.layers.enableAll(),b.unshift(h,h.geometry,h.material,0,0,null)):R&&R.isTexture&&(c===void 0&&(c=new at(new fi(2,2),new bn({name:"BackgroundMaterial",uniforms:$i(_n.background.uniforms),vertexShader:_n.background.vertexShader,fragmentShader:_n.background.fragmentShader,side:Yn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(c)),c.material.uniforms.t2D.value=R,c.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,c.material.toneMapped=te.getTransfer(R.colorSpace)!==oe,R.matrixAutoUpdate===!0&&R.updateMatrix(),c.material.uniforms.uvTransform.value.copy(R.matrix),(u!==R||d!==R.version||f!==s.toneMapping)&&(c.material.needsUpdate=!0,u=R,d=R.version,f=s.toneMapping),c.layers.enableAll(),b.unshift(c,c.geometry,c.material,0,0,null))}function p(b,v){b.getRGB(cr,Gc(s)),n.buffers.color.setClear(cr.r,cr.g,cr.b,v,o)}function y(){h!==void 0&&(h.geometry.dispose(),h.material.dispose(),h=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return a},setClearColor:function(b,v=1){a.set(b),l=v,p(a,l)},getClearAlpha:function(){return l},setClearAlpha:function(b){l=b,p(a,l)},render:_,addToRenderList:g,dispose:y}}function r0(s,t){const e=s.getParameter(s.MAX_VERTEX_ATTRIBS),n={},i=d(null);let r=i,o=!1;function a(M,D,F,X,Q){let $=!1;const tt=u(X,F,D);r!==tt&&(r=tt,c(r.object)),$=f(M,X,F,Q),$&&m(M,X,F,Q),Q!==null&&t.update(Q,s.ELEMENT_ARRAY_BUFFER),($||o)&&(o=!1,v(M,D,F,X),Q!==null&&s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,t.get(Q).buffer))}function l(){return s.createVertexArray()}function c(M){return s.bindVertexArray(M)}function h(M){return s.deleteVertexArray(M)}function u(M,D,F){const X=F.wireframe===!0;let Q=n[M.id];Q===void 0&&(Q={},n[M.id]=Q);let $=Q[D.id];$===void 0&&($={},Q[D.id]=$);let tt=$[X];return tt===void 0&&(tt=d(l()),$[X]=tt),tt}function d(M){const D=[],F=[],X=[];for(let Q=0;Q<e;Q++)D[Q]=0,F[Q]=0,X[Q]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:D,enabledAttributes:F,attributeDivisors:X,object:M,attributes:{},index:null}}function f(M,D,F,X){const Q=r.attributes,$=D.attributes;let tt=0;const st=F.getAttributes();for(const j in st)if(st[j].location>=0){const gt=Q[j];let wt=$[j];if(wt===void 0&&(j==="instanceMatrix"&&M.instanceMatrix&&(wt=M.instanceMatrix),j==="instanceColor"&&M.instanceColor&&(wt=M.instanceColor)),gt===void 0||gt.attribute!==wt||wt&&gt.data!==wt.data)return!0;tt++}return r.attributesNum!==tt||r.index!==X}function m(M,D,F,X){const Q={},$=D.attributes;let tt=0;const st=F.getAttributes();for(const j in st)if(st[j].location>=0){let gt=$[j];gt===void 0&&(j==="instanceMatrix"&&M.instanceMatrix&&(gt=M.instanceMatrix),j==="instanceColor"&&M.instanceColor&&(gt=M.instanceColor));const wt={};wt.attribute=gt,gt&&gt.data&&(wt.data=gt.data),Q[j]=wt,tt++}r.attributes=Q,r.attributesNum=tt,r.index=X}function _(){const M=r.newAttributes;for(let D=0,F=M.length;D<F;D++)M[D]=0}function g(M){p(M,0)}function p(M,D){const F=r.newAttributes,X=r.enabledAttributes,Q=r.attributeDivisors;F[M]=1,X[M]===0&&(s.enableVertexAttribArray(M),X[M]=1),Q[M]!==D&&(s.vertexAttribDivisor(M,D),Q[M]=D)}function y(){const M=r.newAttributes,D=r.enabledAttributes;for(let F=0,X=D.length;F<X;F++)D[F]!==M[F]&&(s.disableVertexAttribArray(F),D[F]=0)}function b(M,D,F,X,Q,$,tt){tt===!0?s.vertexAttribIPointer(M,D,F,Q,$):s.vertexAttribPointer(M,D,F,X,Q,$)}function v(M,D,F,X){_();const Q=X.attributes,$=F.getAttributes(),tt=D.defaultAttributeValues;for(const st in $){const j=$[st];if(j.location>=0){let dt=Q[st];if(dt===void 0&&(st==="instanceMatrix"&&M.instanceMatrix&&(dt=M.instanceMatrix),st==="instanceColor"&&M.instanceColor&&(dt=M.instanceColor)),dt!==void 0){const gt=dt.normalized,wt=dt.itemSize,Ht=t.get(dt);if(Ht===void 0)continue;const se=Ht.buffer,ae=Ht.type,qt=Ht.bytesPerElement,et=ae===s.INT||ae===s.UNSIGNED_INT||dt.gpuType===Ta;if(dt.isInterleavedBufferAttribute){const rt=dt.data,_t=rt.stride,It=dt.offset;if(rt.isInstancedInterleavedBuffer){for(let At=0;At<j.locationSize;At++)p(j.location+At,rt.meshPerAttribute);M.isInstancedMesh!==!0&&X._maxInstanceCount===void 0&&(X._maxInstanceCount=rt.meshPerAttribute*rt.count)}else for(let At=0;At<j.locationSize;At++)g(j.location+At);s.bindBuffer(s.ARRAY_BUFFER,se);for(let At=0;At<j.locationSize;At++)b(j.location+At,wt/j.locationSize,ae,gt,_t*qt,(It+wt/j.locationSize*At)*qt,et)}else{if(dt.isInstancedBufferAttribute){for(let rt=0;rt<j.locationSize;rt++)p(j.location+rt,dt.meshPerAttribute);M.isInstancedMesh!==!0&&X._maxInstanceCount===void 0&&(X._maxInstanceCount=dt.meshPerAttribute*dt.count)}else for(let rt=0;rt<j.locationSize;rt++)g(j.location+rt);s.bindBuffer(s.ARRAY_BUFFER,se);for(let rt=0;rt<j.locationSize;rt++)b(j.location+rt,wt/j.locationSize,ae,gt,wt*qt,wt/j.locationSize*rt*qt,et)}}else if(tt!==void 0){const gt=tt[st];if(gt!==void 0)switch(gt.length){case 2:s.vertexAttrib2fv(j.location,gt);break;case 3:s.vertexAttrib3fv(j.location,gt);break;case 4:s.vertexAttrib4fv(j.location,gt);break;default:s.vertexAttrib1fv(j.location,gt)}}}}y()}function R(){L();for(const M in n){const D=n[M];for(const F in D){const X=D[F];for(const Q in X)h(X[Q].object),delete X[Q];delete D[F]}delete n[M]}}function C(M){if(n[M.id]===void 0)return;const D=n[M.id];for(const F in D){const X=D[F];for(const Q in X)h(X[Q].object),delete X[Q];delete D[F]}delete n[M.id]}function I(M){for(const D in n){const F=n[D];if(F[M.id]===void 0)continue;const X=F[M.id];for(const Q in X)h(X[Q].object),delete X[Q];delete F[M.id]}}function L(){E(),o=!0,r!==i&&(r=i,c(r.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:a,reset:L,resetDefaultState:E,dispose:R,releaseStatesOfGeometry:C,releaseStatesOfProgram:I,initAttributes:_,enableAttribute:g,disableUnusedAttributes:y}}function o0(s,t,e){let n;function i(c){n=c}function r(c,h){s.drawArrays(n,c,h),e.update(h,n,1)}function o(c,h,u){u!==0&&(s.drawArraysInstanced(n,c,h,u),e.update(h,n,u))}function a(c,h,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,c,0,h,0,u);let f=0;for(let m=0;m<u;m++)f+=h[m];e.update(f,n,1)}function l(c,h,u,d){if(u===0)return;const f=t.get("WEBGL_multi_draw");if(f===null)for(let m=0;m<c.length;m++)o(c[m],h[m],d[m]);else{f.multiDrawArraysInstancedWEBGL(n,c,0,h,0,d,0,u);let m=0;for(let _=0;_<u;_++)m+=h[_]*d[_];e.update(m,n,1)}}this.setMode=i,this.render=r,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=l}function a0(s,t,e,n){let i;function r(){if(i!==void 0)return i;if(t.has("EXT_texture_filter_anisotropic")===!0){const I=t.get("EXT_texture_filter_anisotropic");i=s.getParameter(I.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(I){return!(I!==cn&&n.convert(I)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(I){const L=I===Us&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(I!==Sn&&n.convert(I)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_TYPE)&&I!==xn&&!L)}function l(I){if(I==="highp"){if(s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.HIGH_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.HIGH_FLOAT).precision>0)return"highp";I="mediump"}return I==="mediump"&&s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.MEDIUM_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp";const h=l(c);h!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);const u=e.logarithmicDepthBuffer===!0,d=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),f=s.getParameter(s.MAX_TEXTURE_IMAGE_UNITS),m=s.getParameter(s.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=s.getParameter(s.MAX_TEXTURE_SIZE),g=s.getParameter(s.MAX_CUBE_MAP_TEXTURE_SIZE),p=s.getParameter(s.MAX_VERTEX_ATTRIBS),y=s.getParameter(s.MAX_VERTEX_UNIFORM_VECTORS),b=s.getParameter(s.MAX_VARYING_VECTORS),v=s.getParameter(s.MAX_FRAGMENT_UNIFORM_VECTORS),R=m>0,C=s.getParameter(s.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:u,reversedDepthBuffer:d,maxTextures:f,maxVertexTextures:m,maxTextureSize:_,maxCubemapSize:g,maxAttributes:p,maxVertexUniforms:y,maxVaryings:b,maxFragmentUniforms:v,vertexTextures:R,maxSamples:C}}function l0(s){const t=this;let e=null,n=0,i=!1,r=!1;const o=new si,a=new Vt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(u,d){const f=u.length!==0||d||n!==0||i;return i=d,n=u.length,f},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,d){e=h(u,d,0)},this.setState=function(u,d,f){const m=u.clippingPlanes,_=u.clipIntersection,g=u.clipShadows,p=s.get(u);if(!i||m===null||m.length===0||r&&!g)r?h(null):c();else{const y=r?0:n,b=y*4;let v=p.clippingState||null;l.value=v,v=h(m,d,b,f);for(let R=0;R!==b;++R)v[R]=e[R];p.clippingState=v,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=y}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(u,d,f,m){const _=u!==null?u.length:0;let g=null;if(_!==0){if(g=l.value,m!==!0||g===null){const p=f+_*4,y=d.matrixWorldInverse;a.getNormalMatrix(y),(g===null||g.length<p)&&(g=new Float32Array(p));for(let b=0,v=f;b!==_;++b,v+=4)o.copy(u[b]).applyMatrix4(y,a),o.normal.toArray(g,v),g[v+3]=o.constant}l.value=g,l.needsUpdate=!0}return t.numPlanes=_,t.numIntersection=0,g}}function c0(s){let t=new WeakMap;function e(o,a){return a===zo?o.mapping=qi:a===Vo&&(o.mapping=Yi),o}function n(o){if(o&&o.isTexture){const a=o.mapping;if(a===zo||a===Vo)if(t.has(o)){const l=t.get(o).texture;return e(l,o.mapping)}else{const l=o.image;if(l&&l.height>0){const c=new sd(l.height);return c.fromEquirectangularTexture(s,o),t.set(o,c),o.addEventListener("dispose",i),e(c.texture,o.mapping)}else return null}}return o}function i(o){const a=o.target;a.removeEventListener("dispose",i);const l=t.get(a);l!==void 0&&(t.delete(a),l.dispose())}function r(){t=new WeakMap}return{get:n,dispose:r}}const Bi=4,Gl=[.125,.215,.35,.446,.526,.582],ai=20,Mo=new ch,Wl=new Ot;let So=null,bo=0,Eo=0,wo=!1;const ri=(1+Math.sqrt(5))/2,Ii=1/ri,Xl=[new w(-ri,Ii,0),new w(ri,Ii,0),new w(-Ii,0,ri),new w(Ii,0,ri),new w(0,ri,-Ii),new w(0,ri,Ii),new w(-1,1,-1),new w(1,1,-1),new w(-1,1,1),new w(1,1,1)],h0=new w;class ql{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,n=.1,i=100,r={}){const{size:o=256,position:a=h0}=r;So=this._renderer.getRenderTarget(),bo=this._renderer.getActiveCubeFace(),Eo=this._renderer.getActiveMipmapLevel(),wo=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(o);const l=this._allocateTargets();return l.depthBuffer=!0,this._sceneToCubeUV(t,n,i,l,a),e>0&&this._blur(l,0,0,e),this._applyPMREM(l),this._cleanup(l),l}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=$l(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=jl(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(So,bo,Eo),this._renderer.xr.enabled=wo,t.scissorTest=!1,hr(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===qi||t.mapping===Yi?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),So=this._renderer.getRenderTarget(),bo=this._renderer.getActiveCubeFace(),Eo=this._renderer.getActiveMipmapLevel(),wo=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const n=e||this._allocateTargets();return this._textureToCubeUV(t,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){const t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,n={magFilter:vn,minFilter:vn,generateMipmaps:!1,type:Us,format:cn,colorSpace:ji,depthBuffer:!1},i=Yl(t,e,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Yl(t,e,n);const{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=u0(r)),this._blurMaterial=d0(r,t,e)}return i}_compileMaterial(t){const e=new at(this._lodPlanes[0],t);this._renderer.compile(e,Mo)}_sceneToCubeUV(t,e,n,i,r){const l=new Ke(90,1,e,n),c=[1,-1,1,1,1,1],h=[1,1,1,-1,-1,-1],u=this._renderer,d=u.autoClear,f=u.toneMapping;u.getClearColor(Wl),u.toneMapping=Xn,u.autoClear=!1,u.state.buffers.depth.getReversed()&&(u.setRenderTarget(i),u.clearDepth(),u.setRenderTarget(null));const _=new ge({name:"PMREM.Background",side:Xe,depthWrite:!1,depthTest:!1}),g=new at(new Wt,_);let p=!1;const y=t.background;y?y.isColor&&(_.color.copy(y),t.background=null,p=!0):(_.color.copy(Wl),p=!0);for(let b=0;b<6;b++){const v=b%3;v===0?(l.up.set(0,c[b],0),l.position.set(r.x,r.y,r.z),l.lookAt(r.x+h[b],r.y,r.z)):v===1?(l.up.set(0,0,c[b]),l.position.set(r.x,r.y,r.z),l.lookAt(r.x,r.y+h[b],r.z)):(l.up.set(0,c[b],0),l.position.set(r.x,r.y,r.z),l.lookAt(r.x,r.y,r.z+h[b]));const R=this._cubeSize;hr(i,v*R,b>2?R:0,R,R),u.setRenderTarget(i),p&&u.render(g,l),u.render(t,l)}g.geometry.dispose(),g.material.dispose(),u.toneMapping=f,u.autoClear=d,t.background=y}_textureToCubeUV(t,e){const n=this._renderer,i=t.mapping===qi||t.mapping===Yi;i?(this._cubemapMaterial===null&&(this._cubemapMaterial=$l()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=jl());const r=i?this._cubemapMaterial:this._equirectMaterial,o=new at(this._lodPlanes[0],r),a=r.uniforms;a.envMap.value=t;const l=this._cubeSize;hr(e,0,0,3*l,2*l),n.setRenderTarget(e),n.render(o,Mo)}_applyPMREM(t){const e=this._renderer,n=e.autoClear;e.autoClear=!1;const i=this._lodPlanes.length;for(let r=1;r<i;r++){const o=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),a=Xl[(i-r-1)%Xl.length];this._blur(t,r-1,r,o,a)}e.autoClear=n}_blur(t,e,n,i,r){const o=this._pingPongRenderTarget;this._halfBlur(t,o,e,n,i,"latitudinal",r),this._halfBlur(o,t,n,n,i,"longitudinal",r)}_halfBlur(t,e,n,i,r,o,a){const l=this._renderer,c=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const h=3,u=new at(this._lodPlanes[i],c),d=c.uniforms,f=this._sizeLods[n]-1,m=isFinite(r)?Math.PI/(2*f):2*Math.PI/(2*ai-1),_=r/m,g=isFinite(r)?1+Math.floor(h*_):ai;g>ai&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${g} samples when the maximum is set to ${ai}`);const p=[];let y=0;for(let I=0;I<ai;++I){const L=I/_,E=Math.exp(-L*L/2);p.push(E),I===0?y+=E:I<g&&(y+=2*E)}for(let I=0;I<p.length;I++)p[I]=p[I]/y;d.envMap.value=t.texture,d.samples.value=g,d.weights.value=p,d.latitudinal.value=o==="latitudinal",a&&(d.poleAxis.value=a);const{_lodMax:b}=this;d.dTheta.value=m,d.mipInt.value=b-n;const v=this._sizeLods[i],R=3*v*(i>b-Bi?i-b+Bi:0),C=4*(this._cubeSize-v);hr(e,R,C,3*v,2*v),l.setRenderTarget(e),l.render(u,Mo)}}function u0(s){const t=[],e=[],n=[];let i=s;const r=s-Bi+1+Gl.length;for(let o=0;o<r;o++){const a=Math.pow(2,i);e.push(a);let l=1/a;o>s-Bi?l=Gl[o-s+Bi-1]:o===0&&(l=0),n.push(l);const c=1/(a-2),h=-c,u=1+c,d=[h,h,u,h,u,u,h,h,u,u,h,u],f=6,m=6,_=3,g=2,p=1,y=new Float32Array(_*m*f),b=new Float32Array(g*m*f),v=new Float32Array(p*m*f);for(let C=0;C<f;C++){const I=C%3*2/3-1,L=C>2?0:-1,E=[I,L,0,I+2/3,L,0,I+2/3,L+1,0,I,L,0,I+2/3,L+1,0,I,L+1,0];y.set(E,_*m*C),b.set(d,g*m*C);const M=[C,C,C,C,C,C];v.set(M,p*m*C)}const R=new _e;R.setAttribute("position",new Ce(y,_)),R.setAttribute("uv",new Ce(b,g)),R.setAttribute("faceIndex",new Ce(v,p)),t.push(R),i>Bi&&i--}return{lodPlanes:t,sizeLods:e,sigmas:n}}function Yl(s,t,e){const n=new ui(s,t,e);return n.texture.mapping=Ur,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function hr(s,t,e,n,i){s.viewport.set(t,e,n,i),s.scissor.set(t,e,n,i)}function d0(s,t,e){const n=new Float32Array(ai),i=new w(0,1,0);return new bn({name:"SphericalGaussianBlur",defines:{n:ai,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${s}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:i}},vertexShader:qa(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:Wn,depthTest:!1,depthWrite:!1})}function jl(){return new bn({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:qa(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:Wn,depthTest:!1,depthWrite:!1})}function $l(){return new bn({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:qa(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Wn,depthTest:!1,depthWrite:!1})}function qa(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function f0(s){let t=new WeakMap,e=null;function n(a){if(a&&a.isTexture){const l=a.mapping,c=l===zo||l===Vo,h=l===qi||l===Yi;if(c||h){let u=t.get(a);const d=u!==void 0?u.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==d)return e===null&&(e=new ql(s)),u=c?e.fromEquirectangular(a,u):e.fromCubemap(a,u),u.texture.pmremVersion=a.pmremVersion,t.set(a,u),u.texture;if(u!==void 0)return u.texture;{const f=a.image;return c&&f&&f.height>0||h&&f&&i(f)?(e===null&&(e=new ql(s)),u=c?e.fromEquirectangular(a):e.fromCubemap(a),u.texture.pmremVersion=a.pmremVersion,t.set(a,u),a.addEventListener("dispose",r),u.texture):null}}}return a}function i(a){let l=0;const c=6;for(let h=0;h<c;h++)a[h]!==void 0&&l++;return l===c}function r(a){const l=a.target;l.removeEventListener("dispose",r);const c=t.get(l);c!==void 0&&(t.delete(l),c.dispose())}function o(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:n,dispose:o}}function p0(s){const t={};function e(n){if(t[n]!==void 0)return t[n];let i;switch(n){case"WEBGL_depth_texture":i=s.getExtension("WEBGL_depth_texture")||s.getExtension("MOZ_WEBGL_depth_texture")||s.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":i=s.getExtension("EXT_texture_filter_anisotropic")||s.getExtension("MOZ_EXT_texture_filter_anisotropic")||s.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":i=s.getExtension("WEBGL_compressed_texture_s3tc")||s.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||s.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":i=s.getExtension("WEBGL_compressed_texture_pvrtc")||s.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:i=s.getExtension(n)}return t[n]=i,i}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){const i=e(n);return i===null&&As("THREE.WebGLRenderer: "+n+" extension not supported."),i}}}function m0(s,t,e,n){const i={},r=new WeakMap;function o(u){const d=u.target;d.index!==null&&t.remove(d.index);for(const m in d.attributes)t.remove(d.attributes[m]);d.removeEventListener("dispose",o),delete i[d.id];const f=r.get(d);f&&(t.remove(f),r.delete(d)),n.releaseStatesOfGeometry(d),d.isInstancedBufferGeometry===!0&&delete d._maxInstanceCount,e.memory.geometries--}function a(u,d){return i[d.id]===!0||(d.addEventListener("dispose",o),i[d.id]=!0,e.memory.geometries++),d}function l(u){const d=u.attributes;for(const f in d)t.update(d[f],s.ARRAY_BUFFER)}function c(u){const d=[],f=u.index,m=u.attributes.position;let _=0;if(f!==null){const y=f.array;_=f.version;for(let b=0,v=y.length;b<v;b+=3){const R=y[b+0],C=y[b+1],I=y[b+2];d.push(R,C,C,I,I,R)}}else if(m!==void 0){const y=m.array;_=m.version;for(let b=0,v=y.length/3-1;b<v;b+=3){const R=b+0,C=b+1,I=b+2;d.push(R,C,C,I,I,R)}}else return;const g=new(Bc(d)?Hc:Na)(d,1);g.version=_;const p=r.get(u);p&&t.remove(p),r.set(u,g)}function h(u){const d=r.get(u);if(d){const f=u.index;f!==null&&d.version<f.version&&c(u)}else c(u);return r.get(u)}return{get:a,update:l,getWireframeAttribute:h}}function g0(s,t,e){let n;function i(d){n=d}let r,o;function a(d){r=d.type,o=d.bytesPerElement}function l(d,f){s.drawElements(n,f,r,d*o),e.update(f,n,1)}function c(d,f,m){m!==0&&(s.drawElementsInstanced(n,f,r,d*o,m),e.update(f,n,m))}function h(d,f,m){if(m===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,f,0,r,d,0,m);let g=0;for(let p=0;p<m;p++)g+=f[p];e.update(g,n,1)}function u(d,f,m,_){if(m===0)return;const g=t.get("WEBGL_multi_draw");if(g===null)for(let p=0;p<d.length;p++)c(d[p]/o,f[p],_[p]);else{g.multiDrawElementsInstancedWEBGL(n,f,0,r,d,0,_,0,m);let p=0;for(let y=0;y<m;y++)p+=f[y]*_[y];e.update(p,n,1)}}this.setMode=i,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=h,this.renderMultiDrawInstances=u}function _0(s){const t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(e.calls++,o){case s.TRIANGLES:e.triangles+=a*(r/3);break;case s.LINES:e.lines+=a*(r/2);break;case s.LINE_STRIP:e.lines+=a*(r-1);break;case s.LINE_LOOP:e.lines+=a*r;break;case s.POINTS:e.points+=a*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function i(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:i,update:n}}function v0(s,t,e){const n=new WeakMap,i=new ne;function r(o,a,l){const c=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,u=h!==void 0?h.length:0;let d=n.get(a);if(d===void 0||d.count!==u){let M=function(){L.dispose(),n.delete(a),a.removeEventListener("dispose",M)};var f=M;d!==void 0&&d.texture.dispose();const m=a.morphAttributes.position!==void 0,_=a.morphAttributes.normal!==void 0,g=a.morphAttributes.color!==void 0,p=a.morphAttributes.position||[],y=a.morphAttributes.normal||[],b=a.morphAttributes.color||[];let v=0;m===!0&&(v=1),_===!0&&(v=2),g===!0&&(v=3);let R=a.attributes.position.count*v,C=1;R>t.maxTextureSize&&(C=Math.ceil(R/t.maxTextureSize),R=t.maxTextureSize);const I=new Float32Array(R*C*4*u),L=new kc(I,R,C,u);L.type=xn,L.needsUpdate=!0;const E=v*4;for(let D=0;D<u;D++){const F=p[D],X=y[D],Q=b[D],$=R*C*4*D;for(let tt=0;tt<F.count;tt++){const st=tt*E;m===!0&&(i.fromBufferAttribute(F,tt),I[$+st+0]=i.x,I[$+st+1]=i.y,I[$+st+2]=i.z,I[$+st+3]=0),_===!0&&(i.fromBufferAttribute(X,tt),I[$+st+4]=i.x,I[$+st+5]=i.y,I[$+st+6]=i.z,I[$+st+7]=0),g===!0&&(i.fromBufferAttribute(Q,tt),I[$+st+8]=i.x,I[$+st+9]=i.y,I[$+st+10]=i.z,I[$+st+11]=Q.itemSize===4?i.w:1)}}d={count:u,texture:L,size:new xt(R,C)},n.set(a,d),a.addEventListener("dispose",M)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(s,"morphTexture",o.morphTexture,e);else{let m=0;for(let g=0;g<c.length;g++)m+=c[g];const _=a.morphTargetsRelative?1:1-m;l.getUniforms().setValue(s,"morphTargetBaseInfluence",_),l.getUniforms().setValue(s,"morphTargetInfluences",c)}l.getUniforms().setValue(s,"morphTargetsTexture",d.texture,e),l.getUniforms().setValue(s,"morphTargetsTextureSize",d.size)}return{update:r}}function x0(s,t,e,n){let i=new WeakMap;function r(l){const c=n.render.frame,h=l.geometry,u=t.get(l,h);if(i.get(u)!==c&&(t.update(u),i.set(u,c)),l.isInstancedMesh&&(l.hasEventListener("dispose",a)===!1&&l.addEventListener("dispose",a),i.get(l)!==c&&(e.update(l.instanceMatrix,s.ARRAY_BUFFER),l.instanceColor!==null&&e.update(l.instanceColor,s.ARRAY_BUFFER),i.set(l,c))),l.isSkinnedMesh){const d=l.skeleton;i.get(d)!==c&&(d.update(),i.set(d,c))}return u}function o(){i=new WeakMap}function a(l){const c=l.target;c.removeEventListener("dispose",a),e.remove(c.instanceMatrix),c.instanceColor!==null&&e.remove(c.instanceColor)}return{update:r,dispose:o}}const uh=new ze,Jl=new jc(1,1),dh=new kc,fh=new Vu,ph=new Xc,Zl=[],Kl=[],Ql=new Float32Array(16),tc=new Float32Array(9),ec=new Float32Array(4);function ns(s,t,e){const n=s[0];if(n<=0||n>0)return s;const i=t*e;let r=Zl[i];if(r===void 0&&(r=new Float32Array(i),Zl[i]=r),t!==0){n.toArray(r,0);for(let o=1,a=0;o!==t;++o)a+=e,s[o].toArray(r,a)}return r}function Ie(s,t){if(s.length!==t.length)return!1;for(let e=0,n=s.length;e<n;e++)if(s[e]!==t[e])return!1;return!0}function De(s,t){for(let e=0,n=t.length;e<n;e++)s[e]=t[e]}function kr(s,t){let e=Kl[t];e===void 0&&(e=new Int32Array(t),Kl[t]=e);for(let n=0;n!==t;++n)e[n]=s.allocateTextureUnit();return e}function y0(s,t){const e=this.cache;e[0]!==t&&(s.uniform1f(this.addr,t),e[0]=t)}function M0(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ie(e,t))return;s.uniform2fv(this.addr,t),De(e,t)}}function S0(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(s.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Ie(e,t))return;s.uniform3fv(this.addr,t),De(e,t)}}function b0(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ie(e,t))return;s.uniform4fv(this.addr,t),De(e,t)}}function E0(s,t){const e=this.cache,n=t.elements;if(n===void 0){if(Ie(e,t))return;s.uniformMatrix2fv(this.addr,!1,t),De(e,t)}else{if(Ie(e,n))return;ec.set(n),s.uniformMatrix2fv(this.addr,!1,ec),De(e,n)}}function w0(s,t){const e=this.cache,n=t.elements;if(n===void 0){if(Ie(e,t))return;s.uniformMatrix3fv(this.addr,!1,t),De(e,t)}else{if(Ie(e,n))return;tc.set(n),s.uniformMatrix3fv(this.addr,!1,tc),De(e,n)}}function T0(s,t){const e=this.cache,n=t.elements;if(n===void 0){if(Ie(e,t))return;s.uniformMatrix4fv(this.addr,!1,t),De(e,t)}else{if(Ie(e,n))return;Ql.set(n),s.uniformMatrix4fv(this.addr,!1,Ql),De(e,n)}}function A0(s,t){const e=this.cache;e[0]!==t&&(s.uniform1i(this.addr,t),e[0]=t)}function R0(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ie(e,t))return;s.uniform2iv(this.addr,t),De(e,t)}}function C0(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Ie(e,t))return;s.uniform3iv(this.addr,t),De(e,t)}}function L0(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ie(e,t))return;s.uniform4iv(this.addr,t),De(e,t)}}function P0(s,t){const e=this.cache;e[0]!==t&&(s.uniform1ui(this.addr,t),e[0]=t)}function I0(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ie(e,t))return;s.uniform2uiv(this.addr,t),De(e,t)}}function D0(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Ie(e,t))return;s.uniform3uiv(this.addr,t),De(e,t)}}function U0(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ie(e,t))return;s.uniform4uiv(this.addr,t),De(e,t)}}function N0(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i);let r;this.type===s.SAMPLER_2D_SHADOW?(Jl.compareFunction=Oc,r=Jl):r=uh,e.setTexture2D(t||r,i)}function F0(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTexture3D(t||fh,i)}function O0(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTextureCube(t||ph,i)}function B0(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTexture2DArray(t||dh,i)}function k0(s){switch(s){case 5126:return y0;case 35664:return M0;case 35665:return S0;case 35666:return b0;case 35674:return E0;case 35675:return w0;case 35676:return T0;case 5124:case 35670:return A0;case 35667:case 35671:return R0;case 35668:case 35672:return C0;case 35669:case 35673:return L0;case 5125:return P0;case 36294:return I0;case 36295:return D0;case 36296:return U0;case 35678:case 36198:case 36298:case 36306:case 35682:return N0;case 35679:case 36299:case 36307:return F0;case 35680:case 36300:case 36308:case 36293:return O0;case 36289:case 36303:case 36311:case 36292:return B0}}function z0(s,t){s.uniform1fv(this.addr,t)}function V0(s,t){const e=ns(t,this.size,2);s.uniform2fv(this.addr,e)}function H0(s,t){const e=ns(t,this.size,3);s.uniform3fv(this.addr,e)}function G0(s,t){const e=ns(t,this.size,4);s.uniform4fv(this.addr,e)}function W0(s,t){const e=ns(t,this.size,4);s.uniformMatrix2fv(this.addr,!1,e)}function X0(s,t){const e=ns(t,this.size,9);s.uniformMatrix3fv(this.addr,!1,e)}function q0(s,t){const e=ns(t,this.size,16);s.uniformMatrix4fv(this.addr,!1,e)}function Y0(s,t){s.uniform1iv(this.addr,t)}function j0(s,t){s.uniform2iv(this.addr,t)}function $0(s,t){s.uniform3iv(this.addr,t)}function J0(s,t){s.uniform4iv(this.addr,t)}function Z0(s,t){s.uniform1uiv(this.addr,t)}function K0(s,t){s.uniform2uiv(this.addr,t)}function Q0(s,t){s.uniform3uiv(this.addr,t)}function tg(s,t){s.uniform4uiv(this.addr,t)}function eg(s,t,e){const n=this.cache,i=t.length,r=kr(e,i);Ie(n,r)||(s.uniform1iv(this.addr,r),De(n,r));for(let o=0;o!==i;++o)e.setTexture2D(t[o]||uh,r[o])}function ng(s,t,e){const n=this.cache,i=t.length,r=kr(e,i);Ie(n,r)||(s.uniform1iv(this.addr,r),De(n,r));for(let o=0;o!==i;++o)e.setTexture3D(t[o]||fh,r[o])}function ig(s,t,e){const n=this.cache,i=t.length,r=kr(e,i);Ie(n,r)||(s.uniform1iv(this.addr,r),De(n,r));for(let o=0;o!==i;++o)e.setTextureCube(t[o]||ph,r[o])}function sg(s,t,e){const n=this.cache,i=t.length,r=kr(e,i);Ie(n,r)||(s.uniform1iv(this.addr,r),De(n,r));for(let o=0;o!==i;++o)e.setTexture2DArray(t[o]||dh,r[o])}function rg(s){switch(s){case 5126:return z0;case 35664:return V0;case 35665:return H0;case 35666:return G0;case 35674:return W0;case 35675:return X0;case 35676:return q0;case 5124:case 35670:return Y0;case 35667:case 35671:return j0;case 35668:case 35672:return $0;case 35669:case 35673:return J0;case 5125:return Z0;case 36294:return K0;case 36295:return Q0;case 36296:return tg;case 35678:case 36198:case 36298:case 36306:case 35682:return eg;case 35679:case 36299:case 36307:return ng;case 35680:case 36300:case 36308:case 36293:return ig;case 36289:case 36303:case 36311:case 36292:return sg}}class og{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=k0(e.type)}}class ag{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=rg(e.type)}}class lg{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){const i=this.seq;for(let r=0,o=i.length;r!==o;++r){const a=i[r];a.setValue(t,e[a.id],n)}}}const To=/(\w+)(\])?(\[|\.)?/g;function nc(s,t){s.seq.push(t),s.map[t.id]=t}function cg(s,t,e){const n=s.name,i=n.length;for(To.lastIndex=0;;){const r=To.exec(n),o=To.lastIndex;let a=r[1];const l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===i){nc(e,c===void 0?new og(a,s,t):new ag(a,s,t));break}else{let u=e.map[a];u===void 0&&(u=new lg(a),nc(e,u)),e=u}}}class yr{constructor(t,e){this.seq=[],this.map={};const n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let i=0;i<n;++i){const r=t.getActiveUniform(e,i),o=t.getUniformLocation(e,r.name);cg(r,o,this)}}setValue(t,e,n,i){const r=this.map[e];r!==void 0&&r.setValue(t,n,i)}setOptional(t,e,n){const i=e[n];i!==void 0&&this.setValue(t,n,i)}static upload(t,e,n,i){for(let r=0,o=e.length;r!==o;++r){const a=e[r],l=n[a.id];l.needsUpdate!==!1&&a.setValue(t,l.value,i)}}static seqWithValue(t,e){const n=[];for(let i=0,r=t.length;i!==r;++i){const o=t[i];o.id in e&&n.push(o)}return n}}function ic(s,t,e){const n=s.createShader(t);return s.shaderSource(n,e),s.compileShader(n),n}const hg=37297;let ug=0;function dg(s,t){const e=s.split(`
`),n=[],i=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let o=i;o<r;o++){const a=o+1;n.push(`${a===t?">":" "} ${a}: ${e[o]}`)}return n.join(`
`)}const sc=new Vt;function fg(s){te._getMatrix(sc,te.workingColorSpace,s);const t=`mat3( ${sc.elements.map(e=>e.toFixed(4))} )`;switch(te.getTransfer(s)){case wr:return[t,"LinearTransferOETF"];case oe:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",s),[t,"LinearTransferOETF"]}}function rc(s,t,e){const n=s.getShaderParameter(t,s.COMPILE_STATUS),r=(s.getShaderInfoLog(t)||"").trim();if(n&&r==="")return"";const o=/ERROR: 0:(\d+)/.exec(r);if(o){const a=parseInt(o[1]);return e.toUpperCase()+`

`+r+`

`+dg(s.getShaderSource(t),a)}else return r}function pg(s,t){const e=fg(t);return[`vec4 ${s}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function mg(s,t){let e;switch(t){case Qh:e="Linear";break;case tu:e="Reinhard";break;case eu:e="Cineon";break;case Ec:e="ACESFilmic";break;case iu:e="AgX";break;case su:e="Neutral";break;case nu:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+s+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}const ur=new w;function gg(){te.getLuminanceCoefficients(ur);const s=ur.x.toFixed(4),t=ur.y.toFixed(4),e=ur.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${s}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function _g(s){return[s.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",s.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(gs).join(`
`)}function vg(s){const t=[];for(const e in s){const n=s[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function xg(s,t){const e={},n=s.getProgramParameter(t,s.ACTIVE_ATTRIBUTES);for(let i=0;i<n;i++){const r=s.getActiveAttrib(t,i),o=r.name;let a=1;r.type===s.FLOAT_MAT2&&(a=2),r.type===s.FLOAT_MAT3&&(a=3),r.type===s.FLOAT_MAT4&&(a=4),e[o]={type:r.type,location:s.getAttribLocation(t,o),locationSize:a}}return e}function gs(s){return s!==""}function oc(s,t){const e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return s.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function ac(s,t){return s.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}const yg=/^[ \t]*#include +<([\w\d./]+)>/gm;function Sa(s){return s.replace(yg,Sg)}const Mg=new Map;function Sg(s,t){let e=Gt[t];if(e===void 0){const n=Mg.get(t);if(n!==void 0)e=Gt[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,n);else throw new Error("Can not resolve #include <"+t+">")}return Sa(e)}const bg=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function lc(s){return s.replace(bg,Eg)}function Eg(s,t,e,n){let i="";for(let r=parseInt(t);r<parseInt(e);r++)i+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return i}function cc(s){let t=`precision ${s.precision} float;
	precision ${s.precision} int;
	precision ${s.precision} sampler2D;
	precision ${s.precision} samplerCube;
	precision ${s.precision} sampler3D;
	precision ${s.precision} sampler2DArray;
	precision ${s.precision} sampler2DShadow;
	precision ${s.precision} samplerCubeShadow;
	precision ${s.precision} sampler2DArrayShadow;
	precision ${s.precision} isampler2D;
	precision ${s.precision} isampler3D;
	precision ${s.precision} isamplerCube;
	precision ${s.precision} isampler2DArray;
	precision ${s.precision} usampler2D;
	precision ${s.precision} usampler3D;
	precision ${s.precision} usamplerCube;
	precision ${s.precision} usampler2DArray;
	`;return s.precision==="highp"?t+=`
#define HIGH_PRECISION`:s.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:s.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function wg(s){let t="SHADOWMAP_TYPE_BASIC";return s.shadowMapType===Mc?t="SHADOWMAP_TYPE_PCF":s.shadowMapType===Sc?t="SHADOWMAP_TYPE_PCF_SOFT":s.shadowMapType===Pn&&(t="SHADOWMAP_TYPE_VSM"),t}function Tg(s){let t="ENVMAP_TYPE_CUBE";if(s.envMap)switch(s.envMapMode){case qi:case Yi:t="ENVMAP_TYPE_CUBE";break;case Ur:t="ENVMAP_TYPE_CUBE_UV";break}return t}function Ag(s){let t="ENVMAP_MODE_REFLECTION";return s.envMap&&s.envMapMode===Yi&&(t="ENVMAP_MODE_REFRACTION"),t}function Rg(s){let t="ENVMAP_BLENDING_NONE";if(s.envMap)switch(s.combine){case bc:t="ENVMAP_BLENDING_MULTIPLY";break;case Zh:t="ENVMAP_BLENDING_MIX";break;case Kh:t="ENVMAP_BLENDING_ADD";break}return t}function Cg(s){const t=s.envMapCubeUVHeight;if(t===null)return null;const e=Math.log2(t)-2,n=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),112)),texelHeight:n,maxMip:e}}function Lg(s,t,e,n){const i=s.getContext(),r=e.defines;let o=e.vertexShader,a=e.fragmentShader;const l=wg(e),c=Tg(e),h=Ag(e),u=Rg(e),d=Cg(e),f=_g(e),m=vg(r),_=i.createProgram();let g,p,y=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(g=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m].filter(gs).join(`
`),g.length>0&&(g+=`
`),p=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m].filter(gs).join(`
`),p.length>0&&(p+=`
`)):(g=[cc(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(gs).join(`
`),p=[cc(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+h:"",e.envMap?"#define "+u:"",d?"#define CUBEUV_TEXEL_WIDTH "+d.texelWidth:"",d?"#define CUBEUV_TEXEL_HEIGHT "+d.texelHeight:"",d?"#define CUBEUV_MAX_MIP "+d.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==Xn?"#define TONE_MAPPING":"",e.toneMapping!==Xn?Gt.tonemapping_pars_fragment:"",e.toneMapping!==Xn?mg("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",Gt.colorspace_pars_fragment,pg("linearToOutputTexel",e.outputColorSpace),gg(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(gs).join(`
`)),o=Sa(o),o=oc(o,e),o=ac(o,e),a=Sa(a),a=oc(a,e),a=ac(a,e),o=lc(o),a=lc(a),e.isRawShaderMaterial!==!0&&(y=`#version 300 es
`,g=[f,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+g,p=["#define varying in",e.glslVersion===tl?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===tl?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);const b=y+g+o,v=y+p+a,R=ic(i,i.VERTEX_SHADER,b),C=ic(i,i.FRAGMENT_SHADER,v);i.attachShader(_,R),i.attachShader(_,C),e.index0AttributeName!==void 0?i.bindAttribLocation(_,0,e.index0AttributeName):e.morphTargets===!0&&i.bindAttribLocation(_,0,"position"),i.linkProgram(_);function I(D){if(s.debug.checkShaderErrors){const F=i.getProgramInfoLog(_)||"",X=i.getShaderInfoLog(R)||"",Q=i.getShaderInfoLog(C)||"",$=F.trim(),tt=X.trim(),st=Q.trim();let j=!0,dt=!0;if(i.getProgramParameter(_,i.LINK_STATUS)===!1)if(j=!1,typeof s.debug.onShaderError=="function")s.debug.onShaderError(i,_,R,C);else{const gt=rc(i,R,"vertex"),wt=rc(i,C,"fragment");console.error("THREE.WebGLProgram: Shader Error "+i.getError()+" - VALIDATE_STATUS "+i.getProgramParameter(_,i.VALIDATE_STATUS)+`

Material Name: `+D.name+`
Material Type: `+D.type+`

Program Info Log: `+$+`
`+gt+`
`+wt)}else $!==""?console.warn("THREE.WebGLProgram: Program Info Log:",$):(tt===""||st==="")&&(dt=!1);dt&&(D.diagnostics={runnable:j,programLog:$,vertexShader:{log:tt,prefix:g},fragmentShader:{log:st,prefix:p}})}i.deleteShader(R),i.deleteShader(C),L=new yr(i,_),E=xg(i,_)}let L;this.getUniforms=function(){return L===void 0&&I(this),L};let E;this.getAttributes=function(){return E===void 0&&I(this),E};let M=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return M===!1&&(M=i.getProgramParameter(_,hg)),M},this.destroy=function(){n.releaseStatesOfProgram(this),i.deleteProgram(_),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=ug++,this.cacheKey=t,this.usedTimes=1,this.program=_,this.vertexShader=R,this.fragmentShader=C,this}let Pg=0;class Ig{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){const e=t.vertexShader,n=t.fragmentShader,i=this._getShaderStage(e),r=this._getShaderStage(n),o=this._getShaderCacheForMaterial(t);return o.has(i)===!1&&(o.add(i),i.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(t){const e=this.materialCache.get(t);for(const n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){const e=this.materialCache;let n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){const e=this.shaderCache;let n=e.get(t);return n===void 0&&(n=new Dg(t),e.set(t,n)),n}}class Dg{constructor(t){this.id=Pg++,this.code=t,this.usedTimes=0}}function Ug(s,t,e,n,i,r,o){const a=new zc,l=new Ig,c=new Set,h=[],u=i.logarithmicDepthBuffer,d=i.vertexTextures;let f=i.precision;const m={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function _(E){return c.add(E),E===0?"uv":`uv${E}`}function g(E,M,D,F,X){const Q=F.fog,$=X.geometry,tt=E.isMeshStandardMaterial?F.environment:null,st=(E.isMeshStandardMaterial?e:t).get(E.envMap||tt),j=st&&st.mapping===Ur?st.image.height:null,dt=m[E.type];E.precision!==null&&(f=i.getMaxPrecision(E.precision),f!==E.precision&&console.warn("THREE.WebGLProgram.getParameters:",E.precision,"not supported, using",f,"instead."));const gt=$.morphAttributes.position||$.morphAttributes.normal||$.morphAttributes.color,wt=gt!==void 0?gt.length:0;let Ht=0;$.morphAttributes.position!==void 0&&(Ht=1),$.morphAttributes.normal!==void 0&&(Ht=2),$.morphAttributes.color!==void 0&&(Ht=3);let se,ae,qt,et;if(dt){const Ft=_n[dt];se=Ft.vertexShader,ae=Ft.fragmentShader}else se=E.vertexShader,ae=E.fragmentShader,l.update(E),qt=l.getVertexShaderID(E),et=l.getFragmentShaderID(E);const rt=s.getRenderTarget(),_t=s.state.buffers.depth.getReversed(),It=X.isInstancedMesh===!0,At=X.isBatchedMesh===!0,jt=!!E.map,ee=!!E.matcap,P=!!st,le=!!E.aoMap,Bt=!!E.lightMap,Lt=!!E.bumpMap,yt=!!E.normalMap,ce=!!E.displacementMap,Mt=!!E.emissiveMap,kt=!!E.metalnessMap,Se=!!E.roughnessMap,de=E.anisotropy>0,A=E.clearcoat>0,x=E.dispersion>0,B=E.iridescence>0,Z=E.sheen>0,ot=E.transmission>0,W=de&&!!E.anisotropyMap,St=A&&!!E.clearcoatMap,ht=A&&!!E.clearcoatNormalMap,Et=A&&!!E.clearcoatRoughnessMap,Tt=B&&!!E.iridescenceMap,it=B&&!!E.iridescenceThicknessMap,pt=Z&&!!E.sheenColorMap,V=Z&&!!E.sheenRoughnessMap,q=!!E.specularMap,O=!!E.specularColorMap,k=!!E.specularIntensityMap,T=ot&&!!E.transmissionMap,K=ot&&!!E.thicknessMap,nt=!!E.gradientMap,lt=!!E.alphaMap,Y=E.alphaTest>0,z=!!E.alphaHash,ut=!!E.extensions;let Rt=Xn;E.toneMapped&&(rt===null||rt.isXRRenderTarget===!0)&&(Rt=s.toneMapping);const zt={shaderID:dt,shaderType:E.type,shaderName:E.name,vertexShader:se,fragmentShader:ae,defines:E.defines,customVertexShaderID:qt,customFragmentShaderID:et,isRawShaderMaterial:E.isRawShaderMaterial===!0,glslVersion:E.glslVersion,precision:f,batching:At,batchingColor:At&&X._colorsTexture!==null,instancing:It,instancingColor:It&&X.instanceColor!==null,instancingMorph:It&&X.morphTexture!==null,supportsVertexTextures:d,outputColorSpace:rt===null?s.outputColorSpace:rt.isXRRenderTarget===!0?rt.texture.colorSpace:ji,alphaToCoverage:!!E.alphaToCoverage,map:jt,matcap:ee,envMap:P,envMapMode:P&&st.mapping,envMapCubeUVHeight:j,aoMap:le,lightMap:Bt,bumpMap:Lt,normalMap:yt,displacementMap:d&&ce,emissiveMap:Mt,normalMapObjectSpace:yt&&E.normalMapType===hu,normalMapTangentSpace:yt&&E.normalMapType===Fc,metalnessMap:kt,roughnessMap:Se,anisotropy:de,anisotropyMap:W,clearcoat:A,clearcoatMap:St,clearcoatNormalMap:ht,clearcoatRoughnessMap:Et,dispersion:x,iridescence:B,iridescenceMap:Tt,iridescenceThicknessMap:it,sheen:Z,sheenColorMap:pt,sheenRoughnessMap:V,specularMap:q,specularColorMap:O,specularIntensityMap:k,transmission:ot,transmissionMap:T,thicknessMap:K,gradientMap:nt,opaque:E.transparent===!1&&E.blending===zi&&E.alphaToCoverage===!1,alphaMap:lt,alphaTest:Y,alphaHash:z,combine:E.combine,mapUv:jt&&_(E.map.channel),aoMapUv:le&&_(E.aoMap.channel),lightMapUv:Bt&&_(E.lightMap.channel),bumpMapUv:Lt&&_(E.bumpMap.channel),normalMapUv:yt&&_(E.normalMap.channel),displacementMapUv:ce&&_(E.displacementMap.channel),emissiveMapUv:Mt&&_(E.emissiveMap.channel),metalnessMapUv:kt&&_(E.metalnessMap.channel),roughnessMapUv:Se&&_(E.roughnessMap.channel),anisotropyMapUv:W&&_(E.anisotropyMap.channel),clearcoatMapUv:St&&_(E.clearcoatMap.channel),clearcoatNormalMapUv:ht&&_(E.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Et&&_(E.clearcoatRoughnessMap.channel),iridescenceMapUv:Tt&&_(E.iridescenceMap.channel),iridescenceThicknessMapUv:it&&_(E.iridescenceThicknessMap.channel),sheenColorMapUv:pt&&_(E.sheenColorMap.channel),sheenRoughnessMapUv:V&&_(E.sheenRoughnessMap.channel),specularMapUv:q&&_(E.specularMap.channel),specularColorMapUv:O&&_(E.specularColorMap.channel),specularIntensityMapUv:k&&_(E.specularIntensityMap.channel),transmissionMapUv:T&&_(E.transmissionMap.channel),thicknessMapUv:K&&_(E.thicknessMap.channel),alphaMapUv:lt&&_(E.alphaMap.channel),vertexTangents:!!$.attributes.tangent&&(yt||de),vertexColors:E.vertexColors,vertexAlphas:E.vertexColors===!0&&!!$.attributes.color&&$.attributes.color.itemSize===4,pointsUvs:X.isPoints===!0&&!!$.attributes.uv&&(jt||lt),fog:!!Q,useFog:E.fog===!0,fogExp2:!!Q&&Q.isFogExp2,flatShading:E.flatShading===!0&&E.wireframe===!1,sizeAttenuation:E.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:_t,skinning:X.isSkinnedMesh===!0,morphTargets:$.morphAttributes.position!==void 0,morphNormals:$.morphAttributes.normal!==void 0,morphColors:$.morphAttributes.color!==void 0,morphTargetsCount:wt,morphTextureStride:Ht,numDirLights:M.directional.length,numPointLights:M.point.length,numSpotLights:M.spot.length,numSpotLightMaps:M.spotLightMap.length,numRectAreaLights:M.rectArea.length,numHemiLights:M.hemi.length,numDirLightShadows:M.directionalShadowMap.length,numPointLightShadows:M.pointShadowMap.length,numSpotLightShadows:M.spotShadowMap.length,numSpotLightShadowsWithMaps:M.numSpotLightShadowsWithMaps,numLightProbes:M.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:E.dithering,shadowMapEnabled:s.shadowMap.enabled&&D.length>0,shadowMapType:s.shadowMap.type,toneMapping:Rt,decodeVideoTexture:jt&&E.map.isVideoTexture===!0&&te.getTransfer(E.map.colorSpace)===oe,decodeVideoTextureEmissive:Mt&&E.emissiveMap.isVideoTexture===!0&&te.getTransfer(E.emissiveMap.colorSpace)===oe,premultipliedAlpha:E.premultipliedAlpha,doubleSided:E.side===Fe,flipSided:E.side===Xe,useDepthPacking:E.depthPacking>=0,depthPacking:E.depthPacking||0,index0AttributeName:E.index0AttributeName,extensionClipCullDistance:ut&&E.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(ut&&E.extensions.multiDraw===!0||At)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:E.customProgramCacheKey()};return zt.vertexUv1s=c.has(1),zt.vertexUv2s=c.has(2),zt.vertexUv3s=c.has(3),c.clear(),zt}function p(E){const M=[];if(E.shaderID?M.push(E.shaderID):(M.push(E.customVertexShaderID),M.push(E.customFragmentShaderID)),E.defines!==void 0)for(const D in E.defines)M.push(D),M.push(E.defines[D]);return E.isRawShaderMaterial===!1&&(y(M,E),b(M,E),M.push(s.outputColorSpace)),M.push(E.customProgramCacheKey),M.join()}function y(E,M){E.push(M.precision),E.push(M.outputColorSpace),E.push(M.envMapMode),E.push(M.envMapCubeUVHeight),E.push(M.mapUv),E.push(M.alphaMapUv),E.push(M.lightMapUv),E.push(M.aoMapUv),E.push(M.bumpMapUv),E.push(M.normalMapUv),E.push(M.displacementMapUv),E.push(M.emissiveMapUv),E.push(M.metalnessMapUv),E.push(M.roughnessMapUv),E.push(M.anisotropyMapUv),E.push(M.clearcoatMapUv),E.push(M.clearcoatNormalMapUv),E.push(M.clearcoatRoughnessMapUv),E.push(M.iridescenceMapUv),E.push(M.iridescenceThicknessMapUv),E.push(M.sheenColorMapUv),E.push(M.sheenRoughnessMapUv),E.push(M.specularMapUv),E.push(M.specularColorMapUv),E.push(M.specularIntensityMapUv),E.push(M.transmissionMapUv),E.push(M.thicknessMapUv),E.push(M.combine),E.push(M.fogExp2),E.push(M.sizeAttenuation),E.push(M.morphTargetsCount),E.push(M.morphAttributeCount),E.push(M.numDirLights),E.push(M.numPointLights),E.push(M.numSpotLights),E.push(M.numSpotLightMaps),E.push(M.numHemiLights),E.push(M.numRectAreaLights),E.push(M.numDirLightShadows),E.push(M.numPointLightShadows),E.push(M.numSpotLightShadows),E.push(M.numSpotLightShadowsWithMaps),E.push(M.numLightProbes),E.push(M.shadowMapType),E.push(M.toneMapping),E.push(M.numClippingPlanes),E.push(M.numClipIntersection),E.push(M.depthPacking)}function b(E,M){a.disableAll(),M.supportsVertexTextures&&a.enable(0),M.instancing&&a.enable(1),M.instancingColor&&a.enable(2),M.instancingMorph&&a.enable(3),M.matcap&&a.enable(4),M.envMap&&a.enable(5),M.normalMapObjectSpace&&a.enable(6),M.normalMapTangentSpace&&a.enable(7),M.clearcoat&&a.enable(8),M.iridescence&&a.enable(9),M.alphaTest&&a.enable(10),M.vertexColors&&a.enable(11),M.vertexAlphas&&a.enable(12),M.vertexUv1s&&a.enable(13),M.vertexUv2s&&a.enable(14),M.vertexUv3s&&a.enable(15),M.vertexTangents&&a.enable(16),M.anisotropy&&a.enable(17),M.alphaHash&&a.enable(18),M.batching&&a.enable(19),M.dispersion&&a.enable(20),M.batchingColor&&a.enable(21),M.gradientMap&&a.enable(22),E.push(a.mask),a.disableAll(),M.fog&&a.enable(0),M.useFog&&a.enable(1),M.flatShading&&a.enable(2),M.logarithmicDepthBuffer&&a.enable(3),M.reversedDepthBuffer&&a.enable(4),M.skinning&&a.enable(5),M.morphTargets&&a.enable(6),M.morphNormals&&a.enable(7),M.morphColors&&a.enable(8),M.premultipliedAlpha&&a.enable(9),M.shadowMapEnabled&&a.enable(10),M.doubleSided&&a.enable(11),M.flipSided&&a.enable(12),M.useDepthPacking&&a.enable(13),M.dithering&&a.enable(14),M.transmission&&a.enable(15),M.sheen&&a.enable(16),M.opaque&&a.enable(17),M.pointsUvs&&a.enable(18),M.decodeVideoTexture&&a.enable(19),M.decodeVideoTextureEmissive&&a.enable(20),M.alphaToCoverage&&a.enable(21),E.push(a.mask)}function v(E){const M=m[E.type];let D;if(M){const F=_n[M];D=td.clone(F.uniforms)}else D=E.uniforms;return D}function R(E,M){let D;for(let F=0,X=h.length;F<X;F++){const Q=h[F];if(Q.cacheKey===M){D=Q,++D.usedTimes;break}}return D===void 0&&(D=new Lg(s,M,E,r),h.push(D)),D}function C(E){if(--E.usedTimes===0){const M=h.indexOf(E);h[M]=h[h.length-1],h.pop(),E.destroy()}}function I(E){l.remove(E)}function L(){l.dispose()}return{getParameters:g,getProgramCacheKey:p,getUniforms:v,acquireProgram:R,releaseProgram:C,releaseShaderCache:I,programs:h,dispose:L}}function Ng(){let s=new WeakMap;function t(o){return s.has(o)}function e(o){let a=s.get(o);return a===void 0&&(a={},s.set(o,a)),a}function n(o){s.delete(o)}function i(o,a,l){s.get(o)[a]=l}function r(){s=new WeakMap}return{has:t,get:e,remove:n,update:i,dispose:r}}function Fg(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.material.id!==t.material.id?s.material.id-t.material.id:s.z!==t.z?s.z-t.z:s.id-t.id}function hc(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.z!==t.z?t.z-s.z:s.id-t.id}function uc(){const s=[];let t=0;const e=[],n=[],i=[];function r(){t=0,e.length=0,n.length=0,i.length=0}function o(u,d,f,m,_,g){let p=s[t];return p===void 0?(p={id:u.id,object:u,geometry:d,material:f,groupOrder:m,renderOrder:u.renderOrder,z:_,group:g},s[t]=p):(p.id=u.id,p.object=u,p.geometry=d,p.material=f,p.groupOrder=m,p.renderOrder=u.renderOrder,p.z=_,p.group=g),t++,p}function a(u,d,f,m,_,g){const p=o(u,d,f,m,_,g);f.transmission>0?n.push(p):f.transparent===!0?i.push(p):e.push(p)}function l(u,d,f,m,_,g){const p=o(u,d,f,m,_,g);f.transmission>0?n.unshift(p):f.transparent===!0?i.unshift(p):e.unshift(p)}function c(u,d){e.length>1&&e.sort(u||Fg),n.length>1&&n.sort(d||hc),i.length>1&&i.sort(d||hc)}function h(){for(let u=t,d=s.length;u<d;u++){const f=s[u];if(f.id===null)break;f.id=null,f.object=null,f.geometry=null,f.material=null,f.group=null}}return{opaque:e,transmissive:n,transparent:i,init:r,push:a,unshift:l,finish:h,sort:c}}function Og(){let s=new WeakMap;function t(n,i){const r=s.get(n);let o;return r===void 0?(o=new uc,s.set(n,[o])):i>=r.length?(o=new uc,r.push(o)):o=r[i],o}function e(){s=new WeakMap}return{get:t,dispose:e}}function Bg(){const s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new w,color:new Ot};break;case"SpotLight":e={position:new w,direction:new w,color:new Ot,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new w,color:new Ot,distance:0,decay:0};break;case"HemisphereLight":e={direction:new w,skyColor:new Ot,groundColor:new Ot};break;case"RectAreaLight":e={color:new Ot,position:new w,halfWidth:new w,halfHeight:new w};break}return s[t.id]=e,e}}}function kg(){const s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new xt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new xt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new xt,shadowCameraNear:1,shadowCameraFar:1e3};break}return s[t.id]=e,e}}}let zg=0;function Vg(s,t){return(t.castShadow?2:0)-(s.castShadow?2:0)+(t.map?1:0)-(s.map?1:0)}function Hg(s){const t=new Bg,e=kg(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new w);const i=new w,r=new Zt,o=new Zt;function a(c){let h=0,u=0,d=0;for(let E=0;E<9;E++)n.probe[E].set(0,0,0);let f=0,m=0,_=0,g=0,p=0,y=0,b=0,v=0,R=0,C=0,I=0;c.sort(Vg);for(let E=0,M=c.length;E<M;E++){const D=c[E],F=D.color,X=D.intensity,Q=D.distance,$=D.shadow&&D.shadow.map?D.shadow.map.texture:null;if(D.isAmbientLight)h+=F.r*X,u+=F.g*X,d+=F.b*X;else if(D.isLightProbe){for(let tt=0;tt<9;tt++)n.probe[tt].addScaledVector(D.sh.coefficients[tt],X);I++}else if(D.isDirectionalLight){const tt=t.get(D);if(tt.color.copy(D.color).multiplyScalar(D.intensity),D.castShadow){const st=D.shadow,j=e.get(D);j.shadowIntensity=st.intensity,j.shadowBias=st.bias,j.shadowNormalBias=st.normalBias,j.shadowRadius=st.radius,j.shadowMapSize=st.mapSize,n.directionalShadow[f]=j,n.directionalShadowMap[f]=$,n.directionalShadowMatrix[f]=D.shadow.matrix,y++}n.directional[f]=tt,f++}else if(D.isSpotLight){const tt=t.get(D);tt.position.setFromMatrixPosition(D.matrixWorld),tt.color.copy(F).multiplyScalar(X),tt.distance=Q,tt.coneCos=Math.cos(D.angle),tt.penumbraCos=Math.cos(D.angle*(1-D.penumbra)),tt.decay=D.decay,n.spot[_]=tt;const st=D.shadow;if(D.map&&(n.spotLightMap[R]=D.map,R++,st.updateMatrices(D),D.castShadow&&C++),n.spotLightMatrix[_]=st.matrix,D.castShadow){const j=e.get(D);j.shadowIntensity=st.intensity,j.shadowBias=st.bias,j.shadowNormalBias=st.normalBias,j.shadowRadius=st.radius,j.shadowMapSize=st.mapSize,n.spotShadow[_]=j,n.spotShadowMap[_]=$,v++}_++}else if(D.isRectAreaLight){const tt=t.get(D);tt.color.copy(F).multiplyScalar(X),tt.halfWidth.set(D.width*.5,0,0),tt.halfHeight.set(0,D.height*.5,0),n.rectArea[g]=tt,g++}else if(D.isPointLight){const tt=t.get(D);if(tt.color.copy(D.color).multiplyScalar(D.intensity),tt.distance=D.distance,tt.decay=D.decay,D.castShadow){const st=D.shadow,j=e.get(D);j.shadowIntensity=st.intensity,j.shadowBias=st.bias,j.shadowNormalBias=st.normalBias,j.shadowRadius=st.radius,j.shadowMapSize=st.mapSize,j.shadowCameraNear=st.camera.near,j.shadowCameraFar=st.camera.far,n.pointShadow[m]=j,n.pointShadowMap[m]=$,n.pointShadowMatrix[m]=D.shadow.matrix,b++}n.point[m]=tt,m++}else if(D.isHemisphereLight){const tt=t.get(D);tt.skyColor.copy(D.color).multiplyScalar(X),tt.groundColor.copy(D.groundColor).multiplyScalar(X),n.hemi[p]=tt,p++}}g>0&&(s.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=ft.LTC_FLOAT_1,n.rectAreaLTC2=ft.LTC_FLOAT_2):(n.rectAreaLTC1=ft.LTC_HALF_1,n.rectAreaLTC2=ft.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=d;const L=n.hash;(L.directionalLength!==f||L.pointLength!==m||L.spotLength!==_||L.rectAreaLength!==g||L.hemiLength!==p||L.numDirectionalShadows!==y||L.numPointShadows!==b||L.numSpotShadows!==v||L.numSpotMaps!==R||L.numLightProbes!==I)&&(n.directional.length=f,n.spot.length=_,n.rectArea.length=g,n.point.length=m,n.hemi.length=p,n.directionalShadow.length=y,n.directionalShadowMap.length=y,n.pointShadow.length=b,n.pointShadowMap.length=b,n.spotShadow.length=v,n.spotShadowMap.length=v,n.directionalShadowMatrix.length=y,n.pointShadowMatrix.length=b,n.spotLightMatrix.length=v+R-C,n.spotLightMap.length=R,n.numSpotLightShadowsWithMaps=C,n.numLightProbes=I,L.directionalLength=f,L.pointLength=m,L.spotLength=_,L.rectAreaLength=g,L.hemiLength=p,L.numDirectionalShadows=y,L.numPointShadows=b,L.numSpotShadows=v,L.numSpotMaps=R,L.numLightProbes=I,n.version=zg++)}function l(c,h){let u=0,d=0,f=0,m=0,_=0;const g=h.matrixWorldInverse;for(let p=0,y=c.length;p<y;p++){const b=c[p];if(b.isDirectionalLight){const v=n.directional[u];v.direction.setFromMatrixPosition(b.matrixWorld),i.setFromMatrixPosition(b.target.matrixWorld),v.direction.sub(i),v.direction.transformDirection(g),u++}else if(b.isSpotLight){const v=n.spot[f];v.position.setFromMatrixPosition(b.matrixWorld),v.position.applyMatrix4(g),v.direction.setFromMatrixPosition(b.matrixWorld),i.setFromMatrixPosition(b.target.matrixWorld),v.direction.sub(i),v.direction.transformDirection(g),f++}else if(b.isRectAreaLight){const v=n.rectArea[m];v.position.setFromMatrixPosition(b.matrixWorld),v.position.applyMatrix4(g),o.identity(),r.copy(b.matrixWorld),r.premultiply(g),o.extractRotation(r),v.halfWidth.set(b.width*.5,0,0),v.halfHeight.set(0,b.height*.5,0),v.halfWidth.applyMatrix4(o),v.halfHeight.applyMatrix4(o),m++}else if(b.isPointLight){const v=n.point[d];v.position.setFromMatrixPosition(b.matrixWorld),v.position.applyMatrix4(g),d++}else if(b.isHemisphereLight){const v=n.hemi[_];v.direction.setFromMatrixPosition(b.matrixWorld),v.direction.transformDirection(g),_++}}}return{setup:a,setupView:l,state:n}}function dc(s){const t=new Hg(s),e=[],n=[];function i(h){c.camera=h,e.length=0,n.length=0}function r(h){e.push(h)}function o(h){n.push(h)}function a(){t.setup(e)}function l(h){t.setupView(e,h)}const c={lightsArray:e,shadowsArray:n,camera:null,lights:t,transmissionRenderTarget:{}};return{init:i,state:c,setupLights:a,setupLightsView:l,pushLight:r,pushShadow:o}}function Gg(s){let t=new WeakMap;function e(i,r=0){const o=t.get(i);let a;return o===void 0?(a=new dc(s),t.set(i,[a])):r>=o.length?(a=new dc(s),o.push(a)):a=o[r],a}function n(){t=new WeakMap}return{get:e,dispose:n}}const Wg=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Xg=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function qg(s,t,e){let n=new Ba;const i=new xt,r=new xt,o=new ne,a=new $d({depthPacking:cu}),l=new Jd,c={},h=e.maxTextureSize,u={[Yn]:Xe,[Xe]:Yn,[Fe]:Fe},d=new bn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new xt},radius:{value:4}},vertexShader:Wg,fragmentShader:Xg}),f=d.clone();f.defines.HORIZONTAL_PASS=1;const m=new _e;m.setAttribute("position",new Ce(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const _=new at(m,d),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Mc;let p=this.type;this.render=function(C,I,L){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||C.length===0)return;const E=s.getRenderTarget(),M=s.getActiveCubeFace(),D=s.getActiveMipmapLevel(),F=s.state;F.setBlending(Wn),F.buffers.depth.getReversed()===!0?F.buffers.color.setClear(0,0,0,0):F.buffers.color.setClear(1,1,1,1),F.buffers.depth.setTest(!0),F.setScissorTest(!1);const X=p!==Pn&&this.type===Pn,Q=p===Pn&&this.type!==Pn;for(let $=0,tt=C.length;$<tt;$++){const st=C[$],j=st.shadow;if(j===void 0){console.warn("THREE.WebGLShadowMap:",st,"has no shadow.");continue}if(j.autoUpdate===!1&&j.needsUpdate===!1)continue;i.copy(j.mapSize);const dt=j.getFrameExtents();if(i.multiply(dt),r.copy(j.mapSize),(i.x>h||i.y>h)&&(i.x>h&&(r.x=Math.floor(h/dt.x),i.x=r.x*dt.x,j.mapSize.x=r.x),i.y>h&&(r.y=Math.floor(h/dt.y),i.y=r.y*dt.y,j.mapSize.y=r.y)),j.map===null||X===!0||Q===!0){const wt=this.type!==Pn?{minFilter:en,magFilter:en}:{};j.map!==null&&j.map.dispose(),j.map=new ui(i.x,i.y,wt),j.map.texture.name=st.name+".shadowMap",j.camera.updateProjectionMatrix()}s.setRenderTarget(j.map),s.clear();const gt=j.getViewportCount();for(let wt=0;wt<gt;wt++){const Ht=j.getViewport(wt);o.set(r.x*Ht.x,r.y*Ht.y,r.x*Ht.z,r.y*Ht.w),F.viewport(o),j.updateMatrices(st,wt),n=j.getFrustum(),v(I,L,j.camera,st,this.type)}j.isPointLightShadow!==!0&&this.type===Pn&&y(j,L),j.needsUpdate=!1}p=this.type,g.needsUpdate=!1,s.setRenderTarget(E,M,D)};function y(C,I){const L=t.update(_);d.defines.VSM_SAMPLES!==C.blurSamples&&(d.defines.VSM_SAMPLES=C.blurSamples,f.defines.VSM_SAMPLES=C.blurSamples,d.needsUpdate=!0,f.needsUpdate=!0),C.mapPass===null&&(C.mapPass=new ui(i.x,i.y)),d.uniforms.shadow_pass.value=C.map.texture,d.uniforms.resolution.value=C.mapSize,d.uniforms.radius.value=C.radius,s.setRenderTarget(C.mapPass),s.clear(),s.renderBufferDirect(I,null,L,d,_,null),f.uniforms.shadow_pass.value=C.mapPass.texture,f.uniforms.resolution.value=C.mapSize,f.uniforms.radius.value=C.radius,s.setRenderTarget(C.map),s.clear(),s.renderBufferDirect(I,null,L,f,_,null)}function b(C,I,L,E){let M=null;const D=L.isPointLight===!0?C.customDistanceMaterial:C.customDepthMaterial;if(D!==void 0)M=D;else if(M=L.isPointLight===!0?l:a,s.localClippingEnabled&&I.clipShadows===!0&&Array.isArray(I.clippingPlanes)&&I.clippingPlanes.length!==0||I.displacementMap&&I.displacementScale!==0||I.alphaMap&&I.alphaTest>0||I.map&&I.alphaTest>0||I.alphaToCoverage===!0){const F=M.uuid,X=I.uuid;let Q=c[F];Q===void 0&&(Q={},c[F]=Q);let $=Q[X];$===void 0&&($=M.clone(),Q[X]=$,I.addEventListener("dispose",R)),M=$}if(M.visible=I.visible,M.wireframe=I.wireframe,E===Pn?M.side=I.shadowSide!==null?I.shadowSide:I.side:M.side=I.shadowSide!==null?I.shadowSide:u[I.side],M.alphaMap=I.alphaMap,M.alphaTest=I.alphaToCoverage===!0?.5:I.alphaTest,M.map=I.map,M.clipShadows=I.clipShadows,M.clippingPlanes=I.clippingPlanes,M.clipIntersection=I.clipIntersection,M.displacementMap=I.displacementMap,M.displacementScale=I.displacementScale,M.displacementBias=I.displacementBias,M.wireframeLinewidth=I.wireframeLinewidth,M.linewidth=I.linewidth,L.isPointLight===!0&&M.isMeshDistanceMaterial===!0){const F=s.properties.get(M);F.light=L}return M}function v(C,I,L,E,M){if(C.visible===!1)return;if(C.layers.test(I.layers)&&(C.isMesh||C.isLine||C.isPoints)&&(C.castShadow||C.receiveShadow&&M===Pn)&&(!C.frustumCulled||n.intersectsObject(C))){C.modelViewMatrix.multiplyMatrices(L.matrixWorldInverse,C.matrixWorld);const X=t.update(C),Q=C.material;if(Array.isArray(Q)){const $=X.groups;for(let tt=0,st=$.length;tt<st;tt++){const j=$[tt],dt=Q[j.materialIndex];if(dt&&dt.visible){const gt=b(C,dt,E,M);C.onBeforeShadow(s,C,I,L,X,gt,j),s.renderBufferDirect(L,null,X,gt,C,j),C.onAfterShadow(s,C,I,L,X,gt,j)}}}else if(Q.visible){const $=b(C,Q,E,M);C.onBeforeShadow(s,C,I,L,X,$,null),s.renderBufferDirect(L,null,X,$,C,null),C.onAfterShadow(s,C,I,L,X,$,null)}}const F=C.children;for(let X=0,Q=F.length;X<Q;X++)v(F[X],I,L,E,M)}function R(C){C.target.removeEventListener("dispose",R);for(const L in c){const E=c[L],M=C.target.uuid;M in E&&(E[M].dispose(),delete E[M])}}}const Yg={[Do]:Uo,[No]:Bo,[Fo]:ko,[Xi]:Oo,[Uo]:Do,[Bo]:No,[ko]:Fo,[Oo]:Xi};function jg(s,t){function e(){let T=!1;const K=new ne;let nt=null;const lt=new ne(0,0,0,0);return{setMask:function(Y){nt!==Y&&!T&&(s.colorMask(Y,Y,Y,Y),nt=Y)},setLocked:function(Y){T=Y},setClear:function(Y,z,ut,Rt,zt){zt===!0&&(Y*=Rt,z*=Rt,ut*=Rt),K.set(Y,z,ut,Rt),lt.equals(K)===!1&&(s.clearColor(Y,z,ut,Rt),lt.copy(K))},reset:function(){T=!1,nt=null,lt.set(-1,0,0,0)}}}function n(){let T=!1,K=!1,nt=null,lt=null,Y=null;return{setReversed:function(z){if(K!==z){const ut=t.get("EXT_clip_control");z?ut.clipControlEXT(ut.LOWER_LEFT_EXT,ut.ZERO_TO_ONE_EXT):ut.clipControlEXT(ut.LOWER_LEFT_EXT,ut.NEGATIVE_ONE_TO_ONE_EXT),K=z;const Rt=Y;Y=null,this.setClear(Rt)}},getReversed:function(){return K},setTest:function(z){z?rt(s.DEPTH_TEST):_t(s.DEPTH_TEST)},setMask:function(z){nt!==z&&!T&&(s.depthMask(z),nt=z)},setFunc:function(z){if(K&&(z=Yg[z]),lt!==z){switch(z){case Do:s.depthFunc(s.NEVER);break;case Uo:s.depthFunc(s.ALWAYS);break;case No:s.depthFunc(s.LESS);break;case Xi:s.depthFunc(s.LEQUAL);break;case Fo:s.depthFunc(s.EQUAL);break;case Oo:s.depthFunc(s.GEQUAL);break;case Bo:s.depthFunc(s.GREATER);break;case ko:s.depthFunc(s.NOTEQUAL);break;default:s.depthFunc(s.LEQUAL)}lt=z}},setLocked:function(z){T=z},setClear:function(z){Y!==z&&(K&&(z=1-z),s.clearDepth(z),Y=z)},reset:function(){T=!1,nt=null,lt=null,Y=null,K=!1}}}function i(){let T=!1,K=null,nt=null,lt=null,Y=null,z=null,ut=null,Rt=null,zt=null;return{setTest:function(Ft){T||(Ft?rt(s.STENCIL_TEST):_t(s.STENCIL_TEST))},setMask:function(Ft){K!==Ft&&!T&&(s.stencilMask(Ft),K=Ft)},setFunc:function(Ft,he,fe){(nt!==Ft||lt!==he||Y!==fe)&&(s.stencilFunc(Ft,he,fe),nt=Ft,lt=he,Y=fe)},setOp:function(Ft,he,fe){(z!==Ft||ut!==he||Rt!==fe)&&(s.stencilOp(Ft,he,fe),z=Ft,ut=he,Rt=fe)},setLocked:function(Ft){T=Ft},setClear:function(Ft){zt!==Ft&&(s.clearStencil(Ft),zt=Ft)},reset:function(){T=!1,K=null,nt=null,lt=null,Y=null,z=null,ut=null,Rt=null,zt=null}}}const r=new e,o=new n,a=new i,l=new WeakMap,c=new WeakMap;let h={},u={},d=new WeakMap,f=[],m=null,_=!1,g=null,p=null,y=null,b=null,v=null,R=null,C=null,I=new Ot(0,0,0),L=0,E=!1,M=null,D=null,F=null,X=null,Q=null;const $=s.getParameter(s.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let tt=!1,st=0;const j=s.getParameter(s.VERSION);j.indexOf("WebGL")!==-1?(st=parseFloat(/^WebGL (\d)/.exec(j)[1]),tt=st>=1):j.indexOf("OpenGL ES")!==-1&&(st=parseFloat(/^OpenGL ES (\d)/.exec(j)[1]),tt=st>=2);let dt=null,gt={};const wt=s.getParameter(s.SCISSOR_BOX),Ht=s.getParameter(s.VIEWPORT),se=new ne().fromArray(wt),ae=new ne().fromArray(Ht);function qt(T,K,nt,lt){const Y=new Uint8Array(4),z=s.createTexture();s.bindTexture(T,z),s.texParameteri(T,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri(T,s.TEXTURE_MAG_FILTER,s.NEAREST);for(let ut=0;ut<nt;ut++)T===s.TEXTURE_3D||T===s.TEXTURE_2D_ARRAY?s.texImage3D(K,0,s.RGBA,1,1,lt,0,s.RGBA,s.UNSIGNED_BYTE,Y):s.texImage2D(K+ut,0,s.RGBA,1,1,0,s.RGBA,s.UNSIGNED_BYTE,Y);return z}const et={};et[s.TEXTURE_2D]=qt(s.TEXTURE_2D,s.TEXTURE_2D,1),et[s.TEXTURE_CUBE_MAP]=qt(s.TEXTURE_CUBE_MAP,s.TEXTURE_CUBE_MAP_POSITIVE_X,6),et[s.TEXTURE_2D_ARRAY]=qt(s.TEXTURE_2D_ARRAY,s.TEXTURE_2D_ARRAY,1,1),et[s.TEXTURE_3D]=qt(s.TEXTURE_3D,s.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),rt(s.DEPTH_TEST),o.setFunc(Xi),Lt(!1),yt(ja),rt(s.CULL_FACE),le(Wn);function rt(T){h[T]!==!0&&(s.enable(T),h[T]=!0)}function _t(T){h[T]!==!1&&(s.disable(T),h[T]=!1)}function It(T,K){return u[T]!==K?(s.bindFramebuffer(T,K),u[T]=K,T===s.DRAW_FRAMEBUFFER&&(u[s.FRAMEBUFFER]=K),T===s.FRAMEBUFFER&&(u[s.DRAW_FRAMEBUFFER]=K),!0):!1}function At(T,K){let nt=f,lt=!1;if(T){nt=d.get(K),nt===void 0&&(nt=[],d.set(K,nt));const Y=T.textures;if(nt.length!==Y.length||nt[0]!==s.COLOR_ATTACHMENT0){for(let z=0,ut=Y.length;z<ut;z++)nt[z]=s.COLOR_ATTACHMENT0+z;nt.length=Y.length,lt=!0}}else nt[0]!==s.BACK&&(nt[0]=s.BACK,lt=!0);lt&&s.drawBuffers(nt)}function jt(T){return m!==T?(s.useProgram(T),m=T,!0):!1}const ee={[oi]:s.FUNC_ADD,[Uh]:s.FUNC_SUBTRACT,[Nh]:s.FUNC_REVERSE_SUBTRACT};ee[Fh]=s.MIN,ee[Oh]=s.MAX;const P={[Bh]:s.ZERO,[kh]:s.ONE,[zh]:s.SRC_COLOR,[Po]:s.SRC_ALPHA,[qh]:s.SRC_ALPHA_SATURATE,[Wh]:s.DST_COLOR,[Hh]:s.DST_ALPHA,[Vh]:s.ONE_MINUS_SRC_COLOR,[Io]:s.ONE_MINUS_SRC_ALPHA,[Xh]:s.ONE_MINUS_DST_COLOR,[Gh]:s.ONE_MINUS_DST_ALPHA,[Yh]:s.CONSTANT_COLOR,[jh]:s.ONE_MINUS_CONSTANT_COLOR,[$h]:s.CONSTANT_ALPHA,[Jh]:s.ONE_MINUS_CONSTANT_ALPHA};function le(T,K,nt,lt,Y,z,ut,Rt,zt,Ft){if(T===Wn){_===!0&&(_t(s.BLEND),_=!1);return}if(_===!1&&(rt(s.BLEND),_=!0),T!==Dh){if(T!==g||Ft!==E){if((p!==oi||v!==oi)&&(s.blendEquation(s.FUNC_ADD),p=oi,v=oi),Ft)switch(T){case zi:s.blendFuncSeparate(s.ONE,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Pe:s.blendFunc(s.ONE,s.ONE);break;case $a:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case Ja:s.blendFuncSeparate(s.DST_COLOR,s.ONE_MINUS_SRC_ALPHA,s.ZERO,s.ONE);break;default:console.error("THREE.WebGLState: Invalid blending: ",T);break}else switch(T){case zi:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Pe:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE,s.ONE,s.ONE);break;case $a:console.error("THREE.WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Ja:console.error("THREE.WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:console.error("THREE.WebGLState: Invalid blending: ",T);break}y=null,b=null,R=null,C=null,I.set(0,0,0),L=0,g=T,E=Ft}return}Y=Y||K,z=z||nt,ut=ut||lt,(K!==p||Y!==v)&&(s.blendEquationSeparate(ee[K],ee[Y]),p=K,v=Y),(nt!==y||lt!==b||z!==R||ut!==C)&&(s.blendFuncSeparate(P[nt],P[lt],P[z],P[ut]),y=nt,b=lt,R=z,C=ut),(Rt.equals(I)===!1||zt!==L)&&(s.blendColor(Rt.r,Rt.g,Rt.b,zt),I.copy(Rt),L=zt),g=T,E=!1}function Bt(T,K){T.side===Fe?_t(s.CULL_FACE):rt(s.CULL_FACE);let nt=T.side===Xe;K&&(nt=!nt),Lt(nt),T.blending===zi&&T.transparent===!1?le(Wn):le(T.blending,T.blendEquation,T.blendSrc,T.blendDst,T.blendEquationAlpha,T.blendSrcAlpha,T.blendDstAlpha,T.blendColor,T.blendAlpha,T.premultipliedAlpha),o.setFunc(T.depthFunc),o.setTest(T.depthTest),o.setMask(T.depthWrite),r.setMask(T.colorWrite);const lt=T.stencilWrite;a.setTest(lt),lt&&(a.setMask(T.stencilWriteMask),a.setFunc(T.stencilFunc,T.stencilRef,T.stencilFuncMask),a.setOp(T.stencilFail,T.stencilZFail,T.stencilZPass)),Mt(T.polygonOffset,T.polygonOffsetFactor,T.polygonOffsetUnits),T.alphaToCoverage===!0?rt(s.SAMPLE_ALPHA_TO_COVERAGE):_t(s.SAMPLE_ALPHA_TO_COVERAGE)}function Lt(T){M!==T&&(T?s.frontFace(s.CW):s.frontFace(s.CCW),M=T)}function yt(T){T!==Ph?(rt(s.CULL_FACE),T!==D&&(T===ja?s.cullFace(s.BACK):T===Ih?s.cullFace(s.FRONT):s.cullFace(s.FRONT_AND_BACK))):_t(s.CULL_FACE),D=T}function ce(T){T!==F&&(tt&&s.lineWidth(T),F=T)}function Mt(T,K,nt){T?(rt(s.POLYGON_OFFSET_FILL),(X!==K||Q!==nt)&&(s.polygonOffset(K,nt),X=K,Q=nt)):_t(s.POLYGON_OFFSET_FILL)}function kt(T){T?rt(s.SCISSOR_TEST):_t(s.SCISSOR_TEST)}function Se(T){T===void 0&&(T=s.TEXTURE0+$-1),dt!==T&&(s.activeTexture(T),dt=T)}function de(T,K,nt){nt===void 0&&(dt===null?nt=s.TEXTURE0+$-1:nt=dt);let lt=gt[nt];lt===void 0&&(lt={type:void 0,texture:void 0},gt[nt]=lt),(lt.type!==T||lt.texture!==K)&&(dt!==nt&&(s.activeTexture(nt),dt=nt),s.bindTexture(T,K||et[T]),lt.type=T,lt.texture=K)}function A(){const T=gt[dt];T!==void 0&&T.type!==void 0&&(s.bindTexture(T.type,null),T.type=void 0,T.texture=void 0)}function x(){try{s.compressedTexImage2D(...arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function B(){try{s.compressedTexImage3D(...arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function Z(){try{s.texSubImage2D(...arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function ot(){try{s.texSubImage3D(...arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function W(){try{s.compressedTexSubImage2D(...arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function St(){try{s.compressedTexSubImage3D(...arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function ht(){try{s.texStorage2D(...arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function Et(){try{s.texStorage3D(...arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function Tt(){try{s.texImage2D(...arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function it(){try{s.texImage3D(...arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function pt(T){se.equals(T)===!1&&(s.scissor(T.x,T.y,T.z,T.w),se.copy(T))}function V(T){ae.equals(T)===!1&&(s.viewport(T.x,T.y,T.z,T.w),ae.copy(T))}function q(T,K){let nt=c.get(K);nt===void 0&&(nt=new WeakMap,c.set(K,nt));let lt=nt.get(T);lt===void 0&&(lt=s.getUniformBlockIndex(K,T.name),nt.set(T,lt))}function O(T,K){const lt=c.get(K).get(T);l.get(K)!==lt&&(s.uniformBlockBinding(K,lt,T.__bindingPointIndex),l.set(K,lt))}function k(){s.disable(s.BLEND),s.disable(s.CULL_FACE),s.disable(s.DEPTH_TEST),s.disable(s.POLYGON_OFFSET_FILL),s.disable(s.SCISSOR_TEST),s.disable(s.STENCIL_TEST),s.disable(s.SAMPLE_ALPHA_TO_COVERAGE),s.blendEquation(s.FUNC_ADD),s.blendFunc(s.ONE,s.ZERO),s.blendFuncSeparate(s.ONE,s.ZERO,s.ONE,s.ZERO),s.blendColor(0,0,0,0),s.colorMask(!0,!0,!0,!0),s.clearColor(0,0,0,0),s.depthMask(!0),s.depthFunc(s.LESS),o.setReversed(!1),s.clearDepth(1),s.stencilMask(4294967295),s.stencilFunc(s.ALWAYS,0,4294967295),s.stencilOp(s.KEEP,s.KEEP,s.KEEP),s.clearStencil(0),s.cullFace(s.BACK),s.frontFace(s.CCW),s.polygonOffset(0,0),s.activeTexture(s.TEXTURE0),s.bindFramebuffer(s.FRAMEBUFFER,null),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),s.bindFramebuffer(s.READ_FRAMEBUFFER,null),s.useProgram(null),s.lineWidth(1),s.scissor(0,0,s.canvas.width,s.canvas.height),s.viewport(0,0,s.canvas.width,s.canvas.height),h={},dt=null,gt={},u={},d=new WeakMap,f=[],m=null,_=!1,g=null,p=null,y=null,b=null,v=null,R=null,C=null,I=new Ot(0,0,0),L=0,E=!1,M=null,D=null,F=null,X=null,Q=null,se.set(0,0,s.canvas.width,s.canvas.height),ae.set(0,0,s.canvas.width,s.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:rt,disable:_t,bindFramebuffer:It,drawBuffers:At,useProgram:jt,setBlending:le,setMaterial:Bt,setFlipSided:Lt,setCullFace:yt,setLineWidth:ce,setPolygonOffset:Mt,setScissorTest:kt,activeTexture:Se,bindTexture:de,unbindTexture:A,compressedTexImage2D:x,compressedTexImage3D:B,texImage2D:Tt,texImage3D:it,updateUBOMapping:q,uniformBlockBinding:O,texStorage2D:ht,texStorage3D:Et,texSubImage2D:Z,texSubImage3D:ot,compressedTexSubImage2D:W,compressedTexSubImage3D:St,scissor:pt,viewport:V,reset:k}}function $g(s,t,e,n,i,r,o){const a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new xt,h=new WeakMap;let u;const d=new WeakMap;let f=!1;try{f=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function m(A,x){return f?new OffscreenCanvas(A,x):Ar("canvas")}function _(A,x,B){let Z=1;const ot=de(A);if((ot.width>B||ot.height>B)&&(Z=B/Math.max(ot.width,ot.height)),Z<1)if(typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&A instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&A instanceof ImageBitmap||typeof VideoFrame<"u"&&A instanceof VideoFrame){const W=Math.floor(Z*ot.width),St=Math.floor(Z*ot.height);u===void 0&&(u=m(W,St));const ht=x?m(W,St):u;return ht.width=W,ht.height=St,ht.getContext("2d").drawImage(A,0,0,W,St),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+ot.width+"x"+ot.height+") to ("+W+"x"+St+")."),ht}else return"data"in A&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+ot.width+"x"+ot.height+")."),A;return A}function g(A){return A.generateMipmaps}function p(A){s.generateMipmap(A)}function y(A){return A.isWebGLCubeRenderTarget?s.TEXTURE_CUBE_MAP:A.isWebGL3DRenderTarget?s.TEXTURE_3D:A.isWebGLArrayRenderTarget||A.isCompressedArrayTexture?s.TEXTURE_2D_ARRAY:s.TEXTURE_2D}function b(A,x,B,Z,ot=!1){if(A!==null){if(s[A]!==void 0)return s[A];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+A+"'")}let W=x;if(x===s.RED&&(B===s.FLOAT&&(W=s.R32F),B===s.HALF_FLOAT&&(W=s.R16F),B===s.UNSIGNED_BYTE&&(W=s.R8)),x===s.RED_INTEGER&&(B===s.UNSIGNED_BYTE&&(W=s.R8UI),B===s.UNSIGNED_SHORT&&(W=s.R16UI),B===s.UNSIGNED_INT&&(W=s.R32UI),B===s.BYTE&&(W=s.R8I),B===s.SHORT&&(W=s.R16I),B===s.INT&&(W=s.R32I)),x===s.RG&&(B===s.FLOAT&&(W=s.RG32F),B===s.HALF_FLOAT&&(W=s.RG16F),B===s.UNSIGNED_BYTE&&(W=s.RG8)),x===s.RG_INTEGER&&(B===s.UNSIGNED_BYTE&&(W=s.RG8UI),B===s.UNSIGNED_SHORT&&(W=s.RG16UI),B===s.UNSIGNED_INT&&(W=s.RG32UI),B===s.BYTE&&(W=s.RG8I),B===s.SHORT&&(W=s.RG16I),B===s.INT&&(W=s.RG32I)),x===s.RGB_INTEGER&&(B===s.UNSIGNED_BYTE&&(W=s.RGB8UI),B===s.UNSIGNED_SHORT&&(W=s.RGB16UI),B===s.UNSIGNED_INT&&(W=s.RGB32UI),B===s.BYTE&&(W=s.RGB8I),B===s.SHORT&&(W=s.RGB16I),B===s.INT&&(W=s.RGB32I)),x===s.RGBA_INTEGER&&(B===s.UNSIGNED_BYTE&&(W=s.RGBA8UI),B===s.UNSIGNED_SHORT&&(W=s.RGBA16UI),B===s.UNSIGNED_INT&&(W=s.RGBA32UI),B===s.BYTE&&(W=s.RGBA8I),B===s.SHORT&&(W=s.RGBA16I),B===s.INT&&(W=s.RGBA32I)),x===s.RGB&&(B===s.UNSIGNED_INT_5_9_9_9_REV&&(W=s.RGB9_E5),B===s.UNSIGNED_INT_10F_11F_11F_REV&&(W=s.R11F_G11F_B10F)),x===s.RGBA){const St=ot?wr:te.getTransfer(Z);B===s.FLOAT&&(W=s.RGBA32F),B===s.HALF_FLOAT&&(W=s.RGBA16F),B===s.UNSIGNED_BYTE&&(W=St===oe?s.SRGB8_ALPHA8:s.RGBA8),B===s.UNSIGNED_SHORT_4_4_4_4&&(W=s.RGBA4),B===s.UNSIGNED_SHORT_5_5_5_1&&(W=s.RGB5_A1)}return(W===s.R16F||W===s.R32F||W===s.RG16F||W===s.RG32F||W===s.RGBA16F||W===s.RGBA32F)&&t.get("EXT_color_buffer_float"),W}function v(A,x){let B;return A?x===null||x===hi||x===bs?B=s.DEPTH24_STENCIL8:x===xn?B=s.DEPTH32F_STENCIL8:x===Ss&&(B=s.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):x===null||x===hi||x===bs?B=s.DEPTH_COMPONENT24:x===xn?B=s.DEPTH_COMPONENT32F:x===Ss&&(B=s.DEPTH_COMPONENT16),B}function R(A,x){return g(A)===!0||A.isFramebufferTexture&&A.minFilter!==en&&A.minFilter!==vn?Math.log2(Math.max(x.width,x.height))+1:A.mipmaps!==void 0&&A.mipmaps.length>0?A.mipmaps.length:A.isCompressedTexture&&Array.isArray(A.image)?x.mipmaps.length:1}function C(A){const x=A.target;x.removeEventListener("dispose",C),L(x),x.isVideoTexture&&h.delete(x)}function I(A){const x=A.target;x.removeEventListener("dispose",I),M(x)}function L(A){const x=n.get(A);if(x.__webglInit===void 0)return;const B=A.source,Z=d.get(B);if(Z){const ot=Z[x.__cacheKey];ot.usedTimes--,ot.usedTimes===0&&E(A),Object.keys(Z).length===0&&d.delete(B)}n.remove(A)}function E(A){const x=n.get(A);s.deleteTexture(x.__webglTexture);const B=A.source,Z=d.get(B);delete Z[x.__cacheKey],o.memory.textures--}function M(A){const x=n.get(A);if(A.depthTexture&&(A.depthTexture.dispose(),n.remove(A.depthTexture)),A.isWebGLCubeRenderTarget)for(let Z=0;Z<6;Z++){if(Array.isArray(x.__webglFramebuffer[Z]))for(let ot=0;ot<x.__webglFramebuffer[Z].length;ot++)s.deleteFramebuffer(x.__webglFramebuffer[Z][ot]);else s.deleteFramebuffer(x.__webglFramebuffer[Z]);x.__webglDepthbuffer&&s.deleteRenderbuffer(x.__webglDepthbuffer[Z])}else{if(Array.isArray(x.__webglFramebuffer))for(let Z=0;Z<x.__webglFramebuffer.length;Z++)s.deleteFramebuffer(x.__webglFramebuffer[Z]);else s.deleteFramebuffer(x.__webglFramebuffer);if(x.__webglDepthbuffer&&s.deleteRenderbuffer(x.__webglDepthbuffer),x.__webglMultisampledFramebuffer&&s.deleteFramebuffer(x.__webglMultisampledFramebuffer),x.__webglColorRenderbuffer)for(let Z=0;Z<x.__webglColorRenderbuffer.length;Z++)x.__webglColorRenderbuffer[Z]&&s.deleteRenderbuffer(x.__webglColorRenderbuffer[Z]);x.__webglDepthRenderbuffer&&s.deleteRenderbuffer(x.__webglDepthRenderbuffer)}const B=A.textures;for(let Z=0,ot=B.length;Z<ot;Z++){const W=n.get(B[Z]);W.__webglTexture&&(s.deleteTexture(W.__webglTexture),o.memory.textures--),n.remove(B[Z])}n.remove(A)}let D=0;function F(){D=0}function X(){const A=D;return A>=i.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+A+" texture units while this GPU supports only "+i.maxTextures),D+=1,A}function Q(A){const x=[];return x.push(A.wrapS),x.push(A.wrapT),x.push(A.wrapR||0),x.push(A.magFilter),x.push(A.minFilter),x.push(A.anisotropy),x.push(A.internalFormat),x.push(A.format),x.push(A.type),x.push(A.generateMipmaps),x.push(A.premultiplyAlpha),x.push(A.flipY),x.push(A.unpackAlignment),x.push(A.colorSpace),x.join()}function $(A,x){const B=n.get(A);if(A.isVideoTexture&&kt(A),A.isRenderTargetTexture===!1&&A.isExternalTexture!==!0&&A.version>0&&B.__version!==A.version){const Z=A.image;if(Z===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(Z.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{et(B,A,x);return}}else A.isExternalTexture&&(B.__webglTexture=A.sourceTexture?A.sourceTexture:null);e.bindTexture(s.TEXTURE_2D,B.__webglTexture,s.TEXTURE0+x)}function tt(A,x){const B=n.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&B.__version!==A.version){et(B,A,x);return}e.bindTexture(s.TEXTURE_2D_ARRAY,B.__webglTexture,s.TEXTURE0+x)}function st(A,x){const B=n.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&B.__version!==A.version){et(B,A,x);return}e.bindTexture(s.TEXTURE_3D,B.__webglTexture,s.TEXTURE0+x)}function j(A,x){const B=n.get(A);if(A.version>0&&B.__version!==A.version){rt(B,A,x);return}e.bindTexture(s.TEXTURE_CUBE_MAP,B.__webglTexture,s.TEXTURE0+x)}const dt={[Sr]:s.REPEAT,[Gn]:s.CLAMP_TO_EDGE,[Ho]:s.MIRRORED_REPEAT},gt={[en]:s.NEAREST,[ou]:s.NEAREST_MIPMAP_NEAREST,[Fs]:s.NEAREST_MIPMAP_LINEAR,[vn]:s.LINEAR,[Hr]:s.LINEAR_MIPMAP_NEAREST,[li]:s.LINEAR_MIPMAP_LINEAR},wt={[uu]:s.NEVER,[_u]:s.ALWAYS,[du]:s.LESS,[Oc]:s.LEQUAL,[fu]:s.EQUAL,[gu]:s.GEQUAL,[pu]:s.GREATER,[mu]:s.NOTEQUAL};function Ht(A,x){if(x.type===xn&&t.has("OES_texture_float_linear")===!1&&(x.magFilter===vn||x.magFilter===Hr||x.magFilter===Fs||x.magFilter===li||x.minFilter===vn||x.minFilter===Hr||x.minFilter===Fs||x.minFilter===li)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),s.texParameteri(A,s.TEXTURE_WRAP_S,dt[x.wrapS]),s.texParameteri(A,s.TEXTURE_WRAP_T,dt[x.wrapT]),(A===s.TEXTURE_3D||A===s.TEXTURE_2D_ARRAY)&&s.texParameteri(A,s.TEXTURE_WRAP_R,dt[x.wrapR]),s.texParameteri(A,s.TEXTURE_MAG_FILTER,gt[x.magFilter]),s.texParameteri(A,s.TEXTURE_MIN_FILTER,gt[x.minFilter]),x.compareFunction&&(s.texParameteri(A,s.TEXTURE_COMPARE_MODE,s.COMPARE_REF_TO_TEXTURE),s.texParameteri(A,s.TEXTURE_COMPARE_FUNC,wt[x.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(x.magFilter===en||x.minFilter!==Fs&&x.minFilter!==li||x.type===xn&&t.has("OES_texture_float_linear")===!1)return;if(x.anisotropy>1||n.get(x).__currentAnisotropy){const B=t.get("EXT_texture_filter_anisotropic");s.texParameterf(A,B.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(x.anisotropy,i.getMaxAnisotropy())),n.get(x).__currentAnisotropy=x.anisotropy}}}function se(A,x){let B=!1;A.__webglInit===void 0&&(A.__webglInit=!0,x.addEventListener("dispose",C));const Z=x.source;let ot=d.get(Z);ot===void 0&&(ot={},d.set(Z,ot));const W=Q(x);if(W!==A.__cacheKey){ot[W]===void 0&&(ot[W]={texture:s.createTexture(),usedTimes:0},o.memory.textures++,B=!0),ot[W].usedTimes++;const St=ot[A.__cacheKey];St!==void 0&&(ot[A.__cacheKey].usedTimes--,St.usedTimes===0&&E(x)),A.__cacheKey=W,A.__webglTexture=ot[W].texture}return B}function ae(A,x,B){return Math.floor(Math.floor(A/B)/x)}function qt(A,x,B,Z){const W=A.updateRanges;if(W.length===0)e.texSubImage2D(s.TEXTURE_2D,0,0,0,x.width,x.height,B,Z,x.data);else{W.sort((it,pt)=>it.start-pt.start);let St=0;for(let it=1;it<W.length;it++){const pt=W[St],V=W[it],q=pt.start+pt.count,O=ae(V.start,x.width,4),k=ae(pt.start,x.width,4);V.start<=q+1&&O===k&&ae(V.start+V.count-1,x.width,4)===O?pt.count=Math.max(pt.count,V.start+V.count-pt.start):(++St,W[St]=V)}W.length=St+1;const ht=s.getParameter(s.UNPACK_ROW_LENGTH),Et=s.getParameter(s.UNPACK_SKIP_PIXELS),Tt=s.getParameter(s.UNPACK_SKIP_ROWS);s.pixelStorei(s.UNPACK_ROW_LENGTH,x.width);for(let it=0,pt=W.length;it<pt;it++){const V=W[it],q=Math.floor(V.start/4),O=Math.ceil(V.count/4),k=q%x.width,T=Math.floor(q/x.width),K=O,nt=1;s.pixelStorei(s.UNPACK_SKIP_PIXELS,k),s.pixelStorei(s.UNPACK_SKIP_ROWS,T),e.texSubImage2D(s.TEXTURE_2D,0,k,T,K,nt,B,Z,x.data)}A.clearUpdateRanges(),s.pixelStorei(s.UNPACK_ROW_LENGTH,ht),s.pixelStorei(s.UNPACK_SKIP_PIXELS,Et),s.pixelStorei(s.UNPACK_SKIP_ROWS,Tt)}}function et(A,x,B){let Z=s.TEXTURE_2D;(x.isDataArrayTexture||x.isCompressedArrayTexture)&&(Z=s.TEXTURE_2D_ARRAY),x.isData3DTexture&&(Z=s.TEXTURE_3D);const ot=se(A,x),W=x.source;e.bindTexture(Z,A.__webglTexture,s.TEXTURE0+B);const St=n.get(W);if(W.version!==St.__version||ot===!0){e.activeTexture(s.TEXTURE0+B);const ht=te.getPrimaries(te.workingColorSpace),Et=x.colorSpace===Vn?null:te.getPrimaries(x.colorSpace),Tt=x.colorSpace===Vn||ht===Et?s.NONE:s.BROWSER_DEFAULT_WEBGL;s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,x.flipY),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,x.premultiplyAlpha),s.pixelStorei(s.UNPACK_ALIGNMENT,x.unpackAlignment),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,Tt);let it=_(x.image,!1,i.maxTextureSize);it=Se(x,it);const pt=r.convert(x.format,x.colorSpace),V=r.convert(x.type);let q=b(x.internalFormat,pt,V,x.colorSpace,x.isVideoTexture);Ht(Z,x);let O;const k=x.mipmaps,T=x.isVideoTexture!==!0,K=St.__version===void 0||ot===!0,nt=W.dataReady,lt=R(x,it);if(x.isDepthTexture)q=v(x.format===ws,x.type),K&&(T?e.texStorage2D(s.TEXTURE_2D,1,q,it.width,it.height):e.texImage2D(s.TEXTURE_2D,0,q,it.width,it.height,0,pt,V,null));else if(x.isDataTexture)if(k.length>0){T&&K&&e.texStorage2D(s.TEXTURE_2D,lt,q,k[0].width,k[0].height);for(let Y=0,z=k.length;Y<z;Y++)O=k[Y],T?nt&&e.texSubImage2D(s.TEXTURE_2D,Y,0,0,O.width,O.height,pt,V,O.data):e.texImage2D(s.TEXTURE_2D,Y,q,O.width,O.height,0,pt,V,O.data);x.generateMipmaps=!1}else T?(K&&e.texStorage2D(s.TEXTURE_2D,lt,q,it.width,it.height),nt&&qt(x,it,pt,V)):e.texImage2D(s.TEXTURE_2D,0,q,it.width,it.height,0,pt,V,it.data);else if(x.isCompressedTexture)if(x.isCompressedArrayTexture){T&&K&&e.texStorage3D(s.TEXTURE_2D_ARRAY,lt,q,k[0].width,k[0].height,it.depth);for(let Y=0,z=k.length;Y<z;Y++)if(O=k[Y],x.format!==cn)if(pt!==null)if(T){if(nt)if(x.layerUpdates.size>0){const ut=Hl(O.width,O.height,x.format,x.type);for(const Rt of x.layerUpdates){const zt=O.data.subarray(Rt*ut/O.data.BYTES_PER_ELEMENT,(Rt+1)*ut/O.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,Y,0,0,Rt,O.width,O.height,1,pt,zt)}x.clearLayerUpdates()}else e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,Y,0,0,0,O.width,O.height,it.depth,pt,O.data)}else e.compressedTexImage3D(s.TEXTURE_2D_ARRAY,Y,q,O.width,O.height,it.depth,0,O.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else T?nt&&e.texSubImage3D(s.TEXTURE_2D_ARRAY,Y,0,0,0,O.width,O.height,it.depth,pt,V,O.data):e.texImage3D(s.TEXTURE_2D_ARRAY,Y,q,O.width,O.height,it.depth,0,pt,V,O.data)}else{T&&K&&e.texStorage2D(s.TEXTURE_2D,lt,q,k[0].width,k[0].height);for(let Y=0,z=k.length;Y<z;Y++)O=k[Y],x.format!==cn?pt!==null?T?nt&&e.compressedTexSubImage2D(s.TEXTURE_2D,Y,0,0,O.width,O.height,pt,O.data):e.compressedTexImage2D(s.TEXTURE_2D,Y,q,O.width,O.height,0,O.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):T?nt&&e.texSubImage2D(s.TEXTURE_2D,Y,0,0,O.width,O.height,pt,V,O.data):e.texImage2D(s.TEXTURE_2D,Y,q,O.width,O.height,0,pt,V,O.data)}else if(x.isDataArrayTexture)if(T){if(K&&e.texStorage3D(s.TEXTURE_2D_ARRAY,lt,q,it.width,it.height,it.depth),nt)if(x.layerUpdates.size>0){const Y=Hl(it.width,it.height,x.format,x.type);for(const z of x.layerUpdates){const ut=it.data.subarray(z*Y/it.data.BYTES_PER_ELEMENT,(z+1)*Y/it.data.BYTES_PER_ELEMENT);e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,z,it.width,it.height,1,pt,V,ut)}x.clearLayerUpdates()}else e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,0,it.width,it.height,it.depth,pt,V,it.data)}else e.texImage3D(s.TEXTURE_2D_ARRAY,0,q,it.width,it.height,it.depth,0,pt,V,it.data);else if(x.isData3DTexture)T?(K&&e.texStorage3D(s.TEXTURE_3D,lt,q,it.width,it.height,it.depth),nt&&e.texSubImage3D(s.TEXTURE_3D,0,0,0,0,it.width,it.height,it.depth,pt,V,it.data)):e.texImage3D(s.TEXTURE_3D,0,q,it.width,it.height,it.depth,0,pt,V,it.data);else if(x.isFramebufferTexture){if(K)if(T)e.texStorage2D(s.TEXTURE_2D,lt,q,it.width,it.height);else{let Y=it.width,z=it.height;for(let ut=0;ut<lt;ut++)e.texImage2D(s.TEXTURE_2D,ut,q,Y,z,0,pt,V,null),Y>>=1,z>>=1}}else if(k.length>0){if(T&&K){const Y=de(k[0]);e.texStorage2D(s.TEXTURE_2D,lt,q,Y.width,Y.height)}for(let Y=0,z=k.length;Y<z;Y++)O=k[Y],T?nt&&e.texSubImage2D(s.TEXTURE_2D,Y,0,0,pt,V,O):e.texImage2D(s.TEXTURE_2D,Y,q,pt,V,O);x.generateMipmaps=!1}else if(T){if(K){const Y=de(it);e.texStorage2D(s.TEXTURE_2D,lt,q,Y.width,Y.height)}nt&&e.texSubImage2D(s.TEXTURE_2D,0,0,0,pt,V,it)}else e.texImage2D(s.TEXTURE_2D,0,q,pt,V,it);g(x)&&p(Z),St.__version=W.version,x.onUpdate&&x.onUpdate(x)}A.__version=x.version}function rt(A,x,B){if(x.image.length!==6)return;const Z=se(A,x),ot=x.source;e.bindTexture(s.TEXTURE_CUBE_MAP,A.__webglTexture,s.TEXTURE0+B);const W=n.get(ot);if(ot.version!==W.__version||Z===!0){e.activeTexture(s.TEXTURE0+B);const St=te.getPrimaries(te.workingColorSpace),ht=x.colorSpace===Vn?null:te.getPrimaries(x.colorSpace),Et=x.colorSpace===Vn||St===ht?s.NONE:s.BROWSER_DEFAULT_WEBGL;s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,x.flipY),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,x.premultiplyAlpha),s.pixelStorei(s.UNPACK_ALIGNMENT,x.unpackAlignment),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,Et);const Tt=x.isCompressedTexture||x.image[0].isCompressedTexture,it=x.image[0]&&x.image[0].isDataTexture,pt=[];for(let z=0;z<6;z++)!Tt&&!it?pt[z]=_(x.image[z],!0,i.maxCubemapSize):pt[z]=it?x.image[z].image:x.image[z],pt[z]=Se(x,pt[z]);const V=pt[0],q=r.convert(x.format,x.colorSpace),O=r.convert(x.type),k=b(x.internalFormat,q,O,x.colorSpace),T=x.isVideoTexture!==!0,K=W.__version===void 0||Z===!0,nt=ot.dataReady;let lt=R(x,V);Ht(s.TEXTURE_CUBE_MAP,x);let Y;if(Tt){T&&K&&e.texStorage2D(s.TEXTURE_CUBE_MAP,lt,k,V.width,V.height);for(let z=0;z<6;z++){Y=pt[z].mipmaps;for(let ut=0;ut<Y.length;ut++){const Rt=Y[ut];x.format!==cn?q!==null?T?nt&&e.compressedTexSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+z,ut,0,0,Rt.width,Rt.height,q,Rt.data):e.compressedTexImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+z,ut,k,Rt.width,Rt.height,0,Rt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):T?nt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+z,ut,0,0,Rt.width,Rt.height,q,O,Rt.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+z,ut,k,Rt.width,Rt.height,0,q,O,Rt.data)}}}else{if(Y=x.mipmaps,T&&K){Y.length>0&&lt++;const z=de(pt[0]);e.texStorage2D(s.TEXTURE_CUBE_MAP,lt,k,z.width,z.height)}for(let z=0;z<6;z++)if(it){T?nt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+z,0,0,0,pt[z].width,pt[z].height,q,O,pt[z].data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+z,0,k,pt[z].width,pt[z].height,0,q,O,pt[z].data);for(let ut=0;ut<Y.length;ut++){const zt=Y[ut].image[z].image;T?nt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+z,ut+1,0,0,zt.width,zt.height,q,O,zt.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+z,ut+1,k,zt.width,zt.height,0,q,O,zt.data)}}else{T?nt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+z,0,0,0,q,O,pt[z]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+z,0,k,q,O,pt[z]);for(let ut=0;ut<Y.length;ut++){const Rt=Y[ut];T?nt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+z,ut+1,0,0,q,O,Rt.image[z]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+z,ut+1,k,q,O,Rt.image[z])}}}g(x)&&p(s.TEXTURE_CUBE_MAP),W.__version=ot.version,x.onUpdate&&x.onUpdate(x)}A.__version=x.version}function _t(A,x,B,Z,ot,W){const St=r.convert(B.format,B.colorSpace),ht=r.convert(B.type),Et=b(B.internalFormat,St,ht,B.colorSpace),Tt=n.get(x),it=n.get(B);if(it.__renderTarget=x,!Tt.__hasExternalTextures){const pt=Math.max(1,x.width>>W),V=Math.max(1,x.height>>W);ot===s.TEXTURE_3D||ot===s.TEXTURE_2D_ARRAY?e.texImage3D(ot,W,Et,pt,V,x.depth,0,St,ht,null):e.texImage2D(ot,W,Et,pt,V,0,St,ht,null)}e.bindFramebuffer(s.FRAMEBUFFER,A),Mt(x)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,Z,ot,it.__webglTexture,0,ce(x)):(ot===s.TEXTURE_2D||ot>=s.TEXTURE_CUBE_MAP_POSITIVE_X&&ot<=s.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&s.framebufferTexture2D(s.FRAMEBUFFER,Z,ot,it.__webglTexture,W),e.bindFramebuffer(s.FRAMEBUFFER,null)}function It(A,x,B){if(s.bindRenderbuffer(s.RENDERBUFFER,A),x.depthBuffer){const Z=x.depthTexture,ot=Z&&Z.isDepthTexture?Z.type:null,W=v(x.stencilBuffer,ot),St=x.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,ht=ce(x);Mt(x)?a.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,ht,W,x.width,x.height):B?s.renderbufferStorageMultisample(s.RENDERBUFFER,ht,W,x.width,x.height):s.renderbufferStorage(s.RENDERBUFFER,W,x.width,x.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,St,s.RENDERBUFFER,A)}else{const Z=x.textures;for(let ot=0;ot<Z.length;ot++){const W=Z[ot],St=r.convert(W.format,W.colorSpace),ht=r.convert(W.type),Et=b(W.internalFormat,St,ht,W.colorSpace),Tt=ce(x);B&&Mt(x)===!1?s.renderbufferStorageMultisample(s.RENDERBUFFER,Tt,Et,x.width,x.height):Mt(x)?a.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,Tt,Et,x.width,x.height):s.renderbufferStorage(s.RENDERBUFFER,Et,x.width,x.height)}}s.bindRenderbuffer(s.RENDERBUFFER,null)}function At(A,x){if(x&&x.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(s.FRAMEBUFFER,A),!(x.depthTexture&&x.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const Z=n.get(x.depthTexture);Z.__renderTarget=x,(!Z.__webglTexture||x.depthTexture.image.width!==x.width||x.depthTexture.image.height!==x.height)&&(x.depthTexture.image.width=x.width,x.depthTexture.image.height=x.height,x.depthTexture.needsUpdate=!0),$(x.depthTexture,0);const ot=Z.__webglTexture,W=ce(x);if(x.depthTexture.format===Es)Mt(x)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,s.DEPTH_ATTACHMENT,s.TEXTURE_2D,ot,0,W):s.framebufferTexture2D(s.FRAMEBUFFER,s.DEPTH_ATTACHMENT,s.TEXTURE_2D,ot,0);else if(x.depthTexture.format===ws)Mt(x)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,s.DEPTH_STENCIL_ATTACHMENT,s.TEXTURE_2D,ot,0,W):s.framebufferTexture2D(s.FRAMEBUFFER,s.DEPTH_STENCIL_ATTACHMENT,s.TEXTURE_2D,ot,0);else throw new Error("Unknown depthTexture format")}function jt(A){const x=n.get(A),B=A.isWebGLCubeRenderTarget===!0;if(x.__boundDepthTexture!==A.depthTexture){const Z=A.depthTexture;if(x.__depthDisposeCallback&&x.__depthDisposeCallback(),Z){const ot=()=>{delete x.__boundDepthTexture,delete x.__depthDisposeCallback,Z.removeEventListener("dispose",ot)};Z.addEventListener("dispose",ot),x.__depthDisposeCallback=ot}x.__boundDepthTexture=Z}if(A.depthTexture&&!x.__autoAllocateDepthBuffer){if(B)throw new Error("target.depthTexture not supported in Cube render targets");const Z=A.texture.mipmaps;Z&&Z.length>0?At(x.__webglFramebuffer[0],A):At(x.__webglFramebuffer,A)}else if(B){x.__webglDepthbuffer=[];for(let Z=0;Z<6;Z++)if(e.bindFramebuffer(s.FRAMEBUFFER,x.__webglFramebuffer[Z]),x.__webglDepthbuffer[Z]===void 0)x.__webglDepthbuffer[Z]=s.createRenderbuffer(),It(x.__webglDepthbuffer[Z],A,!1);else{const ot=A.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,W=x.__webglDepthbuffer[Z];s.bindRenderbuffer(s.RENDERBUFFER,W),s.framebufferRenderbuffer(s.FRAMEBUFFER,ot,s.RENDERBUFFER,W)}}else{const Z=A.texture.mipmaps;if(Z&&Z.length>0?e.bindFramebuffer(s.FRAMEBUFFER,x.__webglFramebuffer[0]):e.bindFramebuffer(s.FRAMEBUFFER,x.__webglFramebuffer),x.__webglDepthbuffer===void 0)x.__webglDepthbuffer=s.createRenderbuffer(),It(x.__webglDepthbuffer,A,!1);else{const ot=A.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,W=x.__webglDepthbuffer;s.bindRenderbuffer(s.RENDERBUFFER,W),s.framebufferRenderbuffer(s.FRAMEBUFFER,ot,s.RENDERBUFFER,W)}}e.bindFramebuffer(s.FRAMEBUFFER,null)}function ee(A,x,B){const Z=n.get(A);x!==void 0&&_t(Z.__webglFramebuffer,A,A.texture,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,0),B!==void 0&&jt(A)}function P(A){const x=A.texture,B=n.get(A),Z=n.get(x);A.addEventListener("dispose",I);const ot=A.textures,W=A.isWebGLCubeRenderTarget===!0,St=ot.length>1;if(St||(Z.__webglTexture===void 0&&(Z.__webglTexture=s.createTexture()),Z.__version=x.version,o.memory.textures++),W){B.__webglFramebuffer=[];for(let ht=0;ht<6;ht++)if(x.mipmaps&&x.mipmaps.length>0){B.__webglFramebuffer[ht]=[];for(let Et=0;Et<x.mipmaps.length;Et++)B.__webglFramebuffer[ht][Et]=s.createFramebuffer()}else B.__webglFramebuffer[ht]=s.createFramebuffer()}else{if(x.mipmaps&&x.mipmaps.length>0){B.__webglFramebuffer=[];for(let ht=0;ht<x.mipmaps.length;ht++)B.__webglFramebuffer[ht]=s.createFramebuffer()}else B.__webglFramebuffer=s.createFramebuffer();if(St)for(let ht=0,Et=ot.length;ht<Et;ht++){const Tt=n.get(ot[ht]);Tt.__webglTexture===void 0&&(Tt.__webglTexture=s.createTexture(),o.memory.textures++)}if(A.samples>0&&Mt(A)===!1){B.__webglMultisampledFramebuffer=s.createFramebuffer(),B.__webglColorRenderbuffer=[],e.bindFramebuffer(s.FRAMEBUFFER,B.__webglMultisampledFramebuffer);for(let ht=0;ht<ot.length;ht++){const Et=ot[ht];B.__webglColorRenderbuffer[ht]=s.createRenderbuffer(),s.bindRenderbuffer(s.RENDERBUFFER,B.__webglColorRenderbuffer[ht]);const Tt=r.convert(Et.format,Et.colorSpace),it=r.convert(Et.type),pt=b(Et.internalFormat,Tt,it,Et.colorSpace,A.isXRRenderTarget===!0),V=ce(A);s.renderbufferStorageMultisample(s.RENDERBUFFER,V,pt,A.width,A.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+ht,s.RENDERBUFFER,B.__webglColorRenderbuffer[ht])}s.bindRenderbuffer(s.RENDERBUFFER,null),A.depthBuffer&&(B.__webglDepthRenderbuffer=s.createRenderbuffer(),It(B.__webglDepthRenderbuffer,A,!0)),e.bindFramebuffer(s.FRAMEBUFFER,null)}}if(W){e.bindTexture(s.TEXTURE_CUBE_MAP,Z.__webglTexture),Ht(s.TEXTURE_CUBE_MAP,x);for(let ht=0;ht<6;ht++)if(x.mipmaps&&x.mipmaps.length>0)for(let Et=0;Et<x.mipmaps.length;Et++)_t(B.__webglFramebuffer[ht][Et],A,x,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+ht,Et);else _t(B.__webglFramebuffer[ht],A,x,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+ht,0);g(x)&&p(s.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(St){for(let ht=0,Et=ot.length;ht<Et;ht++){const Tt=ot[ht],it=n.get(Tt);let pt=s.TEXTURE_2D;(A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)&&(pt=A.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),e.bindTexture(pt,it.__webglTexture),Ht(pt,Tt),_t(B.__webglFramebuffer,A,Tt,s.COLOR_ATTACHMENT0+ht,pt,0),g(Tt)&&p(pt)}e.unbindTexture()}else{let ht=s.TEXTURE_2D;if((A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)&&(ht=A.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),e.bindTexture(ht,Z.__webglTexture),Ht(ht,x),x.mipmaps&&x.mipmaps.length>0)for(let Et=0;Et<x.mipmaps.length;Et++)_t(B.__webglFramebuffer[Et],A,x,s.COLOR_ATTACHMENT0,ht,Et);else _t(B.__webglFramebuffer,A,x,s.COLOR_ATTACHMENT0,ht,0);g(x)&&p(ht),e.unbindTexture()}A.depthBuffer&&jt(A)}function le(A){const x=A.textures;for(let B=0,Z=x.length;B<Z;B++){const ot=x[B];if(g(ot)){const W=y(A),St=n.get(ot).__webglTexture;e.bindTexture(W,St),p(W),e.unbindTexture()}}}const Bt=[],Lt=[];function yt(A){if(A.samples>0){if(Mt(A)===!1){const x=A.textures,B=A.width,Z=A.height;let ot=s.COLOR_BUFFER_BIT;const W=A.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,St=n.get(A),ht=x.length>1;if(ht)for(let Tt=0;Tt<x.length;Tt++)e.bindFramebuffer(s.FRAMEBUFFER,St.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+Tt,s.RENDERBUFFER,null),e.bindFramebuffer(s.FRAMEBUFFER,St.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+Tt,s.TEXTURE_2D,null,0);e.bindFramebuffer(s.READ_FRAMEBUFFER,St.__webglMultisampledFramebuffer);const Et=A.texture.mipmaps;Et&&Et.length>0?e.bindFramebuffer(s.DRAW_FRAMEBUFFER,St.__webglFramebuffer[0]):e.bindFramebuffer(s.DRAW_FRAMEBUFFER,St.__webglFramebuffer);for(let Tt=0;Tt<x.length;Tt++){if(A.resolveDepthBuffer&&(A.depthBuffer&&(ot|=s.DEPTH_BUFFER_BIT),A.stencilBuffer&&A.resolveStencilBuffer&&(ot|=s.STENCIL_BUFFER_BIT)),ht){s.framebufferRenderbuffer(s.READ_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.RENDERBUFFER,St.__webglColorRenderbuffer[Tt]);const it=n.get(x[Tt]).__webglTexture;s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,it,0)}s.blitFramebuffer(0,0,B,Z,0,0,B,Z,ot,s.NEAREST),l===!0&&(Bt.length=0,Lt.length=0,Bt.push(s.COLOR_ATTACHMENT0+Tt),A.depthBuffer&&A.resolveDepthBuffer===!1&&(Bt.push(W),Lt.push(W),s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,Lt)),s.invalidateFramebuffer(s.READ_FRAMEBUFFER,Bt))}if(e.bindFramebuffer(s.READ_FRAMEBUFFER,null),e.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),ht)for(let Tt=0;Tt<x.length;Tt++){e.bindFramebuffer(s.FRAMEBUFFER,St.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+Tt,s.RENDERBUFFER,St.__webglColorRenderbuffer[Tt]);const it=n.get(x[Tt]).__webglTexture;e.bindFramebuffer(s.FRAMEBUFFER,St.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+Tt,s.TEXTURE_2D,it,0)}e.bindFramebuffer(s.DRAW_FRAMEBUFFER,St.__webglMultisampledFramebuffer)}else if(A.depthBuffer&&A.resolveDepthBuffer===!1&&l){const x=A.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,[x])}}}function ce(A){return Math.min(i.maxSamples,A.samples)}function Mt(A){const x=n.get(A);return A.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&x.__useRenderToTexture!==!1}function kt(A){const x=o.render.frame;h.get(A)!==x&&(h.set(A,x),A.update())}function Se(A,x){const B=A.colorSpace,Z=A.format,ot=A.type;return A.isCompressedTexture===!0||A.isVideoTexture===!0||B!==ji&&B!==Vn&&(te.getTransfer(B)===oe?(Z!==cn||ot!==Sn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",B)),x}function de(A){return typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement?(c.width=A.naturalWidth||A.width,c.height=A.naturalHeight||A.height):typeof VideoFrame<"u"&&A instanceof VideoFrame?(c.width=A.displayWidth,c.height=A.displayHeight):(c.width=A.width,c.height=A.height),c}this.allocateTextureUnit=X,this.resetTextureUnits=F,this.setTexture2D=$,this.setTexture2DArray=tt,this.setTexture3D=st,this.setTextureCube=j,this.rebindTextures=ee,this.setupRenderTarget=P,this.updateRenderTargetMipmap=le,this.updateMultisampleRenderTarget=yt,this.setupDepthRenderbuffer=jt,this.setupFrameBufferTexture=_t,this.useMultisampledRTT=Mt}function Jg(s,t){function e(n,i=Vn){let r;const o=te.getTransfer(i);if(n===Sn)return s.UNSIGNED_BYTE;if(n===Aa)return s.UNSIGNED_SHORT_4_4_4_4;if(n===Ra)return s.UNSIGNED_SHORT_5_5_5_1;if(n===Rc)return s.UNSIGNED_INT_5_9_9_9_REV;if(n===Cc)return s.UNSIGNED_INT_10F_11F_11F_REV;if(n===Tc)return s.BYTE;if(n===Ac)return s.SHORT;if(n===Ss)return s.UNSIGNED_SHORT;if(n===Ta)return s.INT;if(n===hi)return s.UNSIGNED_INT;if(n===xn)return s.FLOAT;if(n===Us)return s.HALF_FLOAT;if(n===Lc)return s.ALPHA;if(n===Pc)return s.RGB;if(n===cn)return s.RGBA;if(n===Es)return s.DEPTH_COMPONENT;if(n===ws)return s.DEPTH_STENCIL;if(n===Ic)return s.RED;if(n===Ca)return s.RED_INTEGER;if(n===Dc)return s.RG;if(n===La)return s.RG_INTEGER;if(n===Pa)return s.RGBA_INTEGER;if(n===gr||n===_r||n===vr||n===xr)if(o===oe)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===gr)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===_r)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===vr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===xr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===gr)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===_r)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===vr)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===xr)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Go||n===Wo||n===Xo||n===qo)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Go)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Wo)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Xo)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===qo)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Yo||n===jo||n===$o)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Yo||n===jo)return o===oe?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===$o)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===Jo||n===Zo||n===Ko||n===Qo||n===ta||n===ea||n===na||n===ia||n===sa||n===ra||n===oa||n===aa||n===la||n===ca)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Jo)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Zo)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Ko)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Qo)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===ta)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===ea)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===na)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===ia)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===sa)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===ra)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===oa)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===aa)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===la)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===ca)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===ha||n===ua||n===da)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===ha)return o===oe?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===ua)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===da)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===fa||n===pa||n===ma||n===ga)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===fa)return r.COMPRESSED_RED_RGTC1_EXT;if(n===pa)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===ma)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===ga)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===bs?s.UNSIGNED_INT_24_8:s[n]!==void 0?s[n]:null}return{convert:e}}const Zg=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Kg=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class Qg{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){const n=new $c(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=n}}getMesh(t){if(this.texture!==null&&this.mesh===null){const e=t.cameras[0].viewport,n=new bn({vertexShader:Zg,fragmentShader:Kg,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new at(new fi(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class t_ extends pi{constructor(t,e){super();const n=this;let i=null,r=1,o=null,a="local-floor",l=1,c=null,h=null,u=null,d=null,f=null,m=null;const _=typeof XRWebGLBinding<"u",g=new Qg,p={},y=e.getContextAttributes();let b=null,v=null;const R=[],C=[],I=new xt;let L=null;const E=new Ke;E.viewport=new ne;const M=new Ke;M.viewport=new ne;const D=[E,M],F=new lf;let X=null,Q=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(et){let rt=R[et];return rt===void 0&&(rt=new ho,R[et]=rt),rt.getTargetRaySpace()},this.getControllerGrip=function(et){let rt=R[et];return rt===void 0&&(rt=new ho,R[et]=rt),rt.getGripSpace()},this.getHand=function(et){let rt=R[et];return rt===void 0&&(rt=new ho,R[et]=rt),rt.getHandSpace()};function $(et){const rt=C.indexOf(et.inputSource);if(rt===-1)return;const _t=R[rt];_t!==void 0&&(_t.update(et.inputSource,et.frame,c||o),_t.dispatchEvent({type:et.type,data:et.inputSource}))}function tt(){i.removeEventListener("select",$),i.removeEventListener("selectstart",$),i.removeEventListener("selectend",$),i.removeEventListener("squeeze",$),i.removeEventListener("squeezestart",$),i.removeEventListener("squeezeend",$),i.removeEventListener("end",tt),i.removeEventListener("inputsourceschange",st);for(let et=0;et<R.length;et++){const rt=C[et];rt!==null&&(C[et]=null,R[et].disconnect(rt))}X=null,Q=null,g.reset();for(const et in p)delete p[et];t.setRenderTarget(b),f=null,d=null,u=null,i=null,v=null,qt.stop(),n.isPresenting=!1,t.setPixelRatio(L),t.setSize(I.width,I.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(et){r=et,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(et){a=et,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function(et){c=et},this.getBaseLayer=function(){return d!==null?d:f},this.getBinding=function(){return u===null&&_&&(u=new XRWebGLBinding(i,e)),u},this.getFrame=function(){return m},this.getSession=function(){return i},this.setSession=async function(et){if(i=et,i!==null){if(b=t.getRenderTarget(),i.addEventListener("select",$),i.addEventListener("selectstart",$),i.addEventListener("selectend",$),i.addEventListener("squeeze",$),i.addEventListener("squeezestart",$),i.addEventListener("squeezeend",$),i.addEventListener("end",tt),i.addEventListener("inputsourceschange",st),y.xrCompatible!==!0&&await e.makeXRCompatible(),L=t.getPixelRatio(),t.getSize(I),_&&"createProjectionLayer"in XRWebGLBinding.prototype){let _t=null,It=null,At=null;y.depth&&(At=y.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,_t=y.stencil?ws:Es,It=y.stencil?bs:hi);const jt={colorFormat:e.RGBA8,depthFormat:At,scaleFactor:r};u=this.getBinding(),d=u.createProjectionLayer(jt),i.updateRenderState({layers:[d]}),t.setPixelRatio(1),t.setSize(d.textureWidth,d.textureHeight,!1),v=new ui(d.textureWidth,d.textureHeight,{format:cn,type:Sn,depthTexture:new jc(d.textureWidth,d.textureHeight,It,void 0,void 0,void 0,void 0,void 0,void 0,_t),stencilBuffer:y.stencil,colorSpace:t.outputColorSpace,samples:y.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1})}else{const _t={antialias:y.antialias,alpha:!0,depth:y.depth,stencil:y.stencil,framebufferScaleFactor:r};f=new XRWebGLLayer(i,e,_t),i.updateRenderState({baseLayer:f}),t.setPixelRatio(1),t.setSize(f.framebufferWidth,f.framebufferHeight,!1),v=new ui(f.framebufferWidth,f.framebufferHeight,{format:cn,type:Sn,colorSpace:t.outputColorSpace,stencilBuffer:y.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1})}v.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await i.requestReferenceSpace(a),qt.setContext(i),qt.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(i!==null)return i.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function st(et){for(let rt=0;rt<et.removed.length;rt++){const _t=et.removed[rt],It=C.indexOf(_t);It>=0&&(C[It]=null,R[It].disconnect(_t))}for(let rt=0;rt<et.added.length;rt++){const _t=et.added[rt];let It=C.indexOf(_t);if(It===-1){for(let jt=0;jt<R.length;jt++)if(jt>=C.length){C.push(_t),It=jt;break}else if(C[jt]===null){C[jt]=_t,It=jt;break}if(It===-1)break}const At=R[It];At&&At.connect(_t)}}const j=new w,dt=new w;function gt(et,rt,_t){j.setFromMatrixPosition(rt.matrixWorld),dt.setFromMatrixPosition(_t.matrixWorld);const It=j.distanceTo(dt),At=rt.projectionMatrix.elements,jt=_t.projectionMatrix.elements,ee=At[14]/(At[10]-1),P=At[14]/(At[10]+1),le=(At[9]+1)/At[5],Bt=(At[9]-1)/At[5],Lt=(At[8]-1)/At[0],yt=(jt[8]+1)/jt[0],ce=ee*Lt,Mt=ee*yt,kt=It/(-Lt+yt),Se=kt*-Lt;if(rt.matrixWorld.decompose(et.position,et.quaternion,et.scale),et.translateX(Se),et.translateZ(kt),et.matrixWorld.compose(et.position,et.quaternion,et.scale),et.matrixWorldInverse.copy(et.matrixWorld).invert(),At[10]===-1)et.projectionMatrix.copy(rt.projectionMatrix),et.projectionMatrixInverse.copy(rt.projectionMatrixInverse);else{const de=ee+kt,A=P+kt,x=ce-Se,B=Mt+(It-Se),Z=le*P/A*de,ot=Bt*P/A*de;et.projectionMatrix.makePerspective(x,B,Z,ot,de,A),et.projectionMatrixInverse.copy(et.projectionMatrix).invert()}}function wt(et,rt){rt===null?et.matrixWorld.copy(et.matrix):et.matrixWorld.multiplyMatrices(rt.matrixWorld,et.matrix),et.matrixWorldInverse.copy(et.matrixWorld).invert()}this.updateCamera=function(et){if(i===null)return;let rt=et.near,_t=et.far;g.texture!==null&&(g.depthNear>0&&(rt=g.depthNear),g.depthFar>0&&(_t=g.depthFar)),F.near=M.near=E.near=rt,F.far=M.far=E.far=_t,(X!==F.near||Q!==F.far)&&(i.updateRenderState({depthNear:F.near,depthFar:F.far}),X=F.near,Q=F.far),F.layers.mask=et.layers.mask|6,E.layers.mask=F.layers.mask&3,M.layers.mask=F.layers.mask&5;const It=et.parent,At=F.cameras;wt(F,It);for(let jt=0;jt<At.length;jt++)wt(At[jt],It);At.length===2?gt(F,E,M):F.projectionMatrix.copy(E.projectionMatrix),Ht(et,F,It)};function Ht(et,rt,_t){_t===null?et.matrix.copy(rt.matrixWorld):(et.matrix.copy(_t.matrixWorld),et.matrix.invert(),et.matrix.multiply(rt.matrixWorld)),et.matrix.decompose(et.position,et.quaternion,et.scale),et.updateMatrixWorld(!0),et.projectionMatrix.copy(rt.projectionMatrix),et.projectionMatrixInverse.copy(rt.projectionMatrixInverse),et.isPerspectiveCamera&&(et.fov=Ts*2*Math.atan(1/et.projectionMatrix.elements[5]),et.zoom=1)}this.getCamera=function(){return F},this.getFoveation=function(){if(!(d===null&&f===null))return l},this.setFoveation=function(et){l=et,d!==null&&(d.fixedFoveation=et),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=et)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(F)},this.getCameraTexture=function(et){return p[et]};let se=null;function ae(et,rt){if(h=rt.getViewerPose(c||o),m=rt,h!==null){const _t=h.views;f!==null&&(t.setRenderTargetFramebuffer(v,f.framebuffer),t.setRenderTarget(v));let It=!1;_t.length!==F.cameras.length&&(F.cameras.length=0,It=!0);for(let P=0;P<_t.length;P++){const le=_t[P];let Bt=null;if(f!==null)Bt=f.getViewport(le);else{const yt=u.getViewSubImage(d,le);Bt=yt.viewport,P===0&&(t.setRenderTargetTextures(v,yt.colorTexture,yt.depthStencilTexture),t.setRenderTarget(v))}let Lt=D[P];Lt===void 0&&(Lt=new Ke,Lt.layers.enable(P),Lt.viewport=new ne,D[P]=Lt),Lt.matrix.fromArray(le.transform.matrix),Lt.matrix.decompose(Lt.position,Lt.quaternion,Lt.scale),Lt.projectionMatrix.fromArray(le.projectionMatrix),Lt.projectionMatrixInverse.copy(Lt.projectionMatrix).invert(),Lt.viewport.set(Bt.x,Bt.y,Bt.width,Bt.height),P===0&&(F.matrix.copy(Lt.matrix),F.matrix.decompose(F.position,F.quaternion,F.scale)),It===!0&&F.cameras.push(Lt)}const At=i.enabledFeatures;if(At&&At.includes("depth-sensing")&&i.depthUsage=="gpu-optimized"&&_){u=n.getBinding();const P=u.getDepthInformation(_t[0]);P&&P.isValid&&P.texture&&g.init(P,i.renderState)}if(At&&At.includes("camera-access")&&_){t.state.unbindTexture(),u=n.getBinding();for(let P=0;P<_t.length;P++){const le=_t[P].camera;if(le){let Bt=p[le];Bt||(Bt=new $c,p[le]=Bt);const Lt=u.getCameraImage(le);Bt.sourceTexture=Lt}}}}for(let _t=0;_t<R.length;_t++){const It=C[_t],At=R[_t];It!==null&&At!==void 0&&At.update(It,rt,c||o)}se&&se(et,rt),rt.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:rt}),m=null}const qt=new hh;qt.setAnimationLoop(ae),this.setAnimationLoop=function(et){se=et},this.dispose=function(){}}}const ni=new nn,e_=new Zt;function n_(s,t){function e(g,p){g.matrixAutoUpdate===!0&&g.updateMatrix(),p.value.copy(g.matrix)}function n(g,p){p.color.getRGB(g.fogColor.value,Gc(s)),p.isFog?(g.fogNear.value=p.near,g.fogFar.value=p.far):p.isFogExp2&&(g.fogDensity.value=p.density)}function i(g,p,y,b,v){p.isMeshBasicMaterial||p.isMeshLambertMaterial?r(g,p):p.isMeshToonMaterial?(r(g,p),u(g,p)):p.isMeshPhongMaterial?(r(g,p),h(g,p)):p.isMeshStandardMaterial?(r(g,p),d(g,p),p.isMeshPhysicalMaterial&&f(g,p,v)):p.isMeshMatcapMaterial?(r(g,p),m(g,p)):p.isMeshDepthMaterial?r(g,p):p.isMeshDistanceMaterial?(r(g,p),_(g,p)):p.isMeshNormalMaterial?r(g,p):p.isLineBasicMaterial?(o(g,p),p.isLineDashedMaterial&&a(g,p)):p.isPointsMaterial?l(g,p,y,b):p.isSpriteMaterial?c(g,p):p.isShadowMaterial?(g.color.value.copy(p.color),g.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(g,p){g.opacity.value=p.opacity,p.color&&g.diffuse.value.copy(p.color),p.emissive&&g.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(g.map.value=p.map,e(p.map,g.mapTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,e(p.alphaMap,g.alphaMapTransform)),p.bumpMap&&(g.bumpMap.value=p.bumpMap,e(p.bumpMap,g.bumpMapTransform),g.bumpScale.value=p.bumpScale,p.side===Xe&&(g.bumpScale.value*=-1)),p.normalMap&&(g.normalMap.value=p.normalMap,e(p.normalMap,g.normalMapTransform),g.normalScale.value.copy(p.normalScale),p.side===Xe&&g.normalScale.value.negate()),p.displacementMap&&(g.displacementMap.value=p.displacementMap,e(p.displacementMap,g.displacementMapTransform),g.displacementScale.value=p.displacementScale,g.displacementBias.value=p.displacementBias),p.emissiveMap&&(g.emissiveMap.value=p.emissiveMap,e(p.emissiveMap,g.emissiveMapTransform)),p.specularMap&&(g.specularMap.value=p.specularMap,e(p.specularMap,g.specularMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest);const y=t.get(p),b=y.envMap,v=y.envMapRotation;b&&(g.envMap.value=b,ni.copy(v),ni.x*=-1,ni.y*=-1,ni.z*=-1,b.isCubeTexture&&b.isRenderTargetTexture===!1&&(ni.y*=-1,ni.z*=-1),g.envMapRotation.value.setFromMatrix4(e_.makeRotationFromEuler(ni)),g.flipEnvMap.value=b.isCubeTexture&&b.isRenderTargetTexture===!1?-1:1,g.reflectivity.value=p.reflectivity,g.ior.value=p.ior,g.refractionRatio.value=p.refractionRatio),p.lightMap&&(g.lightMap.value=p.lightMap,g.lightMapIntensity.value=p.lightMapIntensity,e(p.lightMap,g.lightMapTransform)),p.aoMap&&(g.aoMap.value=p.aoMap,g.aoMapIntensity.value=p.aoMapIntensity,e(p.aoMap,g.aoMapTransform))}function o(g,p){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,p.map&&(g.map.value=p.map,e(p.map,g.mapTransform))}function a(g,p){g.dashSize.value=p.dashSize,g.totalSize.value=p.dashSize+p.gapSize,g.scale.value=p.scale}function l(g,p,y,b){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,g.size.value=p.size*y,g.scale.value=b*.5,p.map&&(g.map.value=p.map,e(p.map,g.uvTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,e(p.alphaMap,g.alphaMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest)}function c(g,p){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,g.rotation.value=p.rotation,p.map&&(g.map.value=p.map,e(p.map,g.mapTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,e(p.alphaMap,g.alphaMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest)}function h(g,p){g.specular.value.copy(p.specular),g.shininess.value=Math.max(p.shininess,1e-4)}function u(g,p){p.gradientMap&&(g.gradientMap.value=p.gradientMap)}function d(g,p){g.metalness.value=p.metalness,p.metalnessMap&&(g.metalnessMap.value=p.metalnessMap,e(p.metalnessMap,g.metalnessMapTransform)),g.roughness.value=p.roughness,p.roughnessMap&&(g.roughnessMap.value=p.roughnessMap,e(p.roughnessMap,g.roughnessMapTransform)),p.envMap&&(g.envMapIntensity.value=p.envMapIntensity)}function f(g,p,y){g.ior.value=p.ior,p.sheen>0&&(g.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),g.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(g.sheenColorMap.value=p.sheenColorMap,e(p.sheenColorMap,g.sheenColorMapTransform)),p.sheenRoughnessMap&&(g.sheenRoughnessMap.value=p.sheenRoughnessMap,e(p.sheenRoughnessMap,g.sheenRoughnessMapTransform))),p.clearcoat>0&&(g.clearcoat.value=p.clearcoat,g.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(g.clearcoatMap.value=p.clearcoatMap,e(p.clearcoatMap,g.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,e(p.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(g.clearcoatNormalMap.value=p.clearcoatNormalMap,e(p.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===Xe&&g.clearcoatNormalScale.value.negate())),p.dispersion>0&&(g.dispersion.value=p.dispersion),p.iridescence>0&&(g.iridescence.value=p.iridescence,g.iridescenceIOR.value=p.iridescenceIOR,g.iridescenceThicknessMinimum.value=p.iridescenceThicknessRange[0],g.iridescenceThicknessMaximum.value=p.iridescenceThicknessRange[1],p.iridescenceMap&&(g.iridescenceMap.value=p.iridescenceMap,e(p.iridescenceMap,g.iridescenceMapTransform)),p.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=p.iridescenceThicknessMap,e(p.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),p.transmission>0&&(g.transmission.value=p.transmission,g.transmissionSamplerMap.value=y.texture,g.transmissionSamplerSize.value.set(y.width,y.height),p.transmissionMap&&(g.transmissionMap.value=p.transmissionMap,e(p.transmissionMap,g.transmissionMapTransform)),g.thickness.value=p.thickness,p.thicknessMap&&(g.thicknessMap.value=p.thicknessMap,e(p.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=p.attenuationDistance,g.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(g.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(g.anisotropyMap.value=p.anisotropyMap,e(p.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=p.specularIntensity,g.specularColor.value.copy(p.specularColor),p.specularColorMap&&(g.specularColorMap.value=p.specularColorMap,e(p.specularColorMap,g.specularColorMapTransform)),p.specularIntensityMap&&(g.specularIntensityMap.value=p.specularIntensityMap,e(p.specularIntensityMap,g.specularIntensityMapTransform))}function m(g,p){p.matcap&&(g.matcap.value=p.matcap)}function _(g,p){const y=t.get(p).light;g.referencePosition.value.setFromMatrixPosition(y.matrixWorld),g.nearDistance.value=y.shadow.camera.near,g.farDistance.value=y.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:i}}function i_(s,t,e,n){let i={},r={},o=[];const a=s.getParameter(s.MAX_UNIFORM_BUFFER_BINDINGS);function l(y,b){const v=b.program;n.uniformBlockBinding(y,v)}function c(y,b){let v=i[y.id];v===void 0&&(m(y),v=h(y),i[y.id]=v,y.addEventListener("dispose",g));const R=b.program;n.updateUBOMapping(y,R);const C=t.render.frame;r[y.id]!==C&&(d(y),r[y.id]=C)}function h(y){const b=u();y.__bindingPointIndex=b;const v=s.createBuffer(),R=y.__size,C=y.usage;return s.bindBuffer(s.UNIFORM_BUFFER,v),s.bufferData(s.UNIFORM_BUFFER,R,C),s.bindBuffer(s.UNIFORM_BUFFER,null),s.bindBufferBase(s.UNIFORM_BUFFER,b,v),v}function u(){for(let y=0;y<a;y++)if(o.indexOf(y)===-1)return o.push(y),y;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function d(y){const b=i[y.id],v=y.uniforms,R=y.__cache;s.bindBuffer(s.UNIFORM_BUFFER,b);for(let C=0,I=v.length;C<I;C++){const L=Array.isArray(v[C])?v[C]:[v[C]];for(let E=0,M=L.length;E<M;E++){const D=L[E];if(f(D,C,E,R)===!0){const F=D.__offset,X=Array.isArray(D.value)?D.value:[D.value];let Q=0;for(let $=0;$<X.length;$++){const tt=X[$],st=_(tt);typeof tt=="number"||typeof tt=="boolean"?(D.__data[0]=tt,s.bufferSubData(s.UNIFORM_BUFFER,F+Q,D.__data)):tt.isMatrix3?(D.__data[0]=tt.elements[0],D.__data[1]=tt.elements[1],D.__data[2]=tt.elements[2],D.__data[3]=0,D.__data[4]=tt.elements[3],D.__data[5]=tt.elements[4],D.__data[6]=tt.elements[5],D.__data[7]=0,D.__data[8]=tt.elements[6],D.__data[9]=tt.elements[7],D.__data[10]=tt.elements[8],D.__data[11]=0):(tt.toArray(D.__data,Q),Q+=st.storage/Float32Array.BYTES_PER_ELEMENT)}s.bufferSubData(s.UNIFORM_BUFFER,F,D.__data)}}}s.bindBuffer(s.UNIFORM_BUFFER,null)}function f(y,b,v,R){const C=y.value,I=b+"_"+v;if(R[I]===void 0)return typeof C=="number"||typeof C=="boolean"?R[I]=C:R[I]=C.clone(),!0;{const L=R[I];if(typeof C=="number"||typeof C=="boolean"){if(L!==C)return R[I]=C,!0}else if(L.equals(C)===!1)return L.copy(C),!0}return!1}function m(y){const b=y.uniforms;let v=0;const R=16;for(let I=0,L=b.length;I<L;I++){const E=Array.isArray(b[I])?b[I]:[b[I]];for(let M=0,D=E.length;M<D;M++){const F=E[M],X=Array.isArray(F.value)?F.value:[F.value];for(let Q=0,$=X.length;Q<$;Q++){const tt=X[Q],st=_(tt),j=v%R,dt=j%st.boundary,gt=j+dt;v+=dt,gt!==0&&R-gt<st.storage&&(v+=R-gt),F.__data=new Float32Array(st.storage/Float32Array.BYTES_PER_ELEMENT),F.__offset=v,v+=st.storage}}}const C=v%R;return C>0&&(v+=R-C),y.__size=v,y.__cache={},this}function _(y){const b={boundary:0,storage:0};return typeof y=="number"||typeof y=="boolean"?(b.boundary=4,b.storage=4):y.isVector2?(b.boundary=8,b.storage=8):y.isVector3||y.isColor?(b.boundary=16,b.storage=12):y.isVector4?(b.boundary=16,b.storage=16):y.isMatrix3?(b.boundary=48,b.storage=48):y.isMatrix4?(b.boundary=64,b.storage=64):y.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",y),b}function g(y){const b=y.target;b.removeEventListener("dispose",g);const v=o.indexOf(b.__bindingPointIndex);o.splice(v,1),s.deleteBuffer(i[b.id]),delete i[b.id],delete r[b.id]}function p(){for(const y in i)s.deleteBuffer(i[y]);o=[],i={},r={}}return{bind:l,update:c,dispose:p}}class s_{constructor(t={}){const{canvas:e=Uu(),context:n=null,depth:i=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1}=t;this.isWebGLRenderer=!0;let f;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");f=n.getContextAttributes().alpha}else f=o;const m=new Uint32Array(4),_=new Int32Array(4);let g=null,p=null;const y=[],b=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Xn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;const v=this;let R=!1;this._outputColorSpace=Ye;let C=0,I=0,L=null,E=-1,M=null;const D=new ne,F=new ne;let X=null;const Q=new Ot(0);let $=0,tt=e.width,st=e.height,j=1,dt=null,gt=null;const wt=new ne(0,0,tt,st),Ht=new ne(0,0,tt,st);let se=!1;const ae=new Ba;let qt=!1,et=!1;const rt=new Zt,_t=new w,It=new ne,At={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let jt=!1;function ee(){return L===null?j:1}let P=n;function le(S,U){return e.getContext(S,U)}try{const S={alpha:!0,depth:i,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${wa}`),e.addEventListener("webglcontextlost",nt,!1),e.addEventListener("webglcontextrestored",lt,!1),e.addEventListener("webglcontextcreationerror",Y,!1),P===null){const U="webgl2";if(P=le(U,S),P===null)throw le(U)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(S){throw console.error("THREE.WebGLRenderer: "+S.message),S}let Bt,Lt,yt,ce,Mt,kt,Se,de,A,x,B,Z,ot,W,St,ht,Et,Tt,it,pt,V,q,O,k;function T(){Bt=new p0(P),Bt.init(),q=new Jg(P,Bt),Lt=new a0(P,Bt,t,q),yt=new jg(P,Bt),Lt.reversedDepthBuffer&&d&&yt.buffers.depth.setReversed(!0),ce=new _0(P),Mt=new Ng,kt=new $g(P,Bt,yt,Mt,Lt,q,ce),Se=new c0(v),de=new f0(v),A=new bf(P),O=new r0(P,A),x=new m0(P,A,ce,O),B=new x0(P,x,A,ce),it=new v0(P,Lt,kt),ht=new l0(Mt),Z=new Ug(v,Se,de,Bt,Lt,O,ht),ot=new n_(v,Mt),W=new Og,St=new Gg(Bt),Tt=new s0(v,Se,de,yt,B,f,l),Et=new qg(v,B,Lt),k=new i_(P,ce,Lt,yt),pt=new o0(P,Bt,ce),V=new g0(P,Bt,ce),ce.programs=Z.programs,v.capabilities=Lt,v.extensions=Bt,v.properties=Mt,v.renderLists=W,v.shadowMap=Et,v.state=yt,v.info=ce}T();const K=new t_(v,P);this.xr=K,this.getContext=function(){return P},this.getContextAttributes=function(){return P.getContextAttributes()},this.forceContextLoss=function(){const S=Bt.get("WEBGL_lose_context");S&&S.loseContext()},this.forceContextRestore=function(){const S=Bt.get("WEBGL_lose_context");S&&S.restoreContext()},this.getPixelRatio=function(){return j},this.setPixelRatio=function(S){S!==void 0&&(j=S,this.setSize(tt,st,!1))},this.getSize=function(S){return S.set(tt,st)},this.setSize=function(S,U,H=!0){if(K.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}tt=S,st=U,e.width=Math.floor(S*j),e.height=Math.floor(U*j),H===!0&&(e.style.width=S+"px",e.style.height=U+"px"),this.setViewport(0,0,S,U)},this.getDrawingBufferSize=function(S){return S.set(tt*j,st*j).floor()},this.setDrawingBufferSize=function(S,U,H){tt=S,st=U,j=H,e.width=Math.floor(S*H),e.height=Math.floor(U*H),this.setViewport(0,0,S,U)},this.getCurrentViewport=function(S){return S.copy(D)},this.getViewport=function(S){return S.copy(wt)},this.setViewport=function(S,U,H,G){S.isVector4?wt.set(S.x,S.y,S.z,S.w):wt.set(S,U,H,G),yt.viewport(D.copy(wt).multiplyScalar(j).round())},this.getScissor=function(S){return S.copy(Ht)},this.setScissor=function(S,U,H,G){S.isVector4?Ht.set(S.x,S.y,S.z,S.w):Ht.set(S,U,H,G),yt.scissor(F.copy(Ht).multiplyScalar(j).round())},this.getScissorTest=function(){return se},this.setScissorTest=function(S){yt.setScissorTest(se=S)},this.setOpaqueSort=function(S){dt=S},this.setTransparentSort=function(S){gt=S},this.getClearColor=function(S){return S.copy(Tt.getClearColor())},this.setClearColor=function(){Tt.setClearColor(...arguments)},this.getClearAlpha=function(){return Tt.getClearAlpha()},this.setClearAlpha=function(){Tt.setClearAlpha(...arguments)},this.clear=function(S=!0,U=!0,H=!0){let G=0;if(S){let N=!1;if(L!==null){const ct=L.texture.format;N=ct===Pa||ct===La||ct===Ca}if(N){const ct=L.texture.type,mt=ct===Sn||ct===hi||ct===Ss||ct===bs||ct===Aa||ct===Ra,bt=Tt.getClearColor(),vt=Tt.getClearAlpha(),Dt=bt.r,Nt=bt.g,Ct=bt.b;mt?(m[0]=Dt,m[1]=Nt,m[2]=Ct,m[3]=vt,P.clearBufferuiv(P.COLOR,0,m)):(_[0]=Dt,_[1]=Nt,_[2]=Ct,_[3]=vt,P.clearBufferiv(P.COLOR,0,_))}else G|=P.COLOR_BUFFER_BIT}U&&(G|=P.DEPTH_BUFFER_BIT),H&&(G|=P.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),P.clear(G)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",nt,!1),e.removeEventListener("webglcontextrestored",lt,!1),e.removeEventListener("webglcontextcreationerror",Y,!1),Tt.dispose(),W.dispose(),St.dispose(),Mt.dispose(),Se.dispose(),de.dispose(),B.dispose(),O.dispose(),k.dispose(),Z.dispose(),K.dispose(),K.removeEventListener("sessionstart",fe),K.removeEventListener("sessionend",mn),Ue.stop()};function nt(S){S.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),R=!0}function lt(){console.log("THREE.WebGLRenderer: Context Restored."),R=!1;const S=ce.autoReset,U=Et.enabled,H=Et.autoUpdate,G=Et.needsUpdate,N=Et.type;T(),ce.autoReset=S,Et.enabled=U,Et.autoUpdate=H,Et.needsUpdate=G,Et.type=N}function Y(S){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",S.statusMessage)}function z(S){const U=S.target;U.removeEventListener("dispose",z),ut(U)}function ut(S){Rt(S),Mt.remove(S)}function Rt(S){const U=Mt.get(S).programs;U!==void 0&&(U.forEach(function(H){Z.releaseProgram(H)}),S.isShaderMaterial&&Z.releaseShaderCache(S))}this.renderBufferDirect=function(S,U,H,G,N,ct){U===null&&(U=At);const mt=N.isMesh&&N.matrixWorld.determinant()<0,bt=bh(S,U,H,G,N);yt.setMaterial(G,mt);let vt=H.index,Dt=1;if(G.wireframe===!0){if(vt=x.getWireframeAttribute(H),vt===void 0)return;Dt=2}const Nt=H.drawRange,Ct=H.attributes.position;let $t=Nt.start*Dt,re=(Nt.start+Nt.count)*Dt;ct!==null&&($t=Math.max($t,ct.start*Dt),re=Math.min(re,(ct.start+ct.count)*Dt)),vt!==null?($t=Math.max($t,0),re=Math.min(re,vt.count)):Ct!=null&&($t=Math.max($t,0),re=Math.min(re,Ct.count));const Me=re-$t;if(Me<0||Me===1/0)return;O.setup(N,G,bt,H,vt);let pe,ue=pt;if(vt!==null&&(pe=A.get(vt),ue=V,ue.setIndex(pe)),N.isMesh)G.wireframe===!0?(yt.setLineWidth(G.wireframeLinewidth*ee()),ue.setMode(P.LINES)):ue.setMode(P.TRIANGLES);else if(N.isLine){let Pt=G.linewidth;Pt===void 0&&(Pt=1),yt.setLineWidth(Pt*ee()),N.isLineSegments?ue.setMode(P.LINES):N.isLineLoop?ue.setMode(P.LINE_LOOP):ue.setMode(P.LINE_STRIP)}else N.isPoints?ue.setMode(P.POINTS):N.isSprite&&ue.setMode(P.TRIANGLES);if(N.isBatchedMesh)if(N._multiDrawInstances!==null)As("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),ue.renderMultiDrawInstances(N._multiDrawStarts,N._multiDrawCounts,N._multiDrawCount,N._multiDrawInstances);else if(Bt.get("WEBGL_multi_draw"))ue.renderMultiDraw(N._multiDrawStarts,N._multiDrawCounts,N._multiDrawCount);else{const Pt=N._multiDrawStarts,ve=N._multiDrawCounts,Qt=N._multiDrawCount,je=vt?A.get(vt).bytesPerElement:1,vi=Mt.get(G).currentProgram.getUniforms();for(let $e=0;$e<Qt;$e++)vi.setValue(P,"_gl_DrawID",$e),ue.render(Pt[$e]/je,ve[$e])}else if(N.isInstancedMesh)ue.renderInstances($t,Me,N.count);else if(H.isInstancedBufferGeometry){const Pt=H._maxInstanceCount!==void 0?H._maxInstanceCount:1/0,ve=Math.min(H.instanceCount,Pt);ue.renderInstances($t,Me,ve)}else ue.render($t,Me)};function zt(S,U,H){S.transparent===!0&&S.side===Fe&&S.forceSinglePass===!1?(S.side=Xe,S.needsUpdate=!0,gn(S,U,H),S.side=Yn,S.needsUpdate=!0,gn(S,U,H),S.side=Fe):gn(S,U,H)}this.compile=function(S,U,H=null){H===null&&(H=S),p=St.get(H),p.init(U),b.push(p),H.traverseVisible(function(N){N.isLight&&N.layers.test(U.layers)&&(p.pushLight(N),N.castShadow&&p.pushShadow(N))}),S!==H&&S.traverseVisible(function(N){N.isLight&&N.layers.test(U.layers)&&(p.pushLight(N),N.castShadow&&p.pushShadow(N))}),p.setupLights();const G=new Set;return S.traverse(function(N){if(!(N.isMesh||N.isPoints||N.isLine||N.isSprite))return;const ct=N.material;if(ct)if(Array.isArray(ct))for(let mt=0;mt<ct.length;mt++){const bt=ct[mt];zt(bt,H,N),G.add(bt)}else zt(ct,H,N),G.add(ct)}),p=b.pop(),G},this.compileAsync=function(S,U,H=null){const G=this.compile(S,U,H);return new Promise(N=>{function ct(){if(G.forEach(function(mt){Mt.get(mt).currentProgram.isReady()&&G.delete(mt)}),G.size===0){N(S);return}setTimeout(ct,10)}Bt.get("KHR_parallel_shader_compile")!==null?ct():setTimeout(ct,10)})};let Ft=null;function he(S){Ft&&Ft(S)}function fe(){Ue.stop()}function mn(){Ue.start()}const Ue=new hh;Ue.setAnimationLoop(he),typeof self<"u"&&Ue.setContext(self),this.setAnimationLoop=function(S){Ft=S,K.setAnimationLoop(S),S===null?Ue.stop():Ue.start()},K.addEventListener("sessionstart",fe),K.addEventListener("sessionend",mn),this.render=function(S,U){if(U!==void 0&&U.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(R===!0)return;if(S.matrixWorldAutoUpdate===!0&&S.updateMatrixWorld(),U.parent===null&&U.matrixWorldAutoUpdate===!0&&U.updateMatrixWorld(),K.enabled===!0&&K.isPresenting===!0&&(K.cameraAutoUpdate===!0&&K.updateCamera(U),U=K.getCamera()),S.isScene===!0&&S.onBeforeRender(v,S,U,L),p=St.get(S,b.length),p.init(U),b.push(p),rt.multiplyMatrices(U.projectionMatrix,U.matrixWorldInverse),ae.setFromProjectionMatrix(rt,yn,U.reversedDepth),et=this.localClippingEnabled,qt=ht.init(this.clippingPlanes,et),g=W.get(S,y.length),g.init(),y.push(g),K.enabled===!0&&K.isPresenting===!0){const ct=v.xr.getDepthSensingMesh();ct!==null&&Ve(ct,U,-1/0,v.sortObjects)}Ve(S,U,0,v.sortObjects),g.finish(),v.sortObjects===!0&&g.sort(dt,gt),jt=K.enabled===!1||K.isPresenting===!1||K.hasDepthSensing()===!1,jt&&Tt.addToRenderList(g,S),this.info.render.frame++,qt===!0&&ht.beginShadows();const H=p.state.shadowsArray;Et.render(H,S,U),qt===!0&&ht.endShadows(),this.info.autoReset===!0&&this.info.reset();const G=g.opaque,N=g.transmissive;if(p.setupLights(),U.isArrayCamera){const ct=U.cameras;if(N.length>0)for(let mt=0,bt=ct.length;mt<bt;mt++){const vt=ct[mt];gi(G,N,S,vt)}jt&&Tt.render(S);for(let mt=0,bt=ct.length;mt<bt;mt++){const vt=ct[mt];is(g,S,vt,vt.viewport)}}else N.length>0&&gi(G,N,S,U),jt&&Tt.render(S),is(g,S,U);L!==null&&I===0&&(kt.updateMultisampleRenderTarget(L),kt.updateRenderTargetMipmap(L)),S.isScene===!0&&S.onAfterRender(v,S,U),O.resetDefaultState(),E=-1,M=null,b.pop(),b.length>0?(p=b[b.length-1],qt===!0&&ht.setGlobalState(v.clippingPlanes,p.state.camera)):p=null,y.pop(),y.length>0?g=y[y.length-1]:g=null};function Ve(S,U,H,G){if(S.visible===!1)return;if(S.layers.test(U.layers)){if(S.isGroup)H=S.renderOrder;else if(S.isLOD)S.autoUpdate===!0&&S.update(U);else if(S.isLight)p.pushLight(S),S.castShadow&&p.pushShadow(S);else if(S.isSprite){if(!S.frustumCulled||ae.intersectsSprite(S)){G&&It.setFromMatrixPosition(S.matrixWorld).applyMatrix4(rt);const mt=B.update(S),bt=S.material;bt.visible&&g.push(S,mt,bt,H,It.z,null)}}else if((S.isMesh||S.isLine||S.isPoints)&&(!S.frustumCulled||ae.intersectsObject(S))){const mt=B.update(S),bt=S.material;if(G&&(S.boundingSphere!==void 0?(S.boundingSphere===null&&S.computeBoundingSphere(),It.copy(S.boundingSphere.center)):(mt.boundingSphere===null&&mt.computeBoundingSphere(),It.copy(mt.boundingSphere.center)),It.applyMatrix4(S.matrixWorld).applyMatrix4(rt)),Array.isArray(bt)){const vt=mt.groups;for(let Dt=0,Nt=vt.length;Dt<Nt;Dt++){const Ct=vt[Dt],$t=bt[Ct.materialIndex];$t&&$t.visible&&g.push(S,mt,$t,H,It.z,Ct)}}else bt.visible&&g.push(S,mt,bt,H,It.z,null)}}const ct=S.children;for(let mt=0,bt=ct.length;mt<bt;mt++)Ve(ct[mt],U,H,G)}function is(S,U,H,G){const N=S.opaque,ct=S.transmissive,mt=S.transparent;p.setupLightsView(H),qt===!0&&ht.setGlobalState(v.clippingPlanes,H),G&&yt.viewport(D.copy(G)),N.length>0&&_i(N,U,H),ct.length>0&&_i(ct,U,H),mt.length>0&&_i(mt,U,H),yt.buffers.depth.setTest(!0),yt.buffers.depth.setMask(!0),yt.buffers.color.setMask(!0),yt.setPolygonOffset(!1)}function gi(S,U,H,G){if((H.isScene===!0?H.overrideMaterial:null)!==null)return;p.state.transmissionRenderTarget[G.id]===void 0&&(p.state.transmissionRenderTarget[G.id]=new ui(1,1,{generateMipmaps:!0,type:Bt.has("EXT_color_buffer_half_float")||Bt.has("EXT_color_buffer_float")?Us:Sn,minFilter:li,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:te.workingColorSpace}));const ct=p.state.transmissionRenderTarget[G.id],mt=G.viewport||D;ct.setSize(mt.z*v.transmissionResolutionScale,mt.w*v.transmissionResolutionScale);const bt=v.getRenderTarget(),vt=v.getActiveCubeFace(),Dt=v.getActiveMipmapLevel();v.setRenderTarget(ct),v.getClearColor(Q),$=v.getClearAlpha(),$<1&&v.setClearColor(16777215,.5),v.clear(),jt&&Tt.render(H);const Nt=v.toneMapping;v.toneMapping=Xn;const Ct=G.viewport;if(G.viewport!==void 0&&(G.viewport=void 0),p.setupLightsView(G),qt===!0&&ht.setGlobalState(v.clippingPlanes,G),_i(S,H,G),kt.updateMultisampleRenderTarget(ct),kt.updateRenderTargetMipmap(ct),Bt.has("WEBGL_multisampled_render_to_texture")===!1){let $t=!1;for(let re=0,Me=U.length;re<Me;re++){const pe=U[re],ue=pe.object,Pt=pe.geometry,ve=pe.material,Qt=pe.group;if(ve.side===Fe&&ue.layers.test(G.layers)){const je=ve.side;ve.side=Xe,ve.needsUpdate=!0,Ns(ue,H,G,Pt,ve,Qt),ve.side=je,ve.needsUpdate=!0,$t=!0}}$t===!0&&(kt.updateMultisampleRenderTarget(ct),kt.updateRenderTargetMipmap(ct))}v.setRenderTarget(bt,vt,Dt),v.setClearColor(Q,$),Ct!==void 0&&(G.viewport=Ct),v.toneMapping=Nt}function _i(S,U,H){const G=U.isScene===!0?U.overrideMaterial:null;for(let N=0,ct=S.length;N<ct;N++){const mt=S[N],bt=mt.object,vt=mt.geometry,Dt=mt.group;let Nt=mt.material;Nt.allowOverride===!0&&G!==null&&(Nt=G),bt.layers.test(H.layers)&&Ns(bt,U,H,vt,Nt,Dt)}}function Ns(S,U,H,G,N,ct){S.onBeforeRender(v,U,H,G,N,ct),S.modelViewMatrix.multiplyMatrices(H.matrixWorldInverse,S.matrixWorld),S.normalMatrix.getNormalMatrix(S.modelViewMatrix),N.onBeforeRender(v,U,H,G,S,ct),N.transparent===!0&&N.side===Fe&&N.forceSinglePass===!1?(N.side=Xe,N.needsUpdate=!0,v.renderBufferDirect(H,U,G,N,S,ct),N.side=Yn,N.needsUpdate=!0,v.renderBufferDirect(H,U,G,N,S,ct),N.side=Fe):v.renderBufferDirect(H,U,G,N,S,ct),S.onAfterRender(v,U,H,G,N,ct)}function gn(S,U,H){U.isScene!==!0&&(U=At);const G=Mt.get(S),N=p.state.lights,ct=p.state.shadowsArray,mt=N.state.version,bt=Z.getParameters(S,N.state,ct,U,H),vt=Z.getProgramCacheKey(bt);let Dt=G.programs;G.environment=S.isMeshStandardMaterial?U.environment:null,G.fog=U.fog,G.envMap=(S.isMeshStandardMaterial?de:Se).get(S.envMap||G.environment),G.envMapRotation=G.environment!==null&&S.envMap===null?U.environmentRotation:S.envMapRotation,Dt===void 0&&(S.addEventListener("dispose",z),Dt=new Map,G.programs=Dt);let Nt=Dt.get(vt);if(Nt!==void 0){if(G.currentProgram===Nt&&G.lightsStateVersion===mt)return ss(S,bt),Nt}else bt.uniforms=Z.getUniforms(S),S.onBeforeCompile(bt,v),Nt=Z.acquireProgram(bt,vt),Dt.set(vt,Nt),G.uniforms=bt.uniforms;const Ct=G.uniforms;return(!S.isShaderMaterial&&!S.isRawShaderMaterial||S.clipping===!0)&&(Ct.clippingPlanes=ht.uniform),ss(S,bt),G.needsLights=wh(S),G.lightsStateVersion=mt,G.needsLights&&(Ct.ambientLightColor.value=N.state.ambient,Ct.lightProbe.value=N.state.probe,Ct.directionalLights.value=N.state.directional,Ct.directionalLightShadows.value=N.state.directionalShadow,Ct.spotLights.value=N.state.spot,Ct.spotLightShadows.value=N.state.spotShadow,Ct.rectAreaLights.value=N.state.rectArea,Ct.ltc_1.value=N.state.rectAreaLTC1,Ct.ltc_2.value=N.state.rectAreaLTC2,Ct.pointLights.value=N.state.point,Ct.pointLightShadows.value=N.state.pointShadow,Ct.hemisphereLights.value=N.state.hemi,Ct.directionalShadowMap.value=N.state.directionalShadowMap,Ct.directionalShadowMatrix.value=N.state.directionalShadowMatrix,Ct.spotShadowMap.value=N.state.spotShadowMap,Ct.spotLightMatrix.value=N.state.spotLightMatrix,Ct.spotLightMap.value=N.state.spotLightMap,Ct.pointShadowMap.value=N.state.pointShadowMap,Ct.pointShadowMatrix.value=N.state.pointShadowMatrix),G.currentProgram=Nt,G.uniformsList=null,Nt}function $n(S){if(S.uniformsList===null){const U=S.currentProgram.getUniforms();S.uniformsList=yr.seqWithValue(U.seq,S.uniforms)}return S.uniformsList}function ss(S,U){const H=Mt.get(S);H.outputColorSpace=U.outputColorSpace,H.batching=U.batching,H.batchingColor=U.batchingColor,H.instancing=U.instancing,H.instancingColor=U.instancingColor,H.instancingMorph=U.instancingMorph,H.skinning=U.skinning,H.morphTargets=U.morphTargets,H.morphNormals=U.morphNormals,H.morphColors=U.morphColors,H.morphTargetsCount=U.morphTargetsCount,H.numClippingPlanes=U.numClippingPlanes,H.numIntersection=U.numClipIntersection,H.vertexAlphas=U.vertexAlphas,H.vertexTangents=U.vertexTangents,H.toneMapping=U.toneMapping}function bh(S,U,H,G,N){U.isScene!==!0&&(U=At),kt.resetTextureUnits();const ct=U.fog,mt=G.isMeshStandardMaterial?U.environment:null,bt=L===null?v.outputColorSpace:L.isXRRenderTarget===!0?L.texture.colorSpace:ji,vt=(G.isMeshStandardMaterial?de:Se).get(G.envMap||mt),Dt=G.vertexColors===!0&&!!H.attributes.color&&H.attributes.color.itemSize===4,Nt=!!H.attributes.tangent&&(!!G.normalMap||G.anisotropy>0),Ct=!!H.morphAttributes.position,$t=!!H.morphAttributes.normal,re=!!H.morphAttributes.color;let Me=Xn;G.toneMapped&&(L===null||L.isXRRenderTarget===!0)&&(Me=v.toneMapping);const pe=H.morphAttributes.position||H.morphAttributes.normal||H.morphAttributes.color,ue=pe!==void 0?pe.length:0,Pt=Mt.get(G),ve=p.state.lights;if(qt===!0&&(et===!0||S!==M)){const He=S===M&&G.id===E;ht.setState(G,S,He)}let Qt=!1;G.version===Pt.__version?(Pt.needsLights&&Pt.lightsStateVersion!==ve.state.version||Pt.outputColorSpace!==bt||N.isBatchedMesh&&Pt.batching===!1||!N.isBatchedMesh&&Pt.batching===!0||N.isBatchedMesh&&Pt.batchingColor===!0&&N.colorTexture===null||N.isBatchedMesh&&Pt.batchingColor===!1&&N.colorTexture!==null||N.isInstancedMesh&&Pt.instancing===!1||!N.isInstancedMesh&&Pt.instancing===!0||N.isSkinnedMesh&&Pt.skinning===!1||!N.isSkinnedMesh&&Pt.skinning===!0||N.isInstancedMesh&&Pt.instancingColor===!0&&N.instanceColor===null||N.isInstancedMesh&&Pt.instancingColor===!1&&N.instanceColor!==null||N.isInstancedMesh&&Pt.instancingMorph===!0&&N.morphTexture===null||N.isInstancedMesh&&Pt.instancingMorph===!1&&N.morphTexture!==null||Pt.envMap!==vt||G.fog===!0&&Pt.fog!==ct||Pt.numClippingPlanes!==void 0&&(Pt.numClippingPlanes!==ht.numPlanes||Pt.numIntersection!==ht.numIntersection)||Pt.vertexAlphas!==Dt||Pt.vertexTangents!==Nt||Pt.morphTargets!==Ct||Pt.morphNormals!==$t||Pt.morphColors!==re||Pt.toneMapping!==Me||Pt.morphTargetsCount!==ue)&&(Qt=!0):(Qt=!0,Pt.__version=G.version);let je=Pt.currentProgram;Qt===!0&&(je=gn(G,U,N));let vi=!1,$e=!1,rs=!1;const xe=je.getUniforms(),sn=Pt.uniforms;if(yt.useProgram(je.program)&&(vi=!0,$e=!0,rs=!0),G.id!==E&&(E=G.id,$e=!0),vi||M!==S){yt.buffers.depth.getReversed()&&S.reversedDepth!==!0&&(S._reversedDepth=!0,S.updateProjectionMatrix()),xe.setValue(P,"projectionMatrix",S.projectionMatrix),xe.setValue(P,"viewMatrix",S.matrixWorldInverse);const qe=xe.map.cameraPosition;qe!==void 0&&qe.setValue(P,_t.setFromMatrixPosition(S.matrixWorld)),Lt.logarithmicDepthBuffer&&xe.setValue(P,"logDepthBufFC",2/(Math.log(S.far+1)/Math.LN2)),(G.isMeshPhongMaterial||G.isMeshToonMaterial||G.isMeshLambertMaterial||G.isMeshBasicMaterial||G.isMeshStandardMaterial||G.isShaderMaterial)&&xe.setValue(P,"isOrthographic",S.isOrthographicCamera===!0),M!==S&&(M=S,$e=!0,rs=!0)}if(N.isSkinnedMesh){xe.setOptional(P,N,"bindMatrix"),xe.setOptional(P,N,"bindMatrixInverse");const He=N.skeleton;He&&(He.boneTexture===null&&He.computeBoneTexture(),xe.setValue(P,"boneTexture",He.boneTexture,kt))}N.isBatchedMesh&&(xe.setOptional(P,N,"batchingTexture"),xe.setValue(P,"batchingTexture",N._matricesTexture,kt),xe.setOptional(P,N,"batchingIdTexture"),xe.setValue(P,"batchingIdTexture",N._indirectTexture,kt),xe.setOptional(P,N,"batchingColorTexture"),N._colorsTexture!==null&&xe.setValue(P,"batchingColorTexture",N._colorsTexture,kt));const rn=H.morphAttributes;if((rn.position!==void 0||rn.normal!==void 0||rn.color!==void 0)&&it.update(N,H,je),($e||Pt.receiveShadow!==N.receiveShadow)&&(Pt.receiveShadow=N.receiveShadow,xe.setValue(P,"receiveShadow",N.receiveShadow)),G.isMeshGouraudMaterial&&G.envMap!==null&&(sn.envMap.value=vt,sn.flipEnvMap.value=vt.isCubeTexture&&vt.isRenderTargetTexture===!1?-1:1),G.isMeshStandardMaterial&&G.envMap===null&&U.environment!==null&&(sn.envMapIntensity.value=U.environmentIntensity),$e&&(xe.setValue(P,"toneMappingExposure",v.toneMappingExposure),Pt.needsLights&&Eh(sn,rs),ct&&G.fog===!0&&ot.refreshFogUniforms(sn,ct),ot.refreshMaterialUniforms(sn,G,j,st,p.state.transmissionRenderTarget[S.id]),yr.upload(P,$n(Pt),sn,kt)),G.isShaderMaterial&&G.uniformsNeedUpdate===!0&&(yr.upload(P,$n(Pt),sn,kt),G.uniformsNeedUpdate=!1),G.isSpriteMaterial&&xe.setValue(P,"center",N.center),xe.setValue(P,"modelViewMatrix",N.modelViewMatrix),xe.setValue(P,"normalMatrix",N.normalMatrix),xe.setValue(P,"modelMatrix",N.matrixWorld),G.isShaderMaterial||G.isRawShaderMaterial){const He=G.uniformsGroups;for(let qe=0,Vr=He.length;qe<Vr;qe++){const Jn=He[qe];k.update(Jn,je),k.bind(Jn,je)}}return je}function Eh(S,U){S.ambientLightColor.needsUpdate=U,S.lightProbe.needsUpdate=U,S.directionalLights.needsUpdate=U,S.directionalLightShadows.needsUpdate=U,S.pointLights.needsUpdate=U,S.pointLightShadows.needsUpdate=U,S.spotLights.needsUpdate=U,S.spotLightShadows.needsUpdate=U,S.rectAreaLights.needsUpdate=U,S.hemisphereLights.needsUpdate=U}function wh(S){return S.isMeshLambertMaterial||S.isMeshToonMaterial||S.isMeshPhongMaterial||S.isMeshStandardMaterial||S.isShadowMaterial||S.isShaderMaterial&&S.lights===!0}this.getActiveCubeFace=function(){return C},this.getActiveMipmapLevel=function(){return I},this.getRenderTarget=function(){return L},this.setRenderTargetTextures=function(S,U,H){const G=Mt.get(S);G.__autoAllocateDepthBuffer=S.resolveDepthBuffer===!1,G.__autoAllocateDepthBuffer===!1&&(G.__useRenderToTexture=!1),Mt.get(S.texture).__webglTexture=U,Mt.get(S.depthTexture).__webglTexture=G.__autoAllocateDepthBuffer?void 0:H,G.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(S,U){const H=Mt.get(S);H.__webglFramebuffer=U,H.__useDefaultFramebuffer=U===void 0};const Th=P.createFramebuffer();this.setRenderTarget=function(S,U=0,H=0){L=S,C=U,I=H;let G=!0,N=null,ct=!1,mt=!1;if(S){const vt=Mt.get(S);if(vt.__useDefaultFramebuffer!==void 0)yt.bindFramebuffer(P.FRAMEBUFFER,null),G=!1;else if(vt.__webglFramebuffer===void 0)kt.setupRenderTarget(S);else if(vt.__hasExternalTextures)kt.rebindTextures(S,Mt.get(S.texture).__webglTexture,Mt.get(S.depthTexture).__webglTexture);else if(S.depthBuffer){const Ct=S.depthTexture;if(vt.__boundDepthTexture!==Ct){if(Ct!==null&&Mt.has(Ct)&&(S.width!==Ct.image.width||S.height!==Ct.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");kt.setupDepthRenderbuffer(S)}}const Dt=S.texture;(Dt.isData3DTexture||Dt.isDataArrayTexture||Dt.isCompressedArrayTexture)&&(mt=!0);const Nt=Mt.get(S).__webglFramebuffer;S.isWebGLCubeRenderTarget?(Array.isArray(Nt[U])?N=Nt[U][H]:N=Nt[U],ct=!0):S.samples>0&&kt.useMultisampledRTT(S)===!1?N=Mt.get(S).__webglMultisampledFramebuffer:Array.isArray(Nt)?N=Nt[H]:N=Nt,D.copy(S.viewport),F.copy(S.scissor),X=S.scissorTest}else D.copy(wt).multiplyScalar(j).floor(),F.copy(Ht).multiplyScalar(j).floor(),X=se;if(H!==0&&(N=Th),yt.bindFramebuffer(P.FRAMEBUFFER,N)&&G&&yt.drawBuffers(S,N),yt.viewport(D),yt.scissor(F),yt.setScissorTest(X),ct){const vt=Mt.get(S.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_CUBE_MAP_POSITIVE_X+U,vt.__webglTexture,H)}else if(mt){const vt=U;for(let Dt=0;Dt<S.textures.length;Dt++){const Nt=Mt.get(S.textures[Dt]);P.framebufferTextureLayer(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0+Dt,Nt.__webglTexture,H,vt)}}else if(S!==null&&H!==0){const vt=Mt.get(S.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,vt.__webglTexture,H)}E=-1},this.readRenderTargetPixels=function(S,U,H,G,N,ct,mt,bt=0){if(!(S&&S.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let vt=Mt.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&mt!==void 0&&(vt=vt[mt]),vt){yt.bindFramebuffer(P.FRAMEBUFFER,vt);try{const Dt=S.textures[bt],Nt=Dt.format,Ct=Dt.type;if(!Lt.textureFormatReadable(Nt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Lt.textureTypeReadable(Ct)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}U>=0&&U<=S.width-G&&H>=0&&H<=S.height-N&&(S.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+bt),P.readPixels(U,H,G,N,q.convert(Nt),q.convert(Ct),ct))}finally{const Dt=L!==null?Mt.get(L).__webglFramebuffer:null;yt.bindFramebuffer(P.FRAMEBUFFER,Dt)}}},this.readRenderTargetPixelsAsync=async function(S,U,H,G,N,ct,mt,bt=0){if(!(S&&S.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let vt=Mt.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&mt!==void 0&&(vt=vt[mt]),vt)if(U>=0&&U<=S.width-G&&H>=0&&H<=S.height-N){yt.bindFramebuffer(P.FRAMEBUFFER,vt);const Dt=S.textures[bt],Nt=Dt.format,Ct=Dt.type;if(!Lt.textureFormatReadable(Nt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Lt.textureTypeReadable(Ct))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");const $t=P.createBuffer();P.bindBuffer(P.PIXEL_PACK_BUFFER,$t),P.bufferData(P.PIXEL_PACK_BUFFER,ct.byteLength,P.STREAM_READ),S.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+bt),P.readPixels(U,H,G,N,q.convert(Nt),q.convert(Ct),0);const re=L!==null?Mt.get(L).__webglFramebuffer:null;yt.bindFramebuffer(P.FRAMEBUFFER,re);const Me=P.fenceSync(P.SYNC_GPU_COMMANDS_COMPLETE,0);return P.flush(),await Nu(P,Me,4),P.bindBuffer(P.PIXEL_PACK_BUFFER,$t),P.getBufferSubData(P.PIXEL_PACK_BUFFER,0,ct),P.deleteBuffer($t),P.deleteSync(Me),ct}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(S,U=null,H=0){const G=Math.pow(2,-H),N=Math.floor(S.image.width*G),ct=Math.floor(S.image.height*G),mt=U!==null?U.x:0,bt=U!==null?U.y:0;kt.setTexture2D(S,0),P.copyTexSubImage2D(P.TEXTURE_2D,H,0,0,mt,bt,N,ct),yt.unbindTexture()};const Ah=P.createFramebuffer(),Rh=P.createFramebuffer();this.copyTextureToTexture=function(S,U,H=null,G=null,N=0,ct=null){ct===null&&(N!==0?(As("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),ct=N,N=0):ct=0);let mt,bt,vt,Dt,Nt,Ct,$t,re,Me;const pe=S.isCompressedTexture?S.mipmaps[ct]:S.image;if(H!==null)mt=H.max.x-H.min.x,bt=H.max.y-H.min.y,vt=H.isBox3?H.max.z-H.min.z:1,Dt=H.min.x,Nt=H.min.y,Ct=H.isBox3?H.min.z:0;else{const rn=Math.pow(2,-N);mt=Math.floor(pe.width*rn),bt=Math.floor(pe.height*rn),S.isDataArrayTexture?vt=pe.depth:S.isData3DTexture?vt=Math.floor(pe.depth*rn):vt=1,Dt=0,Nt=0,Ct=0}G!==null?($t=G.x,re=G.y,Me=G.z):($t=0,re=0,Me=0);const ue=q.convert(U.format),Pt=q.convert(U.type);let ve;U.isData3DTexture?(kt.setTexture3D(U,0),ve=P.TEXTURE_3D):U.isDataArrayTexture||U.isCompressedArrayTexture?(kt.setTexture2DArray(U,0),ve=P.TEXTURE_2D_ARRAY):(kt.setTexture2D(U,0),ve=P.TEXTURE_2D),P.pixelStorei(P.UNPACK_FLIP_Y_WEBGL,U.flipY),P.pixelStorei(P.UNPACK_PREMULTIPLY_ALPHA_WEBGL,U.premultiplyAlpha),P.pixelStorei(P.UNPACK_ALIGNMENT,U.unpackAlignment);const Qt=P.getParameter(P.UNPACK_ROW_LENGTH),je=P.getParameter(P.UNPACK_IMAGE_HEIGHT),vi=P.getParameter(P.UNPACK_SKIP_PIXELS),$e=P.getParameter(P.UNPACK_SKIP_ROWS),rs=P.getParameter(P.UNPACK_SKIP_IMAGES);P.pixelStorei(P.UNPACK_ROW_LENGTH,pe.width),P.pixelStorei(P.UNPACK_IMAGE_HEIGHT,pe.height),P.pixelStorei(P.UNPACK_SKIP_PIXELS,Dt),P.pixelStorei(P.UNPACK_SKIP_ROWS,Nt),P.pixelStorei(P.UNPACK_SKIP_IMAGES,Ct);const xe=S.isDataArrayTexture||S.isData3DTexture,sn=U.isDataArrayTexture||U.isData3DTexture;if(S.isDepthTexture){const rn=Mt.get(S),He=Mt.get(U),qe=Mt.get(rn.__renderTarget),Vr=Mt.get(He.__renderTarget);yt.bindFramebuffer(P.READ_FRAMEBUFFER,qe.__webglFramebuffer),yt.bindFramebuffer(P.DRAW_FRAMEBUFFER,Vr.__webglFramebuffer);for(let Jn=0;Jn<vt;Jn++)xe&&(P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,Mt.get(S).__webglTexture,N,Ct+Jn),P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,Mt.get(U).__webglTexture,ct,Me+Jn)),P.blitFramebuffer(Dt,Nt,mt,bt,$t,re,mt,bt,P.DEPTH_BUFFER_BIT,P.NEAREST);yt.bindFramebuffer(P.READ_FRAMEBUFFER,null),yt.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else if(N!==0||S.isRenderTargetTexture||Mt.has(S)){const rn=Mt.get(S),He=Mt.get(U);yt.bindFramebuffer(P.READ_FRAMEBUFFER,Ah),yt.bindFramebuffer(P.DRAW_FRAMEBUFFER,Rh);for(let qe=0;qe<vt;qe++)xe?P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,rn.__webglTexture,N,Ct+qe):P.framebufferTexture2D(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,rn.__webglTexture,N),sn?P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,He.__webglTexture,ct,Me+qe):P.framebufferTexture2D(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,He.__webglTexture,ct),N!==0?P.blitFramebuffer(Dt,Nt,mt,bt,$t,re,mt,bt,P.COLOR_BUFFER_BIT,P.NEAREST):sn?P.copyTexSubImage3D(ve,ct,$t,re,Me+qe,Dt,Nt,mt,bt):P.copyTexSubImage2D(ve,ct,$t,re,Dt,Nt,mt,bt);yt.bindFramebuffer(P.READ_FRAMEBUFFER,null),yt.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else sn?S.isDataTexture||S.isData3DTexture?P.texSubImage3D(ve,ct,$t,re,Me,mt,bt,vt,ue,Pt,pe.data):U.isCompressedArrayTexture?P.compressedTexSubImage3D(ve,ct,$t,re,Me,mt,bt,vt,ue,pe.data):P.texSubImage3D(ve,ct,$t,re,Me,mt,bt,vt,ue,Pt,pe):S.isDataTexture?P.texSubImage2D(P.TEXTURE_2D,ct,$t,re,mt,bt,ue,Pt,pe.data):S.isCompressedTexture?P.compressedTexSubImage2D(P.TEXTURE_2D,ct,$t,re,pe.width,pe.height,ue,pe.data):P.texSubImage2D(P.TEXTURE_2D,ct,$t,re,mt,bt,ue,Pt,pe);P.pixelStorei(P.UNPACK_ROW_LENGTH,Qt),P.pixelStorei(P.UNPACK_IMAGE_HEIGHT,je),P.pixelStorei(P.UNPACK_SKIP_PIXELS,vi),P.pixelStorei(P.UNPACK_SKIP_ROWS,$e),P.pixelStorei(P.UNPACK_SKIP_IMAGES,rs),ct===0&&U.generateMipmaps&&P.generateMipmap(ve),yt.unbindTexture()},this.initRenderTarget=function(S){Mt.get(S).__webglFramebuffer===void 0&&kt.setupRenderTarget(S)},this.initTexture=function(S){S.isCubeTexture?kt.setTextureCube(S,0):S.isData3DTexture?kt.setTexture3D(S,0):S.isDataArrayTexture||S.isCompressedArrayTexture?kt.setTexture2DArray(S,0):kt.setTexture2D(S,0),yt.unbindTexture()},this.resetState=function(){C=0,I=0,L=null,yt.reset(),O.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return yn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;const e=this.getContext();e.drawingBufferColorSpace=te._getDrawingBufferColorSpace(t),e.unpackColorSpace=te._getUnpackColorSpace()}}const Jt={cyan:3598079,magenta:16727717,amber:16761405,violet:8150271},r_=24;function Is(s,t,e){const n=document.createElement("canvas");n.width=s,n.height=t;const i=n.getContext("2d");e(i,s,t);const r=new gd(n);return r.colorSpace=Ye,r.anisotropy=4,r}function dr(s,{w:t=512,h:e=128,color:n="#5ef1ff",bg:i="rgba(5,10,24,0.92)",size:r=72,border:o="#2bb7ff"}={}){const a=Is(t,e,c=>{c.fillStyle=i,c.fillRect(0,0,t,e),c.strokeStyle=o,c.lineWidth=5,c.strokeRect(7,7,t-14,e-14),c.fillStyle=n,c.textAlign="center",c.textBaseline="middle";let h=r;c.font=`800 ${h}px "Barlow Condensed", "Arial Narrow", sans-serif`;const u=c.measureText(s).width;u>t-56&&(h=Math.max(12,Math.floor(r*(t-56)/u)),c.font=`800 ${h}px "Barlow Condensed", "Arial Narrow", sans-serif`),c.fillText(s,t/2,e/2+4)}),l=new ge({map:a,transparent:!0,toneMapped:!1,side:Fe});return new at(new fi(t/e*1.2,1.2),l)}function o_(){return Is(1024,1024,(s,t,e)=>{const n=s.createLinearGradient(0,0,t,e);n.addColorStop(0,"#121d31"),n.addColorStop(.5,"#0d1627"),n.addColorStop(1,"#131a2c"),s.fillStyle=n,s.fillRect(0,0,t,e);const i=16,r=t/i;for(let l=0;l<i;l++)for(let c=0;c<i;c++)(c+l)%2===0&&(s.fillStyle="rgba(70,110,170,0.045)",s.fillRect(c*r,l*r,r,r)),Math.random()<.18&&(s.fillStyle="rgba(255,255,255,0.025)",s.fillRect(c*r+3,l*r+3,r-6,r-6));s.strokeStyle="rgba(89,150,220,0.28)",s.lineWidth=2;for(let l=0;l<=i;l++)s.beginPath(),s.moveTo(l*r,0),s.lineTo(l*r,e),s.stroke(),s.beginPath(),s.moveTo(0,l*r),s.lineTo(t,l*r),s.stroke();s.strokeStyle="rgba(4,8,16,0.7)",s.lineWidth=4;for(let l=0;l<=i;l+=4)s.beginPath(),s.moveTo(l*r,0),s.lineTo(l*r,e),s.stroke(),s.beginPath(),s.moveTo(0,l*r),s.lineTo(t,l*r),s.stroke();const o=t/2,a=e/2;s.strokeStyle="#3fe6ff",s.lineWidth=7,s.shadowColor="#3fe6ff",s.shadowBlur=18,s.beginPath(),s.arc(o,a,154,0,Math.PI*2),s.stroke(),s.strokeStyle="#ffbf3f",s.lineWidth=6,s.beginPath(),s.arc(o,a,118,0,Math.PI*2),s.stroke(),s.shadowBlur=0,s.strokeStyle="rgba(63,230,255,0.55)",s.lineWidth=3,s.setLineDash([22,16]),s.beginPath(),s.arc(o,a,232,0,Math.PI*2),s.stroke(),s.setLineDash([]),s.save(),s.translate(o,a);for(let l=0;l<8;l++)s.rotate(Math.PI/4),s.fillStyle="rgba(255,190,60,0.7)",s.fillRect(-9,-296,18,42),s.fillStyle="rgba(63,230,255,0.5)",s.fillRect(-4,-338,8,30);s.restore(),s.save(),s.beginPath(),s.rect(70,900,884,34),s.clip();for(let l=-2;l<32;l++)s.fillStyle=l%2===0?"#f5b82e":"#141821",s.beginPath(),s.moveTo(70+l*46,934),s.lineTo(70+l*46+34,934),s.lineTo(70+l*46+58,900),s.lineTo(70+l*46+24,900),s.fill();s.restore(),s.fillStyle="rgba(124,196,255,0.36)",s.textAlign="center",s.font='700 34px "Barlow Condensed", sans-serif',s.fillText("CHRONO BAY  //  SECTOR 07",o,82),s.font='800 52px "Barlow Condensed", sans-serif',s.fillText("V O L T   R U N N E R",o,850),s.fillStyle="rgba(255,196,74,0.5)",s.font='700 24px "Barlow Condensed", sans-serif',s.fillText("TEST RANGE  ·  KEEP CLEAR  ·  SPEED FORCE DIVISION",o,890);for(let l=0;l<300;l++){s.fillStyle=`rgba(${Math.random()<.5?"0,0,0":"160,200,255"},${Math.random()*.035})`;const c=Math.random()*t,h=Math.random()*e;s.fillRect(c,h,Math.random()*70+4,Math.random()*3+1)}})}function a_(){return Is(256,512,(s,t,e)=>{s.fillStyle="#0c1230",s.fillRect(0,0,t,e);for(let n=14;n<e-10;n+=22)for(let i=12;i<t-10;i+=20)if(Math.random()<.44){const r=["#ffcc66","#6fe9ff","#ff6fb5","#ffdca8","#7d9dff"];s.fillStyle=r[Math.floor(Math.random()*r.length)],s.globalAlpha=.35+Math.random()*.55,s.fillRect(i,n,10+Math.random()*4,9)}s.globalAlpha=1})}function l_(s){const t=new Le;t.name="ChronoArena",s.add(t),s.fog=new Fa(725552,.0065);const e=new bn({side:Xe,depthWrite:!1,uniforms:{top:{value:new Ot(198166)},mid:{value:new Ot(1054786)},horizon:{value:new Ot(16736074)},sunDir:{value:new w(0,.16,1).normalize()}},vertexShader:"varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",fragmentShader:`
      uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunDir; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.2, 1.0);
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.28, h));
        col = mix(col, top, smoothstep(0.22, 0.8, h));
        float glow = pow(max(dot(normalize(vec3(d.x, max(d.y, 0.02), d.z)), sunDir), 0.0), 8.0);
        col += vec3(1.0, 0.45, 0.25) * glow * 0.55 * (1.0 - smoothstep(0.0, 0.55, h));
        col += vec3(0.16, 0.35, 0.9) * 0.22 * pow(1.0 - abs(h), 6.0) * (d.z < 0.0 ? 1.0 : 0.35);
        gl_FragColor = vec4(col, 1.0);
      }`}),n=new at(new Ha(170,24,14),e);n.renderOrder=-10,s.add(n);const i=[];for(let V=0;V<420;V++){const q=Math.random()*Math.PI*2,O=Math.acos(.15+Math.random()*.85),k=155;i.push(Math.sin(O)*Math.cos(q)*k,Math.cos(O)*k,Math.sin(O)*Math.sin(q)*k)}const r=new _e;r.setAttribute("position",new Kt(i,3));const o=new Lr(r,new Rs({color:12572927,size:.8,sizeAttenuation:!0,transparent:!0,opacity:.85,fog:!1,depthWrite:!1}));s.add(o);const a=Is(256,256,(V,q,O)=>{const k=V.createLinearGradient(0,0,0,O);k.addColorStop(0,"#fff3a0"),k.addColorStop(.45,"#ffb347"),k.addColorStop(.8,"#ff4d7a"),k.addColorStop(1,"#c426a8"),V.beginPath(),V.arc(q/2,O/2,q/2-2,0,Math.PI*2),V.clip(),V.fillStyle=k,V.fillRect(0,0,q,O),V.globalCompositeOperation="destination-out";for(let T=0;T<7;T++){const K=150+T*16;V.fillRect(0,K,q,3+T*1.4)}}),l=new at(new Gi(19,48),new ge({map:a,transparent:!0,fog:!1,toneMapped:!1,depthWrite:!1}));l.position.set(3,30,132),l.lookAt(0,8,0),s.add(l);const c=new at(new Gi(27,48),new ge({color:16738877,transparent:!0,opacity:.13,blending:Pe,fog:!1,depthWrite:!1}));c.position.copy(l.position),c.lookAt(0,8,0),s.add(c);const h=new Le,u=a_(),d=[1120830,1709640,926272,2234180],f=(()=>{let V=1337;return()=>(V=V*16807%2147483647)/2147483647})();for(let V=0;V<34;V++){const q=-Math.PI*.05-f()*Math.PI*.9+Math.PI/2,O=46+f()*28,k=Math.cos(q+Math.PI/2)*O*.9,T=Math.abs(Math.sin(q+Math.PI/2))*O*.75+24,K=5+f()*7,nt=12+f()*34,lt=5+f()*6,Y=new Te({color:d[V%d.length],roughness:.7,metalness:.2,emissive:1780838,emissiveMap:u,emissiveIntensity:1.15}),z=new at(new Wt(K,nt,lt),Y);if(z.position.set(k,nt/2-1,T),z.rotation.y=(f()-.5)*.5,h.add(z),f()<.55){const ut=new at(new Wt(K*.82,.22,.22),new ge({color:f()<.5?Jt.cyan:Jt.magenta,toneMapped:!1}));ut.position.set(k,nt-2+f()*2,T-lt/2-.02),ut.rotation.y=z.rotation.y,h.add(ut)}}for(let V=-1;V<=1;V+=2)for(let q=0;q<4;q++){const O=20+q*7+f()*10,k=new Te({color:1055294,roughness:.75,metalness:.2,emissive:2312352,emissiveMap:u,emissiveIntensity:.95}),T=new at(new Wt(8,O,9),k);T.position.set(V*(36+q*2),O/2-2,-16+q*13),h.add(T)}t.add(h);const m=o_();m.wrapS=m.wrapT=Gn;const _=new Te({map:m,roughness:.46,metalness:.42,color:16777215}),g=new at(new fi(64,64),_);g.rotation.x=-Math.PI/2,g.receiveShadow=!0,t.add(g);const p=new at(new fi(260,260),new Te({color:461851,roughness:.9,metalness:.1}));p.rotation.x=-Math.PI/2,p.position.y=-.08,t.add(p);const y=(V,q=.9,O=Fe)=>new ge({color:V,transparent:!0,opacity:q,blending:Pe,depthWrite:!1,toneMapped:!1,side:O}),b=new at(new qn(6.05,6.16,72),y(Jt.cyan,.8));b.rotation.x=-Math.PI/2,b.position.y=.02,t.add(b);const v=new at(new qn(9,9.05,72),y(Jt.magenta,.55));v.rotation.x=-Math.PI/2,v.position.y=.02,t.add(v);const R=new at(new qn(13.5,13.58,72),y(Jt.amber,.35));R.rotation.x=-Math.PI/2,R.position.y=.02,t.add(R);const C=new Te({color:1252917,roughness:.65,metalness:.35}),I=new Te({color:659746,roughness:.8,metalness:.25}),L=y(Jt.cyan,.85),E=y(Jt.magenta,.8);for(const V of[-1,1])for(let q=0;q<5;q++){const O=-20+q*10;if(V===1&&q===2)continue;const k=new at(new Wt(1,1.3,8.4),C);k.position.set(V*27.2,.65,O),k.castShadow=!1,k.receiveShadow=!0,t.add(k);const T=new at(new Wt(1.04,.08,8.2),V===1?L:E);T.position.set(V*27.2,1.32,O),t.add(T);const K=new at(new Wt(1.3,2.6,1.3),I);K.position.set(V*27.2,1.3,O-4.6),t.add(K);const nt=new at(new Wt(1.36,.14,1.36),y(V===1?Jt.cyan:Jt.magenta,.9));nt.position.set(V*27.2,2.64,O-4.6),t.add(nt)}for(const V of[-1,1])for(let q=0;q<5;q++){const O=V*(-20+q*10);if(V===1&&Math.abs(O)>6)continue;const k=new at(new Wt(8.4,1.3,1),C);k.position.set(O,.65,V*27.2),k.receiveShadow=!0,t.add(k);const T=new at(new Wt(8.2,.08,1.04),V===1?y(Jt.amber,.7):y(Jt.magenta,.65));T.position.set(O,1.32,V*27.2),t.add(T)}const M=new Le;M.position.set(0,0,26.4);const D=new Te({color:1713986,roughness:.45,metalness:.6});for(const V of[-1,1]){const q=new at(new Wt(1.4,8.6,1.6),D);q.position.set(V*6.2,4.3,0),q.castShadow=!0,M.add(q);const O=new at(new Wt(.16,8,1.68),y(Jt.cyan,.9));O.position.set(V*5.48,4.3,.05),M.add(O);const k=new at(new Wt(2.2,.5,2.2),I);k.position.set(V*6.2,.25,0),M.add(k)}const F=new at(new Wt(14.2,1.25,1.7),D);F.position.set(0,8.75,0),M.add(F);const X=new at(new Wt(13.4,.14,1.76),y(Jt.amber,.9));X.position.set(0,8.12,.04),M.add(X);const Q=dr("VOLT RUNNER  //  CHRONO GATE",{w:1024,h:128,size:70,color:"#ffe07a",border:"#ffb23f"});Q.position.set(0,8.75,-.88),Q.scale.set(1.12,.82,1),Q.rotation.y=Math.PI,M.add(Q);const $=new Le;$.position.set(0,4.55,.1);const tt=new at(new Mn(3.3,.2,6,28),new Te({color:2243432,roughness:.3,metalness:.7,emissive:Jt.cyan,emissiveIntensity:1.4}));$.add(tt);const st=new at(new Mn(2.55,.07,5,24),y(Jt.amber,.9));$.add(st);for(let V=0;V<8;V++){const q=V/8*Math.PI*2,O=new at(new Wt(.12,.72,.3),y(V%2?Jt.cyan:Jt.amber,.95));O.position.set(Math.cos(q)*2.98,Math.sin(q)*2.98,0),O.rotation.z=q+Math.PI/2,$.add(O)}M.add($);const j=new ge({color:4973567,transparent:!0,opacity:.18,blending:Pe,depthWrite:!1,side:Fe,toneMapped:!1}),dt=new at(new Gi(2.5,32),j);dt.position.set(0,4.55,-.15),M.add(dt),t.add(M);const gt=dr("SPEED FORCE LAB",{w:768,h:128,color:"#5ef1ff",border:"#2bb7ff"});gt.position.set(-26.6,5.4,1),gt.rotation.y=Math.PI/2,gt.scale.set(3.6,1.5,1),t.add(gt);const wt=dr("SECTOR 07  //  BAY",{w:768,h:128,color:"#ff8ac7",border:"#ff3ea5"});wt.position.set(26.6,5.4,-3),wt.rotation.y=-Math.PI/2,wt.scale.set(3.6,1.5,1),t.add(wt);const Ht=[],se=new En(.22,0);for(const[V,q,O]of[[-16,18,Jt.cyan],[16,18,Jt.magenta],[-18,-16,Jt.amber],[18,-16,Jt.cyan],[-22,6,Jt.magenta],[22,8,Jt.amber]]){const k=new Le;k.position.set(V,0,q);const T=new at(new tn(.1,.2,5.4,6),D);T.position.y=2.7,T.castShadow=!0,k.add(T);const K=new at(new tn(.55,.75,.4,6),I);K.position.y=.2,k.add(K);const nt=new at(se,y(O,.95));nt.position.y=5.6,k.add(nt);const lt=new at(new Mn(.42,.035,4,12),y(O,.7));lt.position.y=5.6,lt.rotation.x=Math.PI/2,k.add(lt);const Y=new Oi(O,26,15,2);Y.position.y=4.7,k.add(Y),k.userData={orb:nt,cage:lt,light:Y,color:O,baseY:5.6,phase:V+q},t.add(k),Ht.push(k)}const ae=[],qt=(V,q,O,k,T)=>ae.push({minX:V-O,maxX:V+O,minZ:q-k,maxZ:q+k,height:T});function et(V,q,O,k,T,K,nt,lt,Y=0){const z=new Le;z.position.set(V,0,q),z.rotation.y=Y;const ut=new Te({color:K,roughness:.55,metalness:.45}),Rt=new Te({color:791588,roughness:.65,metalness:.45}),zt=new at(new Wt(O*2,T,k*2),ut);zt.position.y=T/2+.08,zt.castShadow=!0,zt.receiveShadow=!0,z.add(zt);const Ft=new at(new Wt(O*2+.1,.14,k*2+.1),Rt);Ft.position.y=T+.1,z.add(Ft);const he=new at(new Wt(O*2+.16,.16,k*2+.16),Rt);he.position.y=.08,z.add(he);for(const gn of[-1,1])for(const $n of[-1,1]){const ss=new at(new Wt(.18,T+.08,.18),Rt);ss.position.set(gn*(O-.02),T/2+.08,$n*(k-.02)),z.add(ss)}const fe=Math.max(3,Math.round(O*2/.55));for(let gn=1;gn<fe;gn++){const $n=new at(new Wt(.06,T*.86,.05),Rt);$n.position.set(-O+gn/fe*O*2,T/2+.08,k+.035),z.add($n)}const mn=y(nt,.95),Ue=new at(new Wt(O*2+.06,.07,.07),mn);Ue.position.set(0,T+.02,k+.06),z.add(Ue);const Ve=Ue.clone();Ve.position.z=-k-.06,z.add(Ve);const is=new at(new Wt(O*2+.1,.04,.06),mn);is.position.set(0,.2,k+.07),z.add(is);const gi=dr(lt,{w:512,h:256,color:"#e8f7ff",size:58,border:`#${nt.toString(16).padStart(6,"0")}`});gi.scale.set(Math.min(O*1.25,2.4),1.15,1),gi.position.set(-O*.2,T*.62,k+.075),z.add(gi),t.add(z);const _i=Math.abs(Math.cos(Y))*O+Math.abs(Math.sin(Y))*k,Ns=Math.abs(Math.sin(Y))*O+Math.abs(Math.cos(Y))*k;return qt(V,q,_i+.04,Ns+.04,T),z}et(-9.8,2.4,1.85,1.1,2.25,1784668,Jt.cyan,`CARGO 07
CHRONO LAB`),et(10.1,3.2,1.1,1.9,2.35,3810128,Jt.magenta,`KINETIC
CORE`,Math.PI/2),et(-11.2,10.2,1.45,1.45,2.65,3162938,Jt.amber,`VOLT
CELLS`);function rt(V,q,O,k,T,K=0){const nt=new Le;nt.position.set(V,0,q),nt.rotation.y=K;const lt=new Te({color:8161180,roughness:.82,metalness:.12}),Y=new at(new Wt(O*2,.28,k*2),new Te({color:3818326,roughness:.85}));Y.position.y=.14,Y.castShadow=!0,Y.receiveShadow=!0,nt.add(Y);const z=new at(new Wt(O*2-.2,T-.24,k*2-.16),lt);z.position.y=(T-.24)/2+.26,z.castShadow=!0,z.receiveShadow=!0,nt.add(z);const ut=Is(256,32,(fe,mn,Ue)=>{fe.fillStyle="#f2b632",fe.fillRect(0,0,mn,Ue),fe.fillStyle="#15171d";for(let Ve=-2;Ve<10;Ve++)fe.beginPath(),fe.moveTo(Ve*36,Ue),fe.lineTo(Ve*36+20,Ue),fe.lineTo(Ve*36+40,0),fe.lineTo(Ve*36+20,0),fe.fill()});ut.wrapS=Sr,ut.repeat.x=Math.max(1,Math.round(O*1.2));const Rt=new at(new Wt(O*2-.16,.18,k*2-.12),new Te({map:ut,roughness:.7,emissive:3810816,emissiveIntensity:.35}));Rt.position.y=T-.06,nt.add(Rt);const zt=new at(new Wt(O*2+.06,.04,k*2+.06),y(Jt.cyan,.7));zt.position.y=.03,nt.add(zt),t.add(nt);const Ft=Math.abs(Math.cos(K))*O+Math.abs(Math.sin(K))*k,he=Math.abs(Math.sin(K))*O+Math.abs(Math.cos(K))*k;qt(V,q,Ft,he,T)}rt(-6.8,-2.2,2,.36,1.08,0),rt(7,-1.6,.36,1.9,1.08,0),rt(3.2,11,1.8,.34,1,-.18);function _t(V,q,O,k,T){const K=new Te({color:T,roughness:.6,metalness:.35}),nt=new Te({color:1384499,roughness:.6,metalness:.5}),lt=new Le;lt.position.set(V,k,q);const Y=new at(new Wt(O,O,O),K);Y.castShadow=!0,Y.receiveShadow=!0,lt.add(Y);for(const ut of[-1,1]){const Rt=new at(new Wt(O*.12,O+.03,O+.03),nt);Rt.position.x=ut*O*.44,lt.add(Rt)}const z=new at(new Wt(O*.55,.05,.05),y(Jt.cyan,.9));z.position.set(0,O*.18,O/2+.02),lt.add(z),t.add(lt)}_t(-13.6,-3.6,1.35,.72,2506332),_t(-13.6,-3.6,.92,1.62,3813208),qt(-13.6,-3.6,.74,.74,2.1),_t(14.6,-7.6,1.25,.66,4010831),qt(14.6,-7.6,.7,.7,1.35),_t(1.8,-11.6,1.15,.62,2309200),qt(1.8,-11.6,.64,.64,1.25);function It(V,q,O){const k=new Le;k.position.set(V,0,q);const T=new Te({color:2175050,metalness:.65,roughness:.4}),K=new at(new tn(.8,1,.55,6),T);K.position.y=.275,K.castShadow=!0,k.add(K);const nt=new at(new tn(.48,.6,2.8,6),T);nt.position.y=1.9,nt.castShadow=!0,k.add(nt);const lt=new at(new Or(.62,0),new Te({color:9431551,emissive:O,emissiveIntensity:1.8,roughness:.2,metalness:.3}));lt.position.y=4,lt.castShadow=!0,k.add(lt);const Y=new at(new Mn(.84,.08,5,16),y(O,.9));Y.rotation.x=Math.PI/2,Y.position.y=2.7,k.add(Y);const z=Y.clone();z.position.y=1.25,z.scale.setScalar(1.16),k.add(z);const ut=new Oi(O,34,14,2);return ut.position.y=3.8,k.add(ut),t.add(k),qt(V,q,.82,.82,3),{group:k,crystal:lt,ringA:Y,ringB:z,color:O,phase:V*.7+q}}const At=[It(12.8,-1.4,Jt.violet),It(-3,15.8,Jt.cyan),It(15.5,12.8,Jt.amber)],jt=new rf(8825343,1840182,1.15);s.add(jt);const ee=new Vl(16765872,2.5);ee.position.set(7,17,-9),ee.target.position.set(0,0,3),ee.castShadow=!0,ee.shadow.mapSize.set(1024,1024),ee.shadow.camera.left=-20,ee.shadow.camera.right=20,ee.shadow.camera.top=20,ee.shadow.camera.bottom=-20,ee.shadow.camera.near=1,ee.shadow.camera.far=55,ee.shadow.bias=-8e-4,ee.shadow.normalBias=.035,s.add(ee,ee.target);const P=new Vl(6266367,1.1);P.position.set(-12,9,13),s.add(P);const le=new Oi(4185343,95,32,2);le.position.set(0,5.2,23.5),s.add(le);const Bt=new Oi(16747594,38,22,2);Bt.position.set(0,7.5,1.5),s.add(Bt);const Lt=96,yt=new Float32Array(Lt*3),ce=[],Mt=new Float32Array(Lt*6);for(let V=0;V<Lt;V++){const q=new w((f()-.5)*58,.3+f()*7.5,(f()-.5)*58);yt.set([q.x,q.y,q.z],V*3),ce.push({speed:6+f()*9,len:.45+f()*1.2,phase:f()*10})}const kt=new _e;kt.setAttribute("position",new Ce(Mt,3));const Se=new md(kt,new Yc({color:9430271,transparent:!0,opacity:.27,blending:Pe,depthWrite:!1,toneMapped:!1}));Se.frustumCulled=!1,t.add(Se);const de=150,A=new Float32Array(de*3),x=[];for(let V=0;V<de;V++){const q=[(f()-.5)*44,.4+f()*6,(f()-.5)*44];A.set(q,V*3),x.push({x:q[0],y:q[1],z:q[2],ph:f()*6.28,sp:.5+f()})}const B=new _e;B.setAttribute("position",new Ce(A,3));const Z=new Lr(B,new Rs({color:10149887,size:.09,transparent:!0,opacity:.7,blending:Pe,depthWrite:!1,toneMapped:!1}));t.add(Z);const ot=[[-16,5.2,18,Jt.cyan],[16,5.2,18,Jt.magenta],[0,4.2,25.8,Jt.cyan],[12.8,4,-1.4,Jt.violet],[-3,4,15.8,Jt.cyan]];let W=null,St=0,ht=0;function Et(){W&&(t.remove(W),W=null);const V=ot[Math.floor(f()*ot.length)],q=new w(V[0],V[1],V[2]),O=q.clone().add(new w((f()-.5)*4.5,(f()-.5)*2.2,(f()-.5)*2));O.y=Math.max(.4,O.y);const k=new w(0,4,-12);W=Tt(q,O,V[3],k),t.add(W),St=.12+f()*.1}function Tt(V,q,O,k){const T=[];for(let zt=0;zt<=7;zt++){const Ft=zt/7,he=new w().lerpVectors(V,q,Ft);zt>0&&zt<7&&(he.x+=(f()-.5)*.55,he.y+=(f()-.5)*.55,he.z+=(f()-.5)*.55),T.push(he)}const nt=[],lt=new w,Y=new w,z=new w;for(let zt=0;zt<7;zt++){const Ft=T[zt],he=T[zt+1];lt.subVectors(he,Ft).normalize(),z.subVectors(k,Ft),Y.crossVectors(lt,z).normalize().multiplyScalar(.035);const fe=[Ft.x+Y.x,Ft.y+Y.y,Ft.z+Y.z],mn=[Ft.x-Y.x,Ft.y-Y.y,Ft.z-Y.z],Ue=[he.x+Y.x,he.y+Y.y,he.z+Y.z],Ve=[he.x-Y.x,he.y-Y.y,he.z-Y.z];nt.push(...fe,...mn,...Ue,...mn,...Ve,...Ue)}const ut=new _e;ut.setAttribute("position",new Kt(nt,3));const Rt=new at(ut,new ge({color:O,transparent:!0,opacity:.85,blending:Pe,depthWrite:!1,side:Fe,toneMapped:!1}));return Rt.frustumCulled=!1,Rt}let it=0;function pt(V){if(V<=0)return;it+=V,$.rotation.z+=V*.55,st.rotation.z-=V*.8,tt.rotation.x=Math.sin(it*.7)*.12,j.opacity=.14+Math.sin(it*2.4)*.05;for(const k of Ht){const T=k.userData;T.orb.position.y=T.baseY+Math.sin(it*1.8+T.phase)*.12,T.cage.rotation.z+=V*.9,T.cage.rotation.x=Math.PI/2+Math.sin(it*.6+T.phase)*.4,T.light.intensity=24+Math.sin(it*4+T.phase)*6}for(const k of At)k.crystal.rotation.y+=V*.8,k.crystal.position.y=4+Math.sin(it*1.7+k.phase)*.1,k.ringA.rotation.z+=V*.6,k.ringB.rotation.z-=V*.45;const q=kt.attributes.position.array;for(let k=0;k<Lt;k++){const T=ce[k];let K=yt[k*3]+(it*T.speed+T.phase*5)%62-31;K>31&&(K-=62);const nt=yt[k*3+1]+Math.sin(it*1.3+T.phase)*.3,lt=yt[k*3+2]+Math.cos(it*.9+T.phase)*.4;q[k*6]=K,q[k*6+1]=nt,q[k*6+2]=lt,q[k*6+3]=K-T.len,q[k*6+4]=nt+Math.sin(it*2+T.phase)*.08,q[k*6+5]=lt+T.len*.22}kt.attributes.position.needsUpdate=!0;const O=B.attributes.position.array;for(let k=0;k<de;k++){const T=x[k];O[k*3]=T.x+Math.sin(it*.35*T.sp+T.ph)*1.4,O[k*3+1]=T.y+Math.sin(it*.6*T.sp+T.ph)*.5,O[k*3+2]=T.z+Math.cos(it*.3*T.sp+T.ph)*1.2}B.attributes.position.needsUpdate=!0,ht-=V,ht<=0&&(ht=.4+Math.random()*1.1,Et()),W&&(St-=V,W.material.opacity=Math.max(0,St*6)*.85,St<=0&&(t.remove(W),W.geometry.dispose(),W.material.dispose(),W=null))}return{group:t,colliders:ae,bounds:r_,update:pt,get time(){return it},portal:{chronoRing:$,torusInner:st,gateMat:j},sunMesh:l,targetSpawns:[new w(-4.9,0,2.6),new w(5.1,0,2.8),new w(0,0,8.4)],playerSpawn:new w(0,0,-6.8)}}function c_(s,t=!1){const e=s[0].index!==null,n=new Set(Object.keys(s[0].attributes)),i=new Set(Object.keys(s[0].morphAttributes)),r={},o={},a=s[0].morphTargetsRelative,l=new _e;let c=0;for(let h=0;h<s.length;++h){const u=s[h];let d=0;if(e!==(u.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(const f in u.attributes){if(!n.has(f))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have compatible attributes; make sure "'+f+'" attribute exists among all geometries, or in none of them.'),null;r[f]===void 0&&(r[f]=[]),r[f].push(u.attributes[f]),d++}if(d!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of attributes."),null;if(a!==u.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(const f in u.morphAttributes){if(!i.has(f))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+".  .morphAttributes must be consistent throughout all geometries."),null;o[f]===void 0&&(o[f]=[]),o[f].push(u.morphAttributes[f])}if(t){let f;if(e)f=u.index.count;else if(u.attributes.position!==void 0)f=u.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". The geometry must have either an index or a position attribute"),null;l.addGroup(c,f,h),c+=f}}if(e){let h=0;const u=[];for(let d=0;d<s.length;++d){const f=s[d].index;for(let m=0;m<f.count;++m)u.push(f.getX(m)+h);h+=s[d].attributes.position.count}l.setIndex(u)}for(const h in r){const u=fc(r[h]);if(!u)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" attribute."),null;l.setAttribute(h,u)}for(const h in o){const u=o[h][0].length;if(u===0)break;l.morphAttributes=l.morphAttributes||{},l.morphAttributes[h]=[];for(let d=0;d<u;++d){const f=[];for(let _=0;_<o[h].length;++_)f.push(o[h][_][d]);const m=fc(f);if(!m)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" morphAttribute."),null;l.morphAttributes[h].push(m)}}return l}function fc(s){let t,e,n,i=-1,r=0;for(let c=0;c<s.length;++c){const h=s[c];if(t===void 0&&(t=h.array.constructor),t!==h.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(e===void 0&&(e=h.itemSize),e!==h.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=h.normalized),n!==h.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(i===-1&&(i=h.gpuType),i!==h.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=h.count*e}const o=new t(r),a=new Ce(o,e,n);let l=0;for(let c=0;c<s.length;++c){const h=s[c];if(h.isInterleavedBufferAttribute){const u=l/e;for(let d=0,f=h.count;d<f;d++)for(let m=0;m<e;m++){const _=h.getComponent(d,m);a.setComponent(d+u,m,_)}}else o.set(h.array,l);l+=h.count*e}return i!==void 0&&(a.gpuType=i),a}const h_=[["Root",null,[0,0,0]],["Hips","Root",[0,.98,0]],["Spine","Hips",[0,.12,0]],["Chest","Spine",[0,.16,0]],["Neck","Chest",[0,.25,0]],["Head","Neck",[0,.1,0]],["ShoulderL","Chest",[.2,.18,0]],["UpperArmL","ShoulderL",[.07,0,0]],["LowerArmL","UpperArmL",[0,-.29,0]],["HandL","LowerArmL",[0,-.27,0]],["ShoulderR","Chest",[-.2,.18,0]],["UpperArmR","ShoulderR",[-.07,0,0]],["LowerArmR","UpperArmR",[0,-.29,0]],["HandR","LowerArmR",[0,-.27,0]],["UpperLegL","Hips",[.105,-.045,0]],["LowerLegL","UpperLegL",[0,-.43,0]],["FootL","LowerLegL",[0,-.44,0]],["UpperLegR","Hips",[-.105,-.045,0]],["LowerLegR","UpperLegR",[0,-.43,0]],["FootR","LowerLegR",[0,-.44,0]]],Wi=Math.PI/180,pc=new nn;function Dr(s=0,t=0,e=0,n="XYZ"){return pc.set(s*Wi,t*Wi,e*Wi,n),new Oe().setFromEuler(pc)}function u_(s,t,e,n,{pos:i=[0,0,0],rot:r=[0,0,0],scale:o=[1,1,1],color2:a=null}={}){const l=s.index?s.toNonIndexed():s.clone();for(const m of Object.keys(l.attributes))["position","normal","uv"].includes(m)||l.deleteAttribute(m);l.attributes.uv||l.setAttribute("uv",new Ce(new Float32Array(l.attributes.position.count*2),2));const c=new Zt().compose(new w(...i),new Oe().setFromEuler(new nn(r[0]*Wi,r[1]*Wi,r[2]*Wi)),new w(...o));l.applyMatrix4(c);const h=l.attributes.position.count,u=new Float32Array(h*3),d=new Ot(t),f=a?new Ot(a):null;for(let m=0;m<h;m++){const _=f&&l.attributes.position.getY(m)>i[1]?f:d;u[m*3]=_.r,u[m*3+1]=_.g,u[m*3+2]=_.b}return n&&l.applyMatrix4(n),l.setAttribute("color",new Ce(u,3)),{g:l,boneIndex:e,count:h}}function mh({palette:s,roughness:t=.55,metalness:e=.25,emissive:n=0}){const i=new Le;i.name="HumanoidRig";const r={},o=[],a={};h_.forEach(([L,E,M],D)=>{const F=new qc;F.name=L,F.position.set(...M),r[L]=F,o.push(F),a[L]=D,E?r[E].add(F):i.add(F)}),i.updateMatrixWorld(!0);const l=a,c=s,h=[],u=(L,E,M,D)=>h.push(u_(L,E,l[M],o[l[M]].matrixWorld,D)),d=(L,E=0)=>new En(L,E),f=(L,E,M,D=6)=>new tn(L,E,M,D,1),m=(L,E,M)=>new Wt(L,E,M);u(f(.165,.14,.2),c.primary,"Hips",{pos:[0,-.035,0],scale:[1,1,.72]}),u(f(.172,.158,.22),c.secondary,"Spine",{pos:[0,.045,0],scale:[1,1,.68]}),u(f(.275,.19,.37),c.primary,"Chest",{pos:[0,.17,0],scale:[1,1,.64],color2:c.accent}),u(m(.24,.09,.035),c.secondary,"Chest",{pos:[0,.29,.145]}),u(m(.3,.05,.06),c.dark,"Spine",{pos:[0,.135,.105]}),u(m(.34,.055,.24),c.dark,"Hips",{pos:[0,.075,0]}),u(m(.09,.085,.04),c.accent,"Hips",{pos:[0,.075,.115]}),u(f(.065,.075,.1,6),c.skin,"Neck",{pos:[0,.04,0]}),u(d(.118,1),c.primary,"Head",{pos:[0,.11,0],scale:[.92,1.14,1]}),u(m(.155,.085,.075),c.skin,"Head",{pos:[0,.055,.072]}),u(m(.17,.042,.09),c.primary,"Head",{pos:[0,.135,.045]});for(const L of[-1,1])u(new Hn(.032,.11,4),c.accent,"Head",{pos:[L*.128,.125,-.025],rot:[0,0,L*-78],scale:[1,1,.55]});for(const L of["L","R"])u(d(.092,1),c.secondary,`UpperArm${L}`,{pos:[0,-.01,0],scale:[1.05,.9,.95]}),u(f(.074,.058,.28),c.primary,`UpperArm${L}`,{pos:[0,-.135,0]}),u(d(.064,0),c.dark,`LowerArm${L}`,{pos:[0,-.005,0]}),u(f(.062,.047,.255),c.secondary,`LowerArm${L}`,{pos:[0,-.13,0]}),u(f(.055,.052,.075),c.dark,`LowerArm${L}`,{pos:[0,-.225,0]}),u(d(.06,0),c.accent,`Hand${L}`,{pos:[0,-.035,0],scale:[.95,1.12,1.05]}),u(m(.07,.035,.065),c.dark,`Hand${L}`,{pos:[0,-.03,.02]});for(const L of["L","R"])u(f(.088,.066,.415),c.primary,`UpperLeg${L}`,{pos:[0,-.215,0]}),u(d(.071,0),c.dark,`LowerLeg${L}`,{pos:[0,0,.012]}),u(m(.095,.12,.055),c.secondary,`LowerLeg${L}`,{pos:[0,-.105,.05],rot:[-8,0,0]}),u(f(.068,.05,.405),c.secondary,`LowerLeg${L}`,{pos:[0,-.215,0]}),u(f(.058,.061,.1),c.dark,`LowerLeg${L}`,{pos:[0,-.36,0]}),u(m(.112,.095,.25),c.dark,`Foot${L}`,{pos:[0,-.025,.055],scale:[1,1,1]}),u(m(.118,.045,.14),c.accent,`Foot${L}`,{pos:[0,.02,.06]}),u(m(.122,.035,.26),c.primary,`Foot${L}`,{pos:[0,-.057,.055]}),u(d(.058,0),c.secondary,`UpperLeg${L}`,{pos:[0,-.005,0],scale:[1,1,1]});const _=h.map(L=>L.g),g=c_(_,!1),p=g.attributes.position.count,y=new Uint16Array(p*4),b=new Float32Array(p*4);let v=0;h.forEach(L=>{for(let E=0;E<L.count;E++)y[(v+E)*4]=L.boneIndex,b[(v+E)*4]=1;v+=L.count}),g.setAttribute("skinIndex",new Na(y,4)),g.setAttribute("skinWeight",new Kt(b,4)),g.computeVertexNormals(),g.computeBoundingSphere();const R=new Te({vertexColors:!0,flatShading:!0,roughness:t,metalness:e,emissive:n,emissiveIntensity:.25}),C=new ld(g,R);C.name="HumanoidBody",C.castShadow=!0,C.receiveShadow=!0,C.frustumCulled=!1,i.add(C),i.updateMatrixWorld(!0);const I=new Oa(o);return C.bind(I),C.boundingSphere=new jn(new w(0,1,0),1.6),{rig:i,bones:r,boneList:o,skeleton:I,mesh:C,material:R}}const ba=["Hips","Spine","Chest","Neck","Head","UpperArmL","LowerArmL","HandL","UpperArmR","LowerArmR","HandR","UpperLegL","LowerLegL","FootL","UpperLegR","LowerLegR","FootR"];function fr(s,t,e,{keys:n=12,loop:i=!0}={}){const r=[],o=n+1;for(let d=0;d<o;d++)r.push(t*d/n);const a=e,l={},c={};for(let d=0;d<o;d++){const f=a(d/n,r[d]);f.hipsY!==void 0&&(l[d]=f.hipsY);for(const m of ba){const _=f[m]||[0,0,0];c[m]||(c[m]=[]);const g=Dr(_[0],_[1],_[2]);c[m].push(g.x,g.y,g.z,g.w)}}const h=[];for(const d of ba){const f=new Float32Array(o*4);c[d].forEach((m,_)=>f[_]=m),h.push(new ts(`${d}.quaternion`,r,f))}if(Object.keys(l).length){const d=new Float32Array(o*3);for(let f=0;f<o;f++)d[f*3]=0,d[f*3+1]=l[f]??.98,d[f*3+2]=0;h.push(new Zi("Hips.position",r,d))}const u=new Ir(s,t,h);return u.userData.loop=i,u}const ki=Math.PI*2;function we(s={}){return{Hips:[3,0,0],hipsY:.94,Spine:[4,0,0],Chest:[3,0,0],Neck:[-4,0,0],Head:[-3,0,0],UpperArmL:[-24,0,11],LowerArmL:[-78,0,0],HandL:[-8,0,0],UpperArmR:[-30,0,-11],LowerArmR:[-86,0,0],HandR:[-8,0,0],UpperLegL:[-12,0,4],LowerLegL:[24,0,0],FootL:[-12,0,0],UpperLegR:[-10,0,-5],LowerLegR:[22,0,0],FootR:[-12,0,0],...s}}function Di(s,t,e){const n=[],i=e.map(a=>a[0]);for(const a of ba){const l=[];e.forEach(([,c])=>{const h=Dr(...c[a]||[0,0,0]);l.push(h.x,h.y,h.z,h.w)}),n.push(new ts(`${a}.quaternion`,i,new Float32Array(l)))}if(e.some(([,a])=>a.hipsY!==void 0)){const a=new Float32Array(e.length*3);e.forEach(([,l],c)=>{a[c*3+1]=l.hipsY??.98}),n.push(new Zi("Hips.position",i,a))}const o=new Ir(s,t,n);return o.userData.loop=!1,o}function d_(){const s={};s.Idle=fr("Idle",2.8,o=>{const a=o*ki,l=Math.sin(a),c=Math.cos(a);return{Hips:[3+c*.8,l*.8,0],hipsY:.94+Math.sin(a*2)*.006,Spine:[4.5+l*.8,-l*.8,0],Chest:[3+Math.sin(a*2)*1.2,l*1.2,0],Neck:[-4,0,0],Head:[-3.5+c*.8,-2.2*l,0],UpperArmL:[-24+l*2.4,0,11+c*1.2],LowerArmL:[-78+c*3,0,0],HandL:[-8,0,0],UpperArmR:[-30-l*2.4,0,-11-c*1.2],LowerArmR:[-86+c*3,0,0],HandR:[-8,0,0],UpperLegL:[-12+c*.8,0,4],LowerLegL:[24-c*1.6,0,0],FootL:[-12+c*.8,0,0],UpperLegR:[-10-c*.8,0,-5],LowerLegR:[22+c*1.6,0,0],FootR:[-12-c*.8,0,0]}},{keys:28});const t=(o,a,l)=>{s[o]=fr(o,a,c=>{const h=c*ki,u=Math.sin(h),d=Math.cos(h),f=Math.sin(h*2),m=Math.cos(h*2),_=-l.legAmp*d-l.legBias,g=l.legAmp*d-l.legBias,p=l.kneeBase+l.kneeAmp*Math.max(0,-u)+l.kneeBias*.35,y=l.kneeBase+l.kneeAmp*Math.max(0,u)+l.kneeBias*.35,b=l.armAmp*d-l.armBias,v=-l.armAmp*d-l.armBias;return{Hips:[l.lean*.35,-l.twist*d,l.sway*u],hipsY:.98-l.crouch+l.bounce*m,Spine:[l.lean*.4,l.twist*.5*d,0],Chest:[l.lean*.25+l.breath*f,l.twist*.9*d,0],Neck:[-l.lean*.45,-l.twist*.5*d,0],Head:[-l.lean*.35,-l.twist*.4*d,0],UpperArmL:[b,0,l.armOut+2*d],LowerArmL:[-l.elbow-l.elbowAmp*(.5+.5*d),0,0],HandL:[-6,0,0],UpperArmR:[v,0,-l.armOut-2*d],LowerArmR:[-l.elbow-l.elbowAmp*(.5-.5*d),0,0],HandR:[-6,0,0],UpperLegL:[_,0,4],LowerLegL:[p,0,0],FootL:[-_*.6-p*.35,0,0],UpperLegR:[g,0,-4],LowerLegR:[y,0,0],FootR:[-g*.6-y*.35,0,0]}},{keys:24})};t("Walk",.92,{legAmp:27,legBias:5,kneeBase:8,kneeAmp:40,kneeBias:8,armAmp:27,armBias:5,elbow:38,elbowAmp:20,armOut:8,lean:7,crouch:.025,bounce:.013,twist:7,sway:1.5,breath:1}),t("Jog",.62,{legAmp:43,legBias:10,kneeBase:18,kneeAmp:68,kneeBias:22,armAmp:46,armBias:14,elbow:78,elbowAmp:24,armOut:9,lean:14,crouch:.05,bounce:.03,twist:11,sway:2.2,breath:2}),t("SuperRun",.34,{legAmp:67,legBias:16,kneeBase:26,kneeAmp:105,kneeBias:38,armAmp:68,armBias:34,elbow:92,elbowAmp:28,armOut:8,lean:22,crouch:.085,bounce:.04,twist:16,sway:2.6,breath:1}),s.SuperRun.tracks.forEach(a=>{if(a.name==="Spine.quaternion")for(let l=0;l<a.values.length;l+=4)new Oe().fromArray(a.values,l).multiply(Dr(14,0,0)).toArray(a.values,l);if(a.name==="Neck.quaternion"||a.name==="Head.quaternion")for(let l=0;l<a.values.length;l+=4)new Oe().fromArray(a.values,l).multiply(Dr(-10,0,0)).toArray(a.values,l)}),s.Fall=fr("Fall",.8,o=>{const a=o*ki,l=Math.sin(a),c=Math.cos(a);return{Hips:[6,0,l*2],hipsY:.98,Spine:[8,l*2,0],Chest:[2,-l*2,0],Neck:[-8,0,0],Head:[-6+c*2,0,0],UpperArmL:[-18+l*4,0,58+c*6],LowerArmL:[-55+c*6,0,0],HandL:[-8,0,0],UpperArmR:[-42-l*4,0,-48-c*6],LowerArmR:[-78+c*6,0,0],HandR:[-8,0,0],UpperLegL:[-55+l*5,0,6],LowerLegL:[78+c*5,0,0],FootL:[-18,0,0],UpperLegR:[18-l*5,0,-6],LowerLegR:[42-c*5,0,0],FootR:[-22,0,0]}},{keys:16}),s.Jump=Di("Jump",.42,[[0,we()],[.07,{...we(),Hips:[14,0,0],hipsY:.8,Spine:[18,0,0],Chest:[10,0,0],Neck:[-15,0,0],Head:[-10,0,0],UpperArmL:[35,0,18],LowerArmL:[-55,0,0],UpperArmR:[35,0,-18],LowerArmR:[-55,0,0],UpperLegL:[-48,0,8],LowerLegL:[88,0,0],FootL:[-35,0,0],UpperLegR:[-48,0,-8],LowerLegR:[88,0,0],FootR:[-35,0,0]}],[.17,{...we(),Hips:[-4,0,0],hipsY:1.02,Spine:[-6,0,0],Chest:[-4,0,0],Head:[4,0,0],UpperArmL:[-125,0,22],LowerArmL:[-15,0,0],UpperArmR:[55,0,-22],LowerArmR:[-30,0,0],UpperLegL:[-28,0,5],LowerLegL:[22,0,0],FootL:[18,0,0],UpperLegR:[18,0,-5],LowerLegR:[24,0,0],FootR:[20,0,0]}],[.42,{...we(),Hips:[4,0,0],hipsY:1,Spine:[4,0,0],Chest:[0,0,0],UpperArmL:[-35,0,55],LowerArmL:[-45,0,0],UpperArmR:[-40,0,-48],LowerArmR:[-65,0,0],UpperLegL:[-52,0,6],LowerLegL:[82,0,0],FootL:[-20,0,0],UpperLegR:[15,0,-6],LowerLegR:[45,0,0],FootR:[-20,0,0]}]]),s.Land=Di("Land",.34,[[0,{...we(),Hips:[18,0,0],hipsY:.72,Spine:[22,0,0],Chest:[10,0,0],Neck:[-18,0,0],Head:[-12,0,0],UpperArmL:[-55,0,28],LowerArmL:[-35,0,0],UpperArmR:[-55,0,-28],LowerArmR:[-35,0,0],UpperLegL:[-62,0,10],LowerLegL:[105,0,0],FootL:[-40,0,0],UpperLegR:[-62,0,-10],LowerLegR:[105,0,0],FootR:[-40,0,0]}],[.14,{...we(),Hips:[8,0,0],hipsY:.88,Spine:[10,0,0],UpperLegL:[-26,0,7],LowerLegL:[46,0,0],UpperLegR:[-26,0,-7],LowerLegR:[46,0,0]}],[.34,we()]]);const e={hipsY:.9,Hips:[8,0,0],Spine:[8,0,0],Neck:[-8,0,0],Head:[-4,0,0],UpperLegL:[-30,0,6],LowerLegL:[38,0,0],FootL:[4,0,0],UpperLegR:[14,0,-8],LowerLegR:[30,0,0],FootR:[-22,0,0]},n={...e,Hips:[8,10,0],Spine:[8,8,0],Chest:[4,26,0],Head:[-4,-24,0],UpperArmR:[-86,8,-4],LowerArmR:[-6,0,0],HandR:[0,0,0],UpperArmL:[12,0,16],LowerArmL:[-108,0,0],HandL:[-10,0,0]},i={...e,Hips:[8,-10,0],Spine:[8,-8,0],Chest:[4,-26,0],Head:[-4,24,0],UpperArmL:[-86,-8,4],LowerArmL:[-6,0,0],HandL:[0,0,0],UpperArmR:[12,0,-16],LowerArmR:[-108,0,0],HandR:[-10,0,0]};s.PunchBarrage=Di("PunchBarrage",.1,[[0,n],[.05,i],[.1,n]]),s.PunchBarrage._punch=!0,s.Throw=Di("Throw",.62,[[0,we()],[.16,{...we(),Hips:[4,-20,0],hipsY:.88,Spine:[6,-14,0],Chest:[2,-36,0],Neck:[-4,24,0],Head:[-2,22,0],UpperLegL:[-34,0,7],LowerLegL:[48,0,0],FootL:[8,0,0],UpperLegR:[16,0,-8],LowerLegR:[38,0,0],FootR:[-30,0,0],UpperArmR:[48,0,-28],LowerArmR:[-112,0,0],HandR:[-10,0,0],UpperArmL:[-62,0,12],LowerArmL:[-28,0,0],HandL:[-5,0,0]}],[.3,{...we(),Hips:[15,16,0],hipsY:.86,Spine:[17,12,0],Chest:[8,34,0],Neck:[-14,-22,0],Head:[-6,-20,0],UpperLegL:[-46,0,7],LowerLegL:[58,0,0],FootL:[8,0,0],UpperLegR:[28,0,-8],LowerLegR:[24,0,0],FootR:[-28,0,0],UpperArmR:[-92,4,-4],LowerArmR:[-4,0,0],HandR:[0,0,0],UpperArmL:[42,0,24],LowerArmL:[-42,0,0],HandL:[-6,0,0]}],[.39,{...we(),Hips:[8,10,0],hipsY:.9,Spine:[8,8,0],Chest:[0,20,0],Neck:[-4,-12,0],Head:[-2,-10,0],UpperLegL:[-38,0,7],LowerLegL:[48,0,0],UpperLegR:[22,0,-8],LowerLegR:[30,0,0],FootR:[-24,0,0],UpperArmR:[-76,12,-16],LowerArmR:[-32,0,0],UpperArmL:[26,0,22],LowerArmL:[-58,0,0]}],[.62,we()]]);const r={Hips:[12,0,0],hipsY:.86,Spine:[12,0,0],Chest:[4,0,0],Neck:[-10,0,0],Head:[-8,0,0],UpperArmL:[-6,0,88],LowerArmL:[-8,0,0],HandL:[0,0,0],UpperArmR:[-6,0,-88],LowerArmR:[-8,0,0],HandR:[0,0,0],UpperLegL:[-38,0,12],LowerLegL:[64,0,0],FootL:[-24,0,0],UpperLegR:[-38,0,-12],LowerLegR:[64,0,0],FootR:[-24,0,0]};return s.Tornado=Di("Tornado",2.35,[[0,we()],[.16,r],[1.86,{...r,UpperArmL:[-8,0,92],UpperArmR:[-8,0,-92],Chest:[6,4,0],hipsY:.88}],[2.02,{...r,Hips:[20,0,0],hipsY:.78,Spine:[20,0,0],UpperArmL:[-52,-26,22],LowerArmL:[-105,0,0],UpperArmR:[-52,26,-22],LowerArmR:[-105,0,0],UpperLegL:[-52,0,10],LowerLegL:[86,0,0],UpperLegR:[-52,0,-10],LowerLegR:[86,0,0],FootL:[-34,0,0],FootR:[-34,0,0]}],[2.2,{...r,Hips:[-4,0,0],hipsY:.99,Spine:[-8,0,0],Chest:[-8,0,0],Neck:[2,0,0],Head:[4,0,0],UpperArmL:[-24,0,112],LowerArmL:[-12,0,0],UpperArmR:[-24,0,-112],LowerArmR:[-12,0,0],UpperLegL:[-10,0,8],LowerLegL:[18,0,0],FootL:[-8,0,0],UpperLegR:[-10,0,-8],LowerLegR:[18,0,0],FootR:[-8,0,0]}],[2.35,we()]]),s.TimeStopCast=Di("TimeStopCast",.72,[[0,we()],[.16,{...we(),Hips:[6,0,0],hipsY:.9,Spine:[8,0,0],Chest:[4,0,0],UpperArmL:[-24,0,64],LowerArmL:[-86,0,0],UpperArmR:[-24,0,-64],LowerArmR:[-86,0,0],UpperLegL:[-22,0,8],LowerLegL:[36,0,0],UpperLegR:[-22,0,-8],LowerLegR:[36,0,0],FootL:[-14,0,0],FootR:[-14,0,0]}],[.33,{...we(),Hips:[5,0,0],hipsY:.91,Spine:[7,0,0],Chest:[5,0,0],Neck:[-4,0,0],Head:[-4,0,0],UpperArmL:[-74,-34,4],LowerArmL:[-42,0,0],HandL:[-8,0,0],UpperArmR:[-74,34,-4],LowerArmR:[-42,0,0],HandR:[-8,0,0],UpperLegL:[-24,0,8],LowerLegL:[40,0,0],UpperLegR:[-24,0,-8],LowerLegR:[40,0,0],FootL:[-16,0,0],FootR:[-16,0,0]}],[.42,{...we(),Hips:[8,0,0],hipsY:.88,Spine:[8,0,0],Chest:[4,0,0],UpperArmL:[-72,-34,4],LowerArmL:[-46,0,0],UpperArmR:[-72,34,-4],LowerArmR:[-46,0,0],UpperLegL:[-28,0,8],LowerLegL:[46,0,0],UpperLegR:[-28,0,-8],LowerLegR:[46,0,0],FootL:[-18,0,0],FootR:[-18,0,0]}],[.5,{...we(),Hips:[-2,0,0],hipsY:.86,Spine:[-8,0,0],Chest:[-10,0,0],Neck:[2,0,0],Head:[4,0,0],UpperArmL:[-16,0,82],LowerArmL:[-18,0,0],UpperArmR:[-16,0,-82],LowerArmR:[-18,0,0],UpperLegL:[-36,0,13],LowerLegL:[62,0,0],FootL:[-26,0,0],UpperLegR:[-36,0,-13],LowerLegR:[62,0,0],FootR:[-26,0,0]}],[.72,we()]]),s.VibrateOverlay=fr("VibrateOverlay",.06,o=>{const a=o*ki,l=Math.sin(a),c=Math.cos(a);return{Hips:[0,0,l*2.2],Spine:[c*1.8,l*2.4,0],Chest:[l*2.2,c*2.8,0],Neck:[c*2,0,0],Head:[l*2.6,c*3,0],UpperArmL:[c*3,0,l*3.2],LowerArmL:[l*4,0,0],HandL:[c*5,0,0],UpperArmR:[l*3,0,-c*3.2],LowerArmR:[c*4,0,0],HandR:[l*5,0,0],UpperLegL:[l*1.5,0,0],LowerLegL:[c*1.5,0,0],FootL:[0,0,0],UpperLegR:[-l*1.5,0,0],LowerLegR:[-c*1.5,0,0],FootR:[0,0,0]}},{keys:6}),s}function f_(s,t,e){let n=(t-s+Math.PI)%ki-Math.PI;return n<-Math.PI&&(n+=ki),s+n*e}const p_={primary:13966896,secondary:9966630,dark:1514537,accent:16761631,skin:14260844};function m_(){const s=new th,t=[[-.015,.125],[.085,.125],[.024,.028],[.09,.028],[-.04,-.14],[-.012,-.028],[-.09,-.028]];s.moveTo(t[0][0],t[0][1]);for(let e=1;e<t.length;e++)s.lineTo(t[e][0],t[e][1]);return s.closePath(),new Va(s)}class g_{constructor(t){this.scene=t,this.rig=mh({palette:p_,roughness:.42,metalness:.38,emissive:0}),this.root=this.rig.rig,this.bones=this.rig.bones,this.baseMat=this.rig.material,this.root.position.set(0,0,-6.8),this.position=this.root.position,this.yaw=0,this.spinAngle=0,this.jitter=new w,t.add(this.root),this._buildAccessories(),this._buildAnimations(),this.baseName="Idle",this.overrideName=null,this.vibTarget=0,this.vibWeight=0,this.phaseMix=0,this.phaseTarget=0,this.lookYaw=0}_buildAccessories(){const t=this.bones;this.glow=new ge({color:16769354,toneMapped:!1,side:Fe}),this.glowPale=new ge({color:16774064,toneMapped:!1}),this.darkGlow=new ge({color:2363919,toneMapped:!1}),this.extras=[];const e=(i,r,o=[0,0,0],a=[0,0,0],l=[1,1,1])=>(i.position.set(...o),i.rotation.set(...a),i.scale.set(...l),r.add(i),this.extras.push(i),i),n=m_();e(new at(n,this.glow),t.Chest,[0,.22,.172],[0,0,0],[.82,.82,.82]),e(new at(n,this.glow),t.Chest,[0,.22,-.172],[0,Math.PI,0],[.95,.95,.95]),e(new at(new Wt(.065,.022,.026),this.glowPale),t.Head,[.045,.122,.102],[0,0,-.16]),e(new at(new Wt(.065,.022,.026),this.glowPale),t.Head,[-.045,.122,.102],[0,0,.16]);for(const i of[-1,1])e(new at(new Hn(.034,.15,4),this.glow),t.Head,[i*.13,.15,-.02],[0,0,i*-Math.PI/2],[1,1,.55]);for(const i of["L","R"]){const r=i==="L"?1:-1;e(new at(new Mn(.058,.018,5,10),this.glow),t[`LowerArm${i}`],[0,-.195,0],[Math.PI/2,0,0],[1,1,1]),e(new at(new Hn(.036,.17,4),this.glow),t[`LowerArm${i}`],[0,.03,-.065],[-1.05,0,0],[1,1,.55]),e(new at(new Hn(.04,.17,4),this.glow),t[`Foot${i}`],[r*.065,.02,-.09],[-1.15,0,r*-.45],[1,1,.5]),e(new at(new Wt(.075,.035,.03),this.glow),t[`Foot${i}`],[0,-.012,-.108]),e(new at(new Mn(.066,.014,5,10),this.glow),t[`UpperArm${i}`],[0,-.06,0],[Math.PI/2,0,0],[1,1,1])}for(const i of[-1,1])e(new at(new Wt(.03,.2,.05),this.glow),t.Chest,[i*.215,.2,.02],[0,0,i*.12]);e(new at(new Mn(.16,.024,5,8),this.glow),t.Hips,[0,.075,0],[Math.PI/2,0,0],[1,.7,1]),e(new at(new Hn(.045,.26,4),this.glow),t.Spine,[.07,.07,-.13],[-.95,0,-.5],[1,1,.45]),e(new at(new Hn(.04,.22,4),this.glow),t.Spine,[-.07,.04,-.13],[-.95,0,.5],[1,1,.45])}_buildAnimations(){this.clips=d_(),this.mixer=new Mf(this.root),this.actions={};for(const[t,e]of Object.entries(this.clips)){const n=this.mixer.clipAction(e);n.enabled=!0,t==="VibrateOverlay"&&(n.blendMode=Nc,n.setLoop(_a,1/0)),this.actions[t]=n}this.vibAction=this.actions.VibrateOverlay,this.vibAction.setEffectiveWeight(0),this.current=null,this._playBase("Idle",{fade:0,timeScale:1})}_playBase(t,{fade:e=.1,timeScale:n=1,once:i=!1,restart:r=!1}={}){const o=this.actions[t];if(!o)return;if(this.current===o&&!r){o.setEffectiveTimeScale(n);return}const a=this.current;o.reset(),o.setLoop(i?Uc:_a,i?1:1/0),o.clampWhenFinished=i,o.enabled=!0,o.setEffectiveTimeScale(n),o.setEffectiveWeight(1),o.play(),a&&a!==o&&e>0?o.crossFadeFrom(a,e,!1):a&&a!==o&&a.stop(),this.current=o,this.baseName=t}setLocomotion(t,{timeScale:e=1,fade:n=.1}={}){this.overrideName||this._playBase(t,{fade:n,timeScale:e})}playAction(t,{timeScale:e=1,fade:n=.1,restart:i=!0,once:r=!0}={}){this.overrideName=t,this._playBase(t,{fade:n,timeScale:e,once:r,restart:i})}clearOverride(t="Idle",e=1){this.overrideName&&(this.overrideName=null,this._playBase(t,{fade:.1,timeScale:e}))}setVibration(t){this.vibTarget=t?1:0,this.phaseTarget=t?1:0,t&&this.vibAction.reset().play()}update(t){if(this.vibWeight!==this.vibTarget){const i=this.vibTarget>this.vibWeight?1:-1;this.vibWeight=Vi.clamp(this.vibWeight+i*t*9,0,1),this.vibAction.setEffectiveWeight(this.vibWeight),this.vibWeight<=0&&this.vibTarget===0&&this.vibAction.stop()}if(this.phaseMix!==this.phaseTarget){const i=this.phaseTarget>this.phaseMix?1:-1;this.phaseMix=Vi.clamp(this.phaseMix+i*t*7,0,1)}const e=this.phaseMix,n=e>.02;this.baseMat.transparent!==n&&(this.baseMat.transparent=n,this.baseMat.needsUpdate=!0),this.baseMat.opacity=1-e*.38,this.baseMat.depthWrite=e<.65,this.baseMat.emissive.setRGB(.04*e,.24*e,.55*e),this.baseMat.emissiveIntensity=.25+e*.55;for(const i of this.extras)i.material.transparent!==n&&(i.material.transparent=n,i.material.needsUpdate=!0),i.material.opacity=1-e*.18;this.mixer.update(t)}syncTransform(){this.root.position.copy(this.position).add(this.jitter),this.root.rotation.set(0,this.yaw+this.spinAngle,0)}boneWorld(t,e=new w){return this.bones[t].getWorldPosition(e),e}forward(t=new w){return t.set(Math.sin(this.yaw),0,Math.cos(this.yaw))}reset(){this.position.set(0,0,-6.8),this.yaw=0,this.spinAngle=0,this.jitter.set(0,0,0),this.vibTarget=0,this.vibWeight=0,this.vibAction.stop(),this.phaseTarget=0,this.phaseMix=0,this.overrideName=null,this._playBase("Idle",{fade:0,timeScale:1,restart:!0}),this.syncTransform(),this.root.updateMatrixWorld(!0)}}const __={primary:16742940,secondary:14999766,dark:2370106,accent:3661055,skin:14210252},pr=new Oe,Ao=new w;class v_{constructor(t,e,n,i={}){this.scene=t,this.spawn=e.clone(),this.index=n,this.callbacks=i,this.maxHp=680,this.hp=this.maxHp,this.pending=0,this.state="active",this.dead=!1,this.downTimer=0,this.R=.62,this.root=new Le,this.root.position.copy(e),this.baseYaw=Math.atan2(-e.x,-6.8-e.z),this.baseQuat=new Oe().setFromEuler(new nn(0,this.baseYaw,0)),this.root.quaternion.copy(this.baseQuat),t.add(this.root),this.tilt=new Le,this.root.add(this.tilt),this.rig=mh({palette:__,roughness:.45,metalness:.35,emissive:0});const{rig:r,bones:o,material:a}=this.rig;r.scale.setScalar(1.03),this.tilt.add(r),this.material=a,this.bones=o,this.phase=n*2.31;const l=new ge({color:3661055,toneMapped:!1}),c=new ge({color:1185830,toneMapped:!1}),h=new at(new qn(.075,.12,20),l);h.position.set(0,.23,.168),o.Chest.add(h);const u=new at(new qn(.03,.05,16),l);u.position.set(0,.23,.17),o.Chest.add(u);const d=new at(new Gi(.07,20),c);d.position.set(0,.23,.167),o.Chest.add(d);const f=new at(new Wt(.155,.045,.035),new ge({color:7336191,toneMapped:!1}));f.position.set(0,.125,.098),o.Head.add(f);const m=new at(new tn(.012,.016,.2,5),c);m.position.set(.065,.265,-.02),o.Head.add(m),this.beacon=new at(new En(.036,0),new ge({color:16757311,toneMapped:!1})),this.beacon.position.set(.065,.375,-.02),o.Head.add(this.beacon);const _=new Te({color:2304570,roughness:.5,metalness:.3}),g=new Te({color:3661055,roughness:.35,metalness:.3,emissive:875896,emissiveIntensity:.7});for(const p of["L","R"]){const y=new at(new En(.092,1),_);y.position.set(0,-.06,.02),y.scale.set(1,1.15,1.05),y.castShadow=!0,o[`Hand${p}`].add(y);const b=new at(new Mn(.07,.022,5,10),g);b.rotation.x=Math.PI/2,b.position.set(0,-.025,0),o[`Hand${p}`].add(b)}this.tiltX=0,this.tiltZ=0,this.velX=0,this.velZ=0,this.ragVel=new w,this.ragAng=new w,this.ragTime=0,this.recoverT=0,this.flash=0,this.hitPulse=0,this.idleT=0,this.recoverFromPos=new w,this.recoverFromQuat=new Oe,this.lookYaw=0,this.downCounted=!1}get alive(){return!this.dead}get targetable(){return this.state==="active"&&!this.dead}takeDamage(t,e,n={}){if(this.dead&&n.defer)return this.pending+=t,{deferred:!0};if(this.state==="recovering")return{ignored:!0};if(n.defer)return this.pending+=t,{deferred:!0};if(this.dead)return{ignored:!0};this.hp=Math.max(0,this.hp-t),this.flash=Math.min(1,this.flash+.55);const i=e?Ao.copy(e).normalize():Ao.set(0,0,0);pr.copy(this.baseQuat).invert();const r=i.clone().applyQuaternion(pr),o=Math.min(2.6,.35+t/38);if(this.velX+=(r.z*4.2+(Math.random()-.5)*.6)*o*(n.reaction??1),this.velZ+=(-r.x*4.2+(Math.random()-.5)*.6)*o*(n.reaction??1),this.hitPulse=1,n.ragdoll){const a=n.knock??1;this.startRagdoll(new w(i.x*6.5*a+(Math.random()-.5),6.2+Math.random()*2.2*a,i.z*6.5*a+(Math.random()-.5)),new w((Math.random()-.5)*9*a,(Math.random()-.5)*7,(Math.random()-.5)*9*a))}return this.hp<=0&&!this.dead&&this.knockOut(i,n),{hp:this.hp,dead:this.dead}}knockOut(t,e={}){this.dead=!0,this.downCounted=!0;const n=Math.max(1,e.knock??1.4);this.state!=="ragdoll"?this.startRagdoll(new w(t.x*8*n+(Math.random()-.5)*2,7.4+Math.random()*2,t.z*8*n+(Math.random()-.5)*2),new w((Math.random()-.5)*10,(Math.random()-.5)*8,(Math.random()-.5)*10)):(this.ragVel.x+=t.x*3,this.ragVel.z+=t.z*3,this.ragVel.y+=2.5),this.pending=0,this.callbacks.onDown?.(this)}startRagdoll(t,e){this.state="ragdoll",this.ragTime=0,this.ragVel.copy(t),this.ragAng.copy(e),this.tiltX=this.tiltZ=this.velX=this.velZ=0}releasePending(t={}){const e=this.pending;if(this.pending=0,e<=0||this.state==="recovering")return 0;const n=t.dir?t.dir.clone():new w(0,0,1);return this.dead?(this.ragVel.x+=n.x*3.5,this.ragVel.z+=n.z*3.5,this.ragVel.y+=3.2,this.ragAng.x+=4,this.ragAng.z+=3,e):(this.takeDamage(e,n,{ragdoll:!0,knock:1.1+Math.min(1.2,e/500),reaction:2.2}),e)}update(t,e){t<=0||(this.idleT+=t,this.flash=Math.max(0,this.flash-t*4.5),this.hitPulse=Math.max(0,this.hitPulse-t*5),this.material.emissive.setRGB(this.flash*.9,this.flash*.55+this.hitPulse*.12,this.flash*.2+this.hitPulse*.25),this.material.emissiveIntensity=.35+this.flash*1.6,this.state==="active"?(this.updateSpring(t),this.animateIdle(t,e),this.beacon.material.color.setHex(Math.sin(this.idleT*5+this.phase)>.3?16757311:8013072)):this.state==="ragdoll"?this.updateRagdoll(t):this.state==="recovering"&&this.updateRecover(t))}updateSpring(t){const n=Math.max(1,Math.ceil(t/.008)),i=t/n;for(let o=0;o<n;o++)this.velX+=(-105*this.tiltX-10.5*this.velX)*i,this.velZ+=(-105*this.tiltZ-10.5*this.velZ)*i,this.tiltX+=this.velX*i,this.tiltZ+=this.velZ*i;this.tiltX=Vi.clamp(this.tiltX,-.75,.75),this.tiltZ=Vi.clamp(this.tiltZ,-.6,.6),this.tilt.rotation.set(this.tiltX,0,this.tiltZ);const r=Math.min(.12,Math.abs(this.tiltX)*.08+this.hitPulse*.03);this.tilt.position.y=-r,this.tilt.scale.set(1+r*.5,1-r*.8,1+r*.5)}animateIdle(t,e){const n=this.idleT+this.phase,i=this.bones;if(e){const a=e.x-this.root.position.x,l=e.z-this.root.position.z,c=Math.atan2(a,l)-this.baseYaw,h=Math.atan2(Math.sin(c),Math.cos(c));this.lookYaw+=(Vi.clamp(h,-.75,.75)-this.lookYaw)*Math.min(1,t*5)}const r=Math.sin(n*1.9),o=Math.sin(n*3.8);i.Hips.position.y=.96+o*.012,i.Hips.rotation.set(.045,r*.06,r*.025),i.Spine.rotation.set(.06+o*.02,-r*.04,0),i.Chest.rotation.set(.01,-r*.05,r*.03),i.Neck.rotation.set(-.04,this.lookYaw*.35,0),i.Head.rotation.set(-.02+o*.015,this.lookYaw*.65,0),i.UpperArmL.rotation.set(-.62+r*.07,0,.32),i.LowerArmL.rotation.set(-1.35+o*.08,0,0),i.HandL.rotation.set(-.1,0,0),i.UpperArmR.rotation.set(-.72-r*.07,0,-.32),i.LowerArmR.rotation.set(-1.42-o*.08,0,0),i.HandR.rotation.set(-.1,0,0),i.UpperLegL.rotation.set(-.2+r*.025,0,.1),i.LowerLegL.rotation.set(.4,0,0),i.FootL.rotation.set(-.2,0,0),i.UpperLegR.rotation.set(-.2-r*.025,0,-.1),i.LowerLegR.rotation.set(.4,0,0),i.FootR.rotation.set(-.2,0,0),this.root.position.y=0,this.tilt.visible=!0,this.rig.rig.rotation.set(0,0,0)}updateRagdoll(t){this.ragTime+=t,this.tilt.visible=!1;const e=23;this.ragVel.y-=e*t,this.root.position.addScaledVector(this.ragVel,t);const n=25.5;Math.abs(this.root.position.x)>n&&(this.root.position.x=Math.sign(this.root.position.x)*n,this.ragVel.x*=-.45),Math.abs(this.root.position.z)>n&&(this.root.position.z=Math.sign(this.root.position.z)*n,this.ragVel.z*=-.45),this.root.position.y<.38&&(this.root.position.y=.38,this.ragVel.y<-1.2?(this.ragVel.y*=-.36,this.ragVel.x*=.72,this.ragVel.z*=.72,this.ragAng.multiplyScalar(.72),this.callbacks.onBounce?.(this)):(this.ragVel.y=0,this.ragVel.x*=Math.max(0,1-5*t),this.ragVel.z*=Math.max(0,1-5*t),this.ragAng.multiplyScalar(Math.max(0,1-4*t))));const i=this.ragAng,r=i.length();r>.001&&(pr.setFromAxisAngle(Ao.copy(i).normalize(),r*t),this.root.quaternion.premultiply(pr).normalize());const o=this.ragTime*11,a=this.bones;a.Hips.position.y=.98,a.Hips.rotation.set(0,0,0),a.Spine.rotation.set(Math.sin(o)*.2,0,Math.cos(o*.8)*.18),a.Chest.rotation.set(Math.sin(o*1.2)*.15,0,0),a.Neck.rotation.set(Math.sin(o*1.3)*.3,0,0),a.Head.rotation.set(Math.sin(o*1.1)*.25,0,0),a.UpperArmL.rotation.set(-1.2+Math.sin(o)*.7,0,1.15+Math.sin(o*.8)*.3),a.LowerArmL.rotation.set(-.5+Math.sin(o*1.4)*.4,0,0),a.UpperArmR.rotation.set(-1.3+Math.cos(o)*.7,0,-1.2+Math.cos(o*.9)*.3),a.LowerArmR.rotation.set(-.5+Math.cos(o*1.2)*.4,0,0),a.UpperLegL.rotation.set(.45+Math.sin(o*1.1)*.55,0,.25),a.LowerLegL.rotation.set(.7+Math.cos(o)*.4,0,0),a.UpperLegR.rotation.set(.45+Math.cos(o*1.2)*.55,0,-.25),a.LowerLegR.rotation.set(.7+Math.sin(o*.9)*.4,0,0),(this.ragVel.length()<1.05&&this.root.position.y<=.39&&this.ragTime>.75||this.ragTime>2.8)&&this.beginRecover()}beginRecover(){this.state="recovering",this.recoverT=0,this.recoverDur=this.dead?1.55:1.15,this.recoverFromPos.copy(this.root.position),this.recoverFromQuat.copy(this.root.quaternion),this.recoverFromY=this.root.position.y,this.root.position.y=Math.max(.38,this.root.position.y)}updateRecover(t){this.recoverT+=t;const e=Math.min(1,this.recoverT/this.recoverDur),n=e*e*(3-2*e);this.root.position.lerpVectors(this.recoverFromPos,this.spawn,n),this.root.position.y+=Math.sin(n*Math.PI)*.35*(1-n),this.root.quaternion.slerpQuaternions(this.recoverFromQuat,this.baseQuat,n),this.tilt.visible=!0,this.tiltX=this.velX=this.tiltZ=this.velZ=0,this.tilt.rotation.set((1-n)*.35,0,0),this.tilt.position.y=-(1-n)*.25,this.tilt.scale.setScalar(1);const i=this.bones;i.Hips.position.y=.98-(1-n)*.2,i.UpperArmL.rotation.set(-.62,0,.32),i.LowerArmL.rotation.set(-1.35,0,0),i.UpperArmR.rotation.set(-.72,0,-.32),i.LowerArmR.rotation.set(-1.42,0,0);const r=this.recoverT*15;this.material.emissive.setRGB(.05+(1-n)*.1,.35+(1-n)*.4,.55+(1-n)*.35),this.material.emissiveIntensity=.4+(1-n)*1.2+Math.sin(r)*.06,e>=1&&(this.state="active",this.dead=!1,this.downCounted=!1,this.hp=this.maxHp,this.pending=0,this.root.position.copy(this.spawn),this.root.position.y=0,this.root.quaternion.copy(this.baseQuat),this.tilt.rotation.set(0,0,0),this.tilt.position.y=0,this.tilt.scale.setScalar(1),this.material.emissive.setRGB(0,0,0),this.material.emissiveIntensity=.25,this.callbacks.onRespawn?.(this))}getAnchor(t){return t.set(this.root.position.x,this.root.position.y+2.32,this.root.position.z)}resetInstant(){this.state="active",this.dead=!1,this.downCounted=!1,this.hp=this.maxHp,this.pending=0,this.tiltX=this.tiltZ=this.velX=this.velZ=0,this.ragVel.set(0,0,0),this.ragAng.set(0,0,0),this.root.position.copy(this.spawn),this.root.position.y=0,this.root.quaternion.copy(this.baseQuat),this.tilt.visible=!0,this.tilt.rotation.set(0,0,0),this.tilt.position.y=0,this.tilt.scale.setScalar(1),this.flash=0,this.hitPulse=0,this.material.emissive.setRGB(0,0,0),this.material.emissiveIntensity=.25,this.rig.rig.rotation.set(0,0,0)}}function x_(s){const t=new Map,e=new Map,n=s.clone();return gh(s,n,function(i,r){t.set(r,i),e.set(i,r)}),n.traverse(function(i){if(!i.isSkinnedMesh)return;const r=i,o=t.get(i),a=o.skeleton.bones;r.skeleton=o.skeleton.clone(),r.bindMatrix.copy(o.bindMatrix),r.skeleton.bones=a.map(function(l){return e.get(l)}),r.bind(r.skeleton,r.bindMatrix)}),n}function gh(s,t,e){e(s,t);for(let n=0;n<s.children.length;n++)gh(s.children[n],t.children[n],e)}const Qe=new w;new w;const _h=new w(0,1,0);class mc{constructor(t,e=700,n=.12){this.capacity=e,this.positions=new Float32Array(e*3).fill(-999),this.colors=new Float32Array(e*3),this.velocities=new Float32Array(e*3),this.life=new Float32Array(e),this.maxLife=new Float32Array(e),this.gravity=new Float32Array(e),this.drag=new Float32Array(e),this.base=new Float32Array(e*3),this.cursor=0;const i=new _e;i.setAttribute("position",new Ce(this.positions,3)),i.setAttribute("color",new Ce(this.colors,3)),this.points=new Lr(i,new Rs({size:n,vertexColors:!0,transparent:!0,opacity:.95,blending:Pe,depthWrite:!1,toneMapped:!1,sizeAttenuation:!0})),this.points.frustumCulled=!1,t.add(this.points),this._color=new Ot}emit({pos:t,count:e=6,color:n=16768842,speed:i=4,spread:r=.25,dir:o=null,bias:a=.5,life:l=.45,gravity:c=-5,drag:h=1.2,jitter:u=.08}){this._color.set(n);for(let d=0;d<e;d++){const f=this.cursor;this.cursor=(this.cursor+1)%this.capacity;const m=f*3;this.positions[m]=t.x+(Math.random()-.5)*u*2,this.positions[m+1]=t.y+(Math.random()-.5)*u*2,this.positions[m+2]=t.z+(Math.random()-.5)*u*2,Qe.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(r),o&&Qe.addScaledVector(o,a),Qe.normalize().multiplyScalar(i*(.35+Math.random()*.85)),this.velocities[m]=Qe.x,this.velocities[m+1]=Qe.y,this.velocities[m+2]=Qe.z,this.maxLife[f]=this.life[f]=l*(.6+Math.random()*.7),this.gravity[f]=c,this.drag[f]=h,this.base[m]=this._color.r,this.base[m+1]=this._color.g,this.base[m+2]=this._color.b}}update(t){if(t<=0)return;const e=this.positions,n=this.velocities,i=this.colors,r=this.base;for(let o=0;o<this.capacity;o++){if(this.life[o]<=0)continue;const a=o*3;if(this.life[o]-=t,this.life[o]<=0){e[a+1]=-999,i[a]=i[a+1]=i[a+2]=0;continue}const l=Math.max(0,1-this.drag[o]*t);n[a]*=l,n[a+1]=n[a+1]*l+this.gravity[o]*t,n[a+2]*=l,e[a]+=n[a]*t,e[a+1]+=n[a+1]*t,e[a+2]+=n[a+2]*t,e[a+1]<.03&&n[a+1]<0&&(e[a+1]=.03,n[a+1]*=-.35);const c=Math.min(1,this.life[o]/(this.maxLife[o]*.6));i[a]=r[a]*c,i[a+1]=r[a+1]*c,i[a+2]=r[a+2]*c}this.points.geometry.attributes.position.needsUpdate=!0,this.points.geometry.attributes.color.needsUpdate=!0}clear(){this.life.fill(0),this.positions.fill(-999),this.colors.fill(0),this.points.geometry.attributes.position.needsUpdate=!0,this.points.geometry.attributes.color.needsUpdate=!0}}function gc(s,t,e=8,n=.25,i=[]){i.length=0,Qe.subVectors(t,s);const r=Qe.length(),o=Qe.clone().normalize(),a=new w().crossVectors(o,Math.abs(o.y)>.9?new w(1,0,0):_h).normalize(),l=new w().crossVectors(o,a).normalize();for(let c=0;c<=e;c++){const h=c/e,u=new w().lerpVectors(s,t,h);if(c>0&&c<e){const d=n*Math.min(1,r/3);u.addScaledVector(a,(Math.random()-.5)*2*d).addScaledVector(l,(Math.random()-.5)*2*d)}i.push(u)}return i}function ci(s,t=16770138,e=.07,n=.95,i=null){const r=s.length,o=new Float32Array((r-1)*18),a=new w,l=new w,c=new w;let h=0;for(let m=0;m<r-1;m++){const _=s[m],g=s[m+1];a.subVectors(g,_).normalize(),i?c.subVectors(i,_):c.set(0,0,1),l.crossVectors(a,c),l.lengthSq()<1e-5&&l.crossVectors(a,_h),l.normalize().multiplyScalar(e);const p=e*(m===0||m===r-2?.45:1),y=p,b=[_.x+l.x*p,_.y+l.y*p,_.z+l.z*p],v=[_.x-l.x*p,_.y-l.y*p,_.z-l.z*p],R=[g.x+l.x*y,g.y+l.y*y,g.z+l.z*y],C=[g.x-l.x*y,g.y-l.y*y,g.z-l.z*y];o.set(b,h),h+=3,o.set(v,h),h+=3,o.set(R,h),h+=3,o.set(v,h),h+=3,o.set(C,h),h+=3,o.set(R,h),h+=3}const u=new _e;u.setAttribute("position",new Ce(o,3));const d=new ge({color:t,transparent:!0,opacity:n,blending:Pe,depthWrite:!1,side:Fe,toneMapped:!1}),f=new at(u,d);return f.frustumCulled=!1,f}function y_(s,t,{color:e=16770138,width:n=.075,segments:i=9,amp:r=.28,lookFrom:o=null,branches:a=2}={}){const l=new Le,c=gc(s,t,i,r);l.add(ci(c,e,n,.85,o)),l.add(ci(c,16777215,n*.35,.9,o));for(let h=0;h<a;h++){const u=2+Math.floor(Math.random()*Math.max(1,i-4)),d=c[Math.min(u,c.length-2)].clone();Qe.subVectors(t,s).normalize();const f=d.clone().addScaledVector(Qe,.35+Math.random()*.55);f.x+=(Math.random()-.5)*.75,f.y+=(Math.random()-.5)*.75,f.z+=(Math.random()-.5)*.75;const m=gc(d,f,4,.18);l.add(ci(m,e,n*.55,.65,o))}return l.userData.materials=[],l.traverse(h=>{h.material&&l.userData.materials.push(h.material)}),l}class M_{constructor(t,e){this.scene=t,this.camera=e,this.items=[]}spawn(t,e=16767050,{radius:n=6,duration:i=.55,start:r=.3,thickness:o=.16,y:a=.07,delay:l=0,vertical:c=!1,opacity:h=.95}={}){const u=new qn(1-o,1,64),d=new ge({color:e,transparent:!0,opacity:h,blending:Pe,depthWrite:!1,side:Fe,toneMapped:!1}),f=new at(u,d);f.position.copy(t),f.position.y=a,c?f.lookAt(this.camera.position):f.rotation.x=-Math.PI/2,f.scale.setScalar(r),f.visible=l<=0,this.scene.add(f),this.items.push({mesh:f,radius:n,duration:i,start:r,t:-l,opacity:h,vertical:c})}update(t){if(!(t<=0))for(let e=this.items.length-1;e>=0;e--){const n=this.items[e];if(n.t+=t,n.t<0)continue;n.mesh.visible=!0;const i=Math.min(1,n.t/n.duration),r=1-Math.pow(1-i,3);n.mesh.scale.setScalar(n.start+(n.radius-n.start)*r),n.mesh.material.opacity=n.opacity*(1-i)*(1-i*.3),i>=1&&(this.scene.remove(n.mesh),n.mesh.geometry.dispose(),n.mesh.material.dispose(),this.items.splice(e,1))}}clear(){this.items.forEach(t=>{this.scene.remove(t.mesh),t.mesh.geometry.dispose(),t.mesh.material.dispose()}),this.items.length=0}}class S_{constructor(t,e,n=12){this.source=t,this.scene=e,this.items=[],this.sourceBones=[],t.traverse(i=>{i.isBone&&this.sourceBones.push(i)});for(let i=0;i<n;i++){const r=x_(t),o=[];r.traverse(c=>{if(c.isMesh){const h=new ge({color:16769354,transparent:!0,opacity:0,blending:Pe,depthWrite:!1,toneMapped:!1});c.material=h,c.castShadow=!1,c.receiveShadow=!1,c.frustumCulled=!1,o.push(h)}});const a=new Map;r.traverse(c=>{c.isBone&&a.set(c.name,c)});const l=this.sourceBones.map(c=>a.get(c.name)).filter(Boolean);r.visible=!1,this.scene.add(r),this.items.push({group:r,mats:o,bones:l,life:0,maxLife:1,fade:1,opacity:.5,cursor:i})}this.next=0}spawn({color:t=16769354,opacity:e=.45,fade:n=2.8,life:i=.35,offset:r=null,scale:o=1}={}){let a=null,l=1/0;for(const c of this.items){if(c.life<=0){a=c;break}c.life<l&&(l=c.life,a=c)}a.life=a.maxLife=i,a.opacity=e,a.fade=e/i,a.group.visible=!0,a.group.position.copy(this.source.position),a.group.quaternion.copy(this.source.quaternion),a.group.scale.copy(this.source.scale).multiplyScalar(o),r&&(Qe.copy(r).applyQuaternion(this.source.quaternion),a.group.position.add(Qe));for(let c=0;c<this.sourceBones.length;c++){const h=this.sourceBones[c],u=a.bones[c];u&&(u.quaternion.copy(h.quaternion),(h.name==="Root"||h.name==="Hips")&&u.position.copy(h.position))}a.mats.forEach(c=>{c.color.set(t),c.opacity=e})}update(t){if(!(t<=0))for(const e of this.items){if(e.life<=0)continue;if(e.life-=t,e.life<=0){e.group.visible=!1;continue}const n=e.life*e.fade;for(const i of e.mats)i.opacity=n}}setAllVisible(t){for(const e of this.items)t||(e.group.visible=!1)}}const mr=8,b_=120,E_=24,w_=8.2,T_=24,J=new w,be=new w,ii=new w,_c=new Oe;new w(0,1,0);const ln=Vi.clamp,zn=(s,t)=>1-Math.exp(-s*t);class A_{constructor(t){this.items=[],this.scene=t;const e=new tn(.072,.06,.29,6);e.translate(0,-.14,0);const n=new tn(.062,.052,.27,6);n.translate(0,-.13,0);const i=new En(.078,0);i.translate(0,-.3,0);for(let r=0;r<18;r++){const o=new ge({color:16769098,transparent:!0,opacity:0,blending:Pe,depthWrite:!1,toneMapped:!1}),a=new at(e,o),l=new at(n,o),c=new at(i,o);for(const h of[a,l,c])h.matrixAutoUpdate=!1,h.visible=!1,h.frustumCulled=!1,t.add(h);this.items.push({a,b:l,c,mat:o,life:0,maxLife:.2,opacity:.5,active:!1})}this.cursor=0}spawn(t,e,n=16768842,i=.55,r=.16,o=1){const a=this.items[this.cursor];this.cursor=(this.cursor+1)%this.items.length,a.a.matrix.copy(t),a.b.matrix.copy(e),a.c.matrix.copy(e),o!==1&&(J.set(0,-.3,0).applyMatrix4(e),_c.setFromRotationMatrix(e),be.set(o,o,o),a.c.matrix.compose(J,_c,be));for(const l of[a.a,a.b,a.c])l.visible=!0,l.matrixWorldNeedsUpdate=!0;a.mat.color.set(n),a.mat.opacity=i,a.life=a.maxLife=r,a.opacity=i,a.active=!0}update(t){for(const e of this.items)e.active&&(e.life-=t,e.life<=0?(e.active=!1,e.mat.opacity=0,e.a.visible=e.b.visible=e.c.visible=!1):e.mat.opacity=e.opacity*(e.life/e.maxLife))}hideAll(){for(const t of this.items)t.active=!1,t.a.visible=t.b.visible=t.c.visible=!1}}class R_{constructor(t){this.scene=t,this.group=new Le,this.group.visible=!1,t.add(this.group),this.strength=0,this.target=0,this.uniforms={uTime:{value:0},uAlpha:{value:0},uColorA:{value:new Ot(16770138)},uColorB:{value:new Ot(6285823)}};const e=new bn({transparent:!0,depthWrite:!1,side:Fe,blending:Pe,uniforms:this.uniforms,vertexShader:`varying vec2 vUv; varying vec3 vPos;
        void main(){ vUv = uv; vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,fragmentShader:`uniform float uTime; uniform float uAlpha; uniform vec3 uColorA; uniform vec3 uColorB; varying vec2 vUv;
        void main(){
          float t = vUv.y;
          float streaks = sin(vUv.x * 37.699 + t * 26.0 - uTime * 16.0) * 0.5 + 0.5;
          float bands = pow(streaks, 4.0);
          float wisps = sin(vUv.x * 12.566 - t * 13.0 + uTime * 7.0) * 0.5 + 0.5;
          float a = (bands * 0.55 + wisps * 0.16) * smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.82, 1.0, t));
          vec3 col = mix(uColorA, uColorB, t);
          gl_FragColor = vec4(col * (0.7 + bands * 0.9), a * uAlpha);
        }`});this.cone=new at(new tn(2.7,.38,5.4,28,6,!0),e),this.cone.position.y=2.72,this.group.add(this.cone);const n=e.clone();n.uniforms=this.uniforms,this.inner=new at(new tn(1.7,.28,4.6,22,4,!0),n),this.inner.position.y=2.35,this.group.add(this.inner),this.count=120,this.parts=[];const i=new Float32Array(this.count*3),r=new Float32Array(this.count*3);for(let a=0;a<this.count;a++){this.parts.push({ang:Math.random()*Math.PI*2,y0:Math.random(),speed:1.2+Math.random()*2.2,size:.6+Math.random()*.8});const l=new Ot().lerpColors(new Ot(16767050),new Ot(9433855),Math.random());r[a*3]=l.r,r[a*3+1]=l.g,r[a*3+2]=l.b}const o=new _e;o.setAttribute("position",new Ce(i,3)),o.setAttribute("color",new Ce(r,3)),this.points=new Lr(o,new Rs({size:.17,vertexColors:!0,transparent:!0,opacity:.9,blending:Pe,depthWrite:!1,toneMapped:!1})),this.points.frustumCulled=!1,this.group.add(this.points)}start(){this.target=1,this.group.visible=!0}stop(){this.target=0}update(t,e,n){this.strength+=(this.target-this.strength)*zn(this.target>this.strength?7:5,t),this.uniforms.uTime.value=n,this.uniforms.uAlpha.value=this.strength;const i=Math.max(.001,this.strength);this.group.position.set(e.x,0,e.z),this.group.scale.set(.55+i*.45,.35+i*.65,.55+i*.45),this.cone.rotation.y=n*6,this.inner.rotation.y=-n*9;const r=this.points.geometry.attributes.position.array;for(let o=0;o<this.count;o++){const a=this.parts[o],l=(n*(1.9+a.speed)+a.y0*5.4)%5.3,h=.45+l/5.3*2.45+Math.sin(n*5+o)*.08,u=a.ang+n*(5+a.speed*2.4);r[o*3]=Math.cos(u)*h,r[o*3+1]=.15+l,r[o*3+2]=Math.sin(u)*h}this.points.geometry.attributes.position.needsUpdate=!0,this.target===0&&this.strength<.01&&(this.group.visible=!1)}reset(){this.target=0,this.strength=0,this.uniforms.uAlpha.value=0,this.group.visible=!1}}class vh{constructor({canvas:t,input:e,audio:n,ui:i}){this.canvas=t,this.input=e,this.audio=n,this.ui=i,this.renderer=new s_({canvas:t,antialias:!0,powerPreference:"high-performance"}),this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75)),this.renderer.outputColorSpace=Ye,this.renderer.toneMapping=Ec,this.renderer.toneMappingExposure=1.12,this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=Sc,this.scene=new od,this.camera=new Ke(56,16/9,.1,420),this.camera.position.set(12,6.5,-13),this.lookTarget=new w(0,1.6,2),this.world=l_(this.scene),this.hero=new g_(this.scene),this.hero.syncTransform(),this.hero.root.updateMatrixWorld(!0),this.ghosts=new S_(this.hero.root,this.scene,12),this.ghosts.setAllVisible(!1),this.armGhosts=new A_(this.scene),this.vortex=new R_(this.scene),this.sparks=new mc(this.scene,760,.12),this.sparksHero=new mc(this.scene,520,.1),this.ringFx=new M_(this.scene,this.camera),this.dummies=this.world.targetSpawns.map((r,o)=>new v_(this.scene,r,o,{onDown:a=>this.onDummyDown(a),onRespawn:a=>this.onDummyRespawn(a),onBounce:a=>{this.sparks.emit({pos:J.set(a.root.position.x,.2,a.root.position.z),count:8,color:10479871,speed:3,life:.3}),this.audio.hit(.7)}})),this.time=0,this.state="menu",this.orientation="landscape",this.width=1280,this.height=720,this.cameraYaw=0,this.cameraPitch=0,this.cameraDist=7.2,this.cameraHeight=3.2,this.shake=0,this.last=0,this.realTime=0,this.menuT=0,this.vel=new w,this.moveInput={x:0,y:0,mag:0},this.mode="Idle",this.arcs=[],this.flashes=[],this.projectiles=[],this.powers={p1:{cooldown:0,active:!1,time:0,hitTimer:0,hits:0,popupTimer:0},p2:{cooldown:0,casting:!1,time:0,fired:!1},p3:{cooldown:0,active:!1,time:0,tickTimer:0,exploded:!1,spin:0,spinTime:0},p4:{cooldown:0,active:!1,time:0},ult:{cooldown:0,phase:"idle",castTime:0,timeLeft:0,fired:!1,lock:0}},this.resetStats(),this._bindResize(),this._buildChargeOrb(),this.last=performance.now(),this._loop=this._loop.bind(this),requestAnimationFrame(this._loop)}resetStats(){this.kills=0,this.score=0,this.combo=0,this.bestCombo=0,this.comboTimer=0,this.totalDamage=0,this.retainedTotal=0,this.timeLeft=b_,this.finishPending=null,this.heroFx={runGhost:0,runArc:0,runSpark:0,phaseGhost:0,phaseArc:0,idleArc:.6,tsArc:0,step:0,tsGhost:0},this.barragePopup=new Map,this.lastHitSound=0,this.grounded=!0,this.vy=0,this.jumpTime=0,this.landTimer=0,this.heroSpeed=0}_bindResize(){this.resize()}resize(){const t=this.canvas.parentElement,e=Math.max(280,t?.clientWidth||window.innerWidth),n=Math.max(320,t?.clientHeight||window.innerHeight);this.width=e,this.height=n,this.renderer.setSize(e,n,!1),this.camera.aspect=e/n,this.camera.updateProjectionMatrix()}setOrientation(t){this.orientation=t,this.resize()}_buildChargeOrb(){const t=new ge({color:16769898,transparent:!0,opacity:.92,blending:Pe,depthWrite:!1,toneMapped:!1});this.chargeOrb=new at(new En(.2,1),t),this.chargeOrb.visible=!1,this.scene.add(this.chargeOrb),this.chargeLight=new Oi(16767050,0,9,2),this.scene.add(this.chargeLight)}startGame(){this.audio.init(),this.audio.stopAllLoops(),this.clearTransient(),this.resetStats(),this.hero.reset(),this.dummies.forEach(t=>t.resetInstant()),this.powers={p1:{cooldown:0,active:!1,time:0,hitTimer:0,hits:0,popupTimer:0},p2:{cooldown:0,casting:!1,time:0,fired:!1},p3:{cooldown:0,active:!1,time:0,tickTimer:0,exploded:!1,spin:0,spinTime:0},p4:{cooldown:0,active:!1,time:0},ult:{cooldown:0,phase:"idle",castTime:0,timeLeft:0,fired:!1,lock:0}},this.vel.set(0,0,0),this.cameraYaw=0,this.cameraPitch=0,this.cameraDist=this.orientation==="portrait"?7.8:7.1,this.shake=0,this.state="playing",this.placeCameraInstant(),this.ui.timeStop(!1),this.ui.setPaused(!1),this.ui.hideModalsForStart?.(),this.input.setEnabled(!0)}clearTransient(){for(const t of this.arcs)this.scene.remove(t.mesh),Mr(t.mesh);this.arcs.length=0;for(const t of this.flashes)this.scene.remove(t.mesh),t.mesh.geometry.dispose(),t.mesh.material.dispose();this.flashes.length=0;for(const t of this.projectiles)this.scene.remove(t.group),Mr(t.group);this.projectiles.length=0,this.sparks.clear(),this.sparksHero.clear(),this.ringFx.clear(),this.ghosts.setAllVisible(!1),this.ghosts.update(999),this.armGhosts.hideAll(),this.vortex.reset(),this.chargeOrb.visible=!1,this.chargeLight.intensity=0,this.hero.spinAngle=0,this.hero.jitter.set(0,0,0)}placeCameraInstant(){const e=(this.orientation==="portrait"?8:7.2)+0,n=3.25+this.cameraPitch;J.set(Math.sin(this.cameraYaw),0,Math.cos(this.cameraYaw)),this.camera.position.set(this.hero.position.x-J.x*e,n,this.hero.position.z-J.z*e),this.lookTarget.set(this.hero.position.x+J.x*1.2,1.35,this.hero.position.z+J.z*1.2),this.camera.lookAt(this.lookTarget),this.camera.fov=56,this.camera.updateProjectionMatrix()}pause(){this.state==="playing"&&(this.state="paused",this.input.setEnabled(!1),this.audio.setPaused(!0),this.audio.tornadoStop(.08),this.audio.phaseStop(.08),this.ui.setPaused(!0))}resume(){this.state==="paused"&&(this.state="playing",this.input.setEnabled(!0),this.audio.setPaused(!1),this.powers.p3.active&&this.audio.tornadoStart(),this.powers.p4.active&&this.audio.phaseStart(),this.ui.setPaused(!1),this.last=performance.now())}toMenu(){this.audio.stopAllLoops(),this.audio.setPaused(!1),this.clearTransient(),this.state="menu",this.input.setEnabled(!1),this.ui.timeStop(!1),this.ui.setPaused(!1),this.hero.reset(),this.dummies.forEach(t=>t.resetInstant())}onDummyDown(t){this.kills++,this.score+=300,t.boom=1,J.set(t.root.position.x,t.root.position.y+1.2,t.root.position.z),this.sparks.emit({pos:J,count:34,color:7334143,speed:7,spread:.8,life:.6,gravity:-9,jitter:.3}),this.sparks.emit({pos:J,count:20,color:16761405,speed:6,spread:.8,life:.5,gravity:-8,jitter:.3}),this.ringFx.spawn(J,7334143,{radius:3.4,duration:.5,thickness:.2,y:Math.max(.08,t.root.position.y+.05),vertical:t.root.position.y>.7}),this.audio.targetDown(),this.popupAt(J,{key:"dummyDown",value:300,kind:"kill"}),this.kills>=mr&&(this.finishPending="victory")}onDummyRespawn(t){J.copy(t.spawn),J.y=.15,this.ringFx.spawn(J,3661055,{radius:2.2,duration:.45,thickness:.22}),this.sparks.emit({pos:J,count:12,color:3661055,speed:2.4,life:.42,gravity:1}),this.audio.targetReboot()}project(t){return ii.copy(t).project(this.camera),{x:(ii.x*.5+.5)*this.width,y:(-ii.y*.5+.5)*this.height,behind:ii.z>1}}popupAt(t,e,n="dmg"){const i=this.project(t);if(i.behind)return;const r=typeof e=="string"?{text:e,kind:n}:e;this.ui.popup({x:i.x,y:i.y,...r})}_loop(t){requestAnimationFrame(this._loop);const e=Math.min(.08,Math.max(.001,(t-this.last)/1e3));this.last=t,this.realTime+=e,this.state==="menu"?this.updateMenu(e):this.state==="playing"?this.update(e):(this.state==="paused"||this.state==="victory"||this.state==="defeat")&&this.state!=="paused"&&this.state!=="playing"&&this.updateEndFx(e),this.renderer.render(this.scene,this.camera),this.updateUi()}updateMenu(t){this.menuT+=t,this.world.update(t),this.hero.update(t),this.hero.syncTransform(),this.hero.root.updateMatrixWorld(!0),this.dummies.forEach(i=>i.update(t,this.hero.position)),this.sparksHero.update(t);const e=this.menuT*.12+.55,n=13.5;this.camera.position.set(Math.sin(e)*n+1.5,5+Math.sin(this.menuT*.2)*.6,Math.cos(e)*n-2),this.lookTarget.set(0,1.7,2.5),this.camera.lookAt(this.lookTarget),Math.abs(this.camera.fov-50)>.1&&(this.camera.fov=50,this.camera.updateProjectionMatrix()),this.ringFx.update(t),this.updateTransientFx(t),this.updateHeroFx(t,t),this.input.drainPressed()}updateEndFx(t){this.sparksHero.update(t),this.sparks.update(t),this.ringFx.update(t),this.updateTransientFx(t),this.ghosts.update(t)}updateUi(){const t=this.powers,e=t.ult.phase==="active"||t.ult.phase==="cast";this.ui.updateHUD({state:this.state,kills:this.kills,needed:mr,timeLeft:this.timeLeft,score:this.score,combo:this.combo,comboTimer:this.comboTimer,bestCombo:this.bestCombo,totalDamage:this.totalDamage,retainedTotal:this.retainedTotal,mode:this.mode,speed:this.heroSpeed||0,phaseActive:t.p4.active,phaseTime:t.p4.time,tsActive:e,tsTime:t.ult.timeLeft,tsPending:this.totalPending(),cooldowns:{p1:t.p1.cooldown,p2:t.p2.cooldown,p3:t.p3.cooldown,p4:t.p4.active?t.p4.time:t.p4.cooldown,ult:t.ult.phase==="active"?t.ult.timeLeft:t.ult.phase==="cast"?0:t.ult.cooldown},active:{p1:t.p1.active,p2:t.p2.casting,p3:t.p3.active,p4:t.p4.active,ult:t.ult.phase!=="idle"},durations:{p4:t.p4.active?7:t.p4.cooldown?5:0,ult:t.ult.phase==="active"?10:t.ult.cooldown||0}});const n=[];for(let i=0;i<this.dummies.length;i++){const r=this.dummies[i];J.copy(r.root.position),J.y+=2.35;const o=this.project(J);n.push({i,x:o.x,y:o.y,visible:!o.behind&&o.x>-60&&o.x<this.width+60&&o.y>-80&&o.y<this.height+40&&this.state!=="menu",hp:r.hp,maxHp:r.maxHp,pending:r.pending,dead:r.dead,state:r.state,active:r.state==="active"&&!r.dead})}this.ui.updateTags(n)}totalPending(){let t=0;for(const e of this.dummies)t+=e.pending;return Math.round(t)}get timeStopped(){return this.powers.ult.phase==="active"}update(t){this.time+=t;const e=this.powers;this.heroSpeed=0;const n=this.input.drainPressed();for(const o of n)o==="jump"?this.tryJump():o==="p1"?this.tryPunch():o==="p2"?this.tryBolt():o==="p3"?this.tryTornado():o==="p4"?this.tryVibration():o==="ult"&&this.tryUltimate();const i=this.input.isHeld("p1");this.moveInput=this.input.getMoveVector(),this.hero.update(t),e.p1.cooldown>0&&(e.p1.cooldown=Math.max(0,e.p1.cooldown-t)),e.p2.cooldown>0&&(e.p2.cooldown=Math.max(0,e.p2.cooldown-t)),e.p3.cooldown>0&&(e.p3.cooldown=Math.max(0,e.p3.cooldown-t)),e.p4.active?(e.p4.time-=t,e.p4.time<=0&&this.endVibration()):e.p4.cooldown>0&&(e.p4.cooldown=Math.max(0,e.p4.cooldown-t)),e.ult.phase==="cooldown"&&(e.ult.cooldown=Math.max(0,e.ult.cooldown-t),e.ult.cooldown<=0&&(e.ult.phase="idle")),this.comboTimer>0&&(this.comboTimer-=t,this.comboTimer<=0&&(this.comboTimer=0,this.combo=0)),this.landTimer>0&&(this.landTimer-=t,this.landTimer<=0&&this.hero.overrideName==="Land"&&(this.hero.overrideName=null)),this.processPunch(t,i),this.processBolt(t),this.processTornado(t),this.processUltimate(t),this.updatePlayerMovement(t),this.updateJump(t),this.hero.syncTransform(),this.hero.root.updateMatrixWorld(!0);const r=e.ult.phase==="active"?0:t;this.worldDt=r,this.world.update(r),this.updateDummies(r),this.updateProjectiles(r),this.updateChargeOrbVisual(t),this.timeLeft>0&&(this.timeLeft=Math.max(0,this.timeLeft-t),this.timeLeft<=0&&(e.ult.phase==="active"&&this.endTimeStop(),e.ult.phase==="cast"&&(e.ult.phase="cooldown",e.ult.cooldown=10,this.hero.overrideName=null),this.finishPending||(this.finishPending=this.kills>=mr?"victory":"defeat"))),this.updateHeroFx(t,r),this.updateTransientFx(t),this.ringFx.update(t),this.sparks.update(t),this.sparksHero.update(t),this.ghosts.update(t),this.armGhosts.update(t),this.vortex.update(t,this.hero.position,this.time),this.updateCamera(t),this.finishPending&&e.ult.phase!=="active"&&e.ult.phase!=="cast"?(this.finishDelay=(this.finishDelay||0)+t,this.finishDelay>.55&&this.finishGame(this.finishPending)):this.finishDelay=0}blockedByAction(){const t=this.powers;return t.p1.active||t.p2.casting||t.p3.active||t.ult.phase==="cast"||t.ult.lock>0||this.landTimer>0}movementFactor(){const t=this.powers;return t.ult.phase==="cast"||t.ult.lock>0||t.p1.active?0:t.p2.casting?.12:t.p3.active?.3:this.landTimer>0?.25:1}updatePlayerMovement(t){const e=this.powers,n=this.moveInput,i=n.mag,r=Math.sin(this.cameraYaw),o=Math.cos(this.cameraYaw);let a=0,l=0;if(i>.08){a=r*n.y+o*n.x,l=o*n.y-r*n.x;const _=Math.hypot(a,l)||1;a/=_,l/=_}let c=0;i>.08&&(i<.38?c=1.3+i/.38*1.2:i<.82?c=2.5+(i-.38)/.44*2.25:c=4.75+(i-.82)/.18*5),c*=this.movementFactor(),(e.p1.active||e.p2.casting)&&(c=0);const h=c>.1?this.grounded?11:4.5:this.grounded?13:2.5;J.set(a*c,0,l*c),this.vel.lerp(J,zn(h,t)),this.vel.lengthSq()<4e-4&&this.vel.set(0,0,0),this.hero.position.x+=this.vel.x*t,this.hero.position.z+=this.vel.z*t,this.resolveObstacles();const u=T_-.44;this.hero.position.x=ln(this.hero.position.x,-u,u),this.hero.position.z=ln(this.hero.position.z,-u,u);const d=Math.hypot(this.vel.x,this.vel.z);this.heroSpeed=d;const f=e.p1.active||e.p2.casting||e.ult.phase==="cast"||e.ult.lock>0||this.hero.overrideName==="TimeStopCast";if(d>.35&&!f){const _=Math.atan2(this.vel.x,this.vel.z);this.hero.yaw=f_(this.hero.yaw,_,zn(15,t))}let m="Idle";if(d>.35&&(m=d<2.75?"Walk":d<6.4?"Jog":"SuperRun"),this.grounded||(m="Fall"),this.mode=m,this.hero.overrideName)this.hero.overrideName==="Tornado"||this.hero.overrideName;else{let _=1;m==="Walk"?_=ln(d/2.9,.55,1.35):m==="Jog"?_=ln(d/4.3,.75,1.35):m==="SuperRun"&&(_=ln(d/6.8,.95,1.5)),this.hero.setLocomotion(m,{timeScale:_,fade:.1})}}resolveObstacles(){if(this.powers.p4.active)return;const t=.44,e=this.hero.position;for(const n of this.world.colliders){if(this.hero.position.y>n.height+.06)continue;const i=ln(e.x,n.minX,n.maxX),r=ln(e.z,n.minZ,n.maxZ);let o=e.x-i,a=e.z-r;const l=o*o+a*a;if(!(l>=t*t)){if(l>1e-6){const c=Math.sqrt(l);e.x=i+o/c*t,e.z=r+a/c*t}else{const c=e.x-n.minX,h=n.maxX-e.x,u=e.z-n.minZ,d=n.maxZ-e.z,f=Math.min(c,h,u,d);f===c?e.x=n.minX-t:f===h?e.x=n.maxX+t:f===u?e.z=n.minZ-t:e.z=n.maxZ+t}this.vel.x*o+this.vel.z*a}}}updateJump(t){if(!this.grounded&&(this.jumpTime+=t,this.vy-=E_*t,this.hero.position.y+=this.vy*t,this.hero.overrideName==="Jump"&&this.jumpTime>.2&&this.vy<.8&&this.hero.playAction("Fall",{once:!1,fade:.12,restart:!1,timeScale:1}),this.hero.position.y<=0)){this.hero.position.y=0;const e=-this.vy;this.vy=0,this.grounded=!0,this.hero.overrideName=null,e>2&&(this.landTimer=.27,this.hero.playAction("Land",{once:!0,fade:.06,restart:!0}),this.audio.land(),this.shake=Math.max(this.shake,.3),J.copy(this.hero.position),J.y=.06,this.ringFx.spawn(J,16767050,{radius:2.9,duration:.36,thickness:.2}),this.sparksHero.emit({pos:J.setY(.12),count:20,color:16769354,speed:4.5,spread:.9,life:.36,gravity:-4,jitter:.35}),this.flashOrb(J.setY(.22),16769354,.5,.16)),this.hero.overrideName==="Fall"&&(this.hero.overrideName=null)}}updateDummies(t){if(t<=0)return;const e=this.hero.position;for(const n of this.dummies)n.update(t,e)}updateCamera(t){const e=ln((this.heroSpeed||0)/9.8,0,1),n=this.orientation==="portrait",r=(n?7.9:7.1)+e*2.3+(this.powers.p3.active?.8:0),o=3.15+this.cameraPitch+e*.75;this.cameraDist+=(r-this.cameraDist)*zn(3.4,t),this.cameraHeight+=(o-this.cameraHeight)*zn(3,t);const a=Math.sin(this.cameraYaw),l=Math.cos(this.cameraYaw),c=this.hero.position.x,h=this.hero.position.z;J.set(c-a*this.cameraDist,this.cameraHeight+this.hero.position.y*.35,h-l*this.cameraDist);const u=zn(8.5,t);this.camera.position.x+=(J.x-this.camera.position.x)*u,this.camera.position.y+=(J.y-this.camera.position.y)*u,this.camera.position.z+=(J.z-this.camera.position.z)*u,be.set(c+a*(.9+e*.6),1.34,h+l*(.9+e*.6)),this.lookTarget.lerp(be,zn(7.5,t)),this.shake=Math.max(0,this.shake-t*(1.4+this.shake*3.2));const d=this.shake*.38;this.camera.position.x+=(Math.random()-.5)*d,this.camera.position.y+=(Math.random()-.5)*d,this.camera.lookAt(this.lookTarget);const f=(n?58:56)+e*8+(this.powers.p3.active?3:0);Math.abs(this.camera.fov-f)>.02&&(this.camera.fov+=(f-this.camera.fov)*zn(4,t),this.camera.updateProjectionMatrix())}orbitCamera(t,e){this.state==="playing"&&(this.cameraYaw-=t*.0062,this.cameraPitch=ln(this.cameraPitch+e*.012,-1.05,2.2))}tryJump(){const t=this.powers;this.grounded&&(t.p1.active||t.p2.casting||t.p3.active||t.ult.phase==="cast"||t.ult.lock>0||this.landTimer>0||(this.jumpTime=0,this.grounded=!1,this.vy=w_,this.hero.playAction("Jump",{once:!0,fade:.06,restart:!0}),this.audio.jump(),J.copy(this.hero.position),J.y=.1,this.sparksHero.emit({pos:J,count:12,color:16769354,speed:4,spread:.9,life:.32,gravity:-5,jitter:.25}),this.ringFx.spawn(J,16767050,{radius:1.4,duration:.28,thickness:.22,start:.25})))}tryPunch(){const t=this.powers;t.p1.cooldown>0||t.p1.active||t.p2.casting||t.p3.active||t.ult.phase==="cast"||t.ult.lock>0||this.landTimer>0||!this.grounded||(t.p1.active=!0,t.p1.time=0,t.p1.hitTimer=.05,t.p1.hits=0,t.p1.popupTimer=0,this.aimAtNearest(),this.hero.playAction("PunchBarrage",{once:!1,fade:.07,restart:!0,timeScale:1}),this.audio.ui())}processPunch(t,e){const n=this.powers.p1;if(!n.active)return;n.time+=t,n.popupTimer>0&&(n.popupTimer-=t),n.hitTimer+=t;let i=0;for(;n.hitTimer>=.05&&i++<4;)n.hitTimer-=.05,this.punchStrike();const r=e&&n.time<2.2;(n.time>=2.2||n.time>=.72&&!r)&&this.endPunch()}endPunch(){const t=this.powers.p1;t.active&&(t.active=!1,t.cooldown=1.05,this.barragePopup.clear(),this.hero.overrideName==="PunchBarrage"&&(this.hero.overrideName=null))}punchStrike(){const t=this.powers.p1,e=t.hits%2===0?"R":"L";t.hits++;const n=this.hero.bones[`UpperArm${e}`],i=this.hero.bones[`LowerArm${e}`];this.armGhosts.spawn(n.matrixWorld,i.matrixWorld,16768842,.55,.17),this.armGhosts.spawn(n.matrixWorld,i.matrixWorld,16777215,.3,.11,.86);const r=this.hero.forward(be),o=this.hero.boneWorld(`Hand${e}`,J);ii.set(o.x+r.x*.28,o.y+.02,o.z+r.z*.28),this.flashOrb(ii,16770138,.28+Math.random()*.14,.11),this.sparksHero.emit({pos:ii,count:2,color:16770138,speed:4.5,dir:r,bias:1.8,spread:.5,life:.2,gravity:-2,jitter:.12});const a=this.hero.position;let l=null,c=99,h=null;for(const u of this.dummies){if(!u.targetable)continue;const d=u.root.position.x-a.x,f=u.root.position.z-a.z,m=Math.hypot(d,f);if(m>3.35||(m>.001?(d*r.x+f*r.z)/m:1)<.12)continue;J.set(u.root.position.x,u.root.position.y+1.25+(Math.random()-.5)*.5,u.root.position.z);const g=this.dealDamage(u,13,r,{defer:this.timeStopped,silent:!0});g&&!g.ignored&&(this.sparks.emit({pos:J,count:4,color:this.timeStopped?8838655:16767050,speed:4.5,dir:be.copy(r).multiplyScalar(-1),bias:.6,spread:.8,life:.26,gravity:-5,jitter:.22}),this.flashOrb(J,this.timeStopped?9430783:16770138,.24,.09),m<c&&(c=m,l=u,h=g))}l&&(this.shake=Math.max(this.shake,.07),this.time-this.lastHitSound>.09&&(this.lastHitSound=this.time,this.audio.punch(t.hits%4===0)),t.popupTimer<=0&&(t.popupTimer=.1,J.set(l.root.position.x+(Math.random()-.5)*.5,l.root.position.y+1.9+Math.random()*.3,l.root.position.z),this.popupAt(J,{text:`+${h.amount||13}`,kind:this.timeStopped?"hold":"dmg",small:!0})))}dealDamage(t,e,n,i={}){if(!t||t.state==="recovering"||t.dead)return{ignored:!0};if(i.defer){const a=t.takeDamage(e,n,{defer:!0});if(!a||!a.deferred)return a||{ignored:!0};if(J.set(t.root.position.x,t.root.position.y+1.2,t.root.position.z),this.sparks.emit({pos:J,count:3,color:8838655,speed:2.2,spread:.8,life:.3,gravity:.5,jitter:.25}),!i.silent){const l=this.anchorOf(t,new w);this.popupAt(l,{text:`+${e}`,kind:"hold",small:i.smallPopup})}return{amount:e,deferred:!0}}const r=t.hp;t.takeDamage(e,n,{ragdoll:i.ragdoll,knock:i.knock,reaction:i.reaction});const o=Math.min(r,e);if(o<=0)return{amount:0};if(this.registerDamage(o,t),!i.silent){const a=this.anchorOf(t,new w);this.popupAt(a,{text:`+${o}`,kind:"dmg",small:i.smallPopup})}return{amount:o}}registerDamage(t,e){const n=Math.max(0,Math.round(t));if(!n)return;this.totalDamage+=n,this.combo++,this.comboTimer=2.4,this.bestCombo=Math.max(this.bestCombo,this.combo);const i=1+Math.min(this.combo,120)*.02;this.score+=Math.round(n*10*i)}anchorOf(t,e=new w){return e.set(t.root.position.x,t.root.position.y+1.28,t.root.position.z)}pickAimTarget(t=24,e=-.15,n=7){const i=this.hero.forward(be);let r=null,o=1/0,a=null,l=n;for(const c of this.dummies){if(!c.targetable)continue;const h=c.root.position.x-this.hero.position.x,u=c.root.position.z-this.hero.position.z,d=Math.hypot(h,u);if(d>t)continue;const f=d>.001?(h*i.x+u*i.z)/d:1;if(f>=e){const m=d-f*8;m<o&&(o=m,r=c)}d<l&&(l=d,a=c)}return r||a}aimAtNearest(){const t=this.pickAimTarget(20,0,6.5);if(!t)return null;const e=t.root.position.x-this.hero.position.x,n=t.root.position.z-this.hero.position.z;return Math.hypot(e,n)>.2&&(this.hero.yaw=Math.atan2(e,n)),t}tryBolt(){const t=this.powers;t.p2.cooldown>0||t.p2.casting||t.p1.active||t.p3.active||t.ult.phase==="cast"||t.ult.lock>0||this.landTimer>0||!this.grounded||(t.p2.casting=!0,t.p2.time=0,t.p2.fired=!1,t.p2.cooldown=1.5,this.boltAim=this.aimAtNearest(),this.hero.playAction("Throw",{once:!0,fade:.07,restart:!0}),this.audio.boltCharge(),this.chargeOrb.visible=!0)}_boltOrigin(t=new w){const e=this.hero.forward(be),n=this.hero.boneWorld("HandR",J);return t.set(n.x+e.x*.25,Math.max(1.2,n.y+.28),n.z+e.z*.25),t}updateChargeOrbVisual(t){const e=this.powers.p2;if(!e.casting||e.fired){this.chargeOrb.visible=!1,this.chargeLight.intensity=0;return}const n=ln(e.time/.3,0,1);this._boltOrigin(J),this.chargeOrb.position.copy(J),this.chargeOrb.scale.setScalar(.25+n*1.15+Math.sin(this.time*42)*.08),this.chargeOrb.rotation.y+=t*9,this.chargeOrb.material.opacity=.55+n*.4,this.chargeLight.position.copy(J),this.chargeLight.intensity=n*26,Math.random()<.6&&this.sparksHero.emit({pos:J,count:1,color:16770138,speed:1.5+n*2.5,spread:1,life:.24,gravity:.4,jitter:.18})}processBolt(t){const e=this.powers.p2;e.casting&&(e.time+=t,!e.fired&&e.time>=.3&&(e.fired=!0,this.spawnBoltProjectile(),this.audio.boltFire(),this.shake=Math.max(this.shake,.24)),e.time>=.58&&(e.casting=!1,this.hero.overrideName==="Throw"&&(this.hero.overrideName=null),this.chargeOrb.visible=!1,this.chargeLight.intensity=0))}_makeBoltMesh(){const t=new Le,e=()=>{const l=[];for(let c=0;c<=9;c++){const h=c/9,u=Math.sin(h*Math.PI);l.push(new w((Math.random()-.5)*.3*u,(Math.random()-.5)*.26*u,-.62+h*1.55))}return l},n=e(),i=e();t.add(ci(n,16765498,.095,.9,new w(4,2.5,-2))),t.add(ci(n,16775375,.036,.95,new w(4,2.5,-2))),t.add(ci(i,16762161,.08,.75,new w(-4,-2.5,-2))),t.add(ci(i,16775375,.03,.9,new w(-4,-2.5,-2)));const r=new at(new Or(.15,0),new ge({color:16774850,toneMapped:!1,transparent:!0,opacity:.95,blending:Pe,depthWrite:!1}));r.scale.set(1,1,2.6),t.add(r);const o=new at(new En(.3,1),new ge({color:16765498,toneMapped:!1,transparent:!0,opacity:.22,blending:Pe,depthWrite:!1}));t.add(o);const a=new Oi(16765258,22,8,2);return t.add(a),t.userData.core=r,t.userData.halo=o,t}spawnBoltProjectile(){const t=this._boltOrigin(new w),e=this.hero.forward(new w);let n=this.boltAim;(!n||!n.targetable)&&(n=this.pickAimTarget(34,.3,9));const i=new w;n?(this.anchorOf(n,J),i.subVectors(J,t).normalize()):i.copy(e);const r=this._makeBoltMesh();r.position.copy(t),r.quaternion.setFromUnitVectors(new w(0,0,1),i),this.scene.add(r);const o={group:r,pos:t.clone(),dir:i.clone(),speed:27,life:2.4,target:n,frozen:!1,markRelease:!1,trailT:0};if(this.projectiles.push(o),this.sparksHero.emit({pos:t,count:16,color:16769354,speed:6,dir:i,bias:1.2,spread:.7,life:.32,gravity:-3,jitter:.2}),this.flashOrb(t,16770138,.5,.14),this.timeStopped&&(o.frozen=!0,n&&n.targetable)){const a=n.takeDamage(48,i,{defer:!0});a&&a.deferred&&(o.markRelease=!0,this.anchorOf(n,J),this.popupAt(J,{text:"+48",kind:"hold",big:!0}),this.sparks.emit({pos:J,count:10,color:9430783,speed:3.4,spread:.8,life:.35,gravity:.6,jitter:.3}))}}updateProjectiles(t){if(t<=0)return;const e=this.projectiles;for(let n=e.length-1;n>=0;n--){const i=e[n];if(i.frozen)continue;if(i.life-=t,i.life<=0){this.removeProjectile(n);continue}i.target&&i.target.targetable&&(this.anchorOf(i.target,J),be.subVectors(J,i.pos).normalize(),i.dir.lerp(be,ln(t*1.6,0,.12)).normalize()),i.pos.addScaledVector(i.dir,i.speed*t),i.group.position.copy(i.pos),i.group.quaternion.setFromUnitVectors(new w(0,0,1),i.dir);const r=1+Math.sin(this.time*36)*.12;i.group.userData.core.scale.set(r,r,2.5),i.group.userData.halo.scale.setScalar(1+Math.sin(this.time*28)*.15),i.trailT+=t,i.trailT>.018&&(i.trailT=0,this.sparks.emit({pos:i.pos,count:1,color:16767050,speed:1.4,dir:J.copy(i.dir).multiplyScalar(-1),bias:.5,spread:1,life:.32,gravity:-1.5,jitter:.12}));let o=!1;for(const l of this.dummies)if(l.targetable&&(J.set(l.root.position.x,l.root.position.y+1.22,l.root.position.z),i.pos.distanceToSquared(J)<1.12*1.12)){this.dealDamage(l,48,i.dir,{reaction:1.7}),this.flashOrb(J,16770138,.75,.2),this.ringFx.spawn(J,16767050,{radius:2.3,duration:.32,start:.2,thickness:.3,y:J.y,vertical:!0}),this.sparks.emit({pos:J,count:22,color:16769354,speed:7,spread:1,life:.4,gravity:-5,jitter:.25}),this.sparks.emit({pos:J,count:10,color:16777215,speed:8,spread:1,life:.25,gravity:-3,jitter:.2}),this.audio.zap(),this.shake=Math.max(this.shake,.34),o=!0;break}if(o){this.removeProjectile(n);continue}let a=!1;for(const l of this.world.colliders)if(i.pos.y<l.height+.15&&i.pos.x>l.minX-.1&&i.pos.x<l.maxX+.1&&i.pos.z>l.minZ-.14&&i.pos.z<l.maxZ+.14){a=!0;break}(a||Math.abs(i.pos.x)>30||Math.abs(i.pos.z)>30)&&(this.flashOrb(i.pos,16767050,.55,.16),this.sparks.emit({pos:i.pos,count:14,color:16769354,speed:5,spread:1,life:.35,gravity:-5,jitter:.2}),this.audio.zap(),this.removeProjectile(n))}}removeProjectile(t){const e=this.projectiles[t];e&&(this.scene.remove(e.group),Mr(e.group),this.projectiles.splice(t,1))}releaseFrozenProjectiles(){for(let t=this.projectiles.length-1;t>=0;t--){const e=this.projectiles[t];e.markRelease?(J.copy(e.pos),e.target&&(this.anchorOf(e.target,J),this.sparks.emit({pos:J,count:14,color:9430783,speed:5,spread:1,life:.38,gravity:-4,jitter:.25}),this.flashOrb(J,10479871,.6,.2)),this.removeProjectile(t)):e.frozen&&(e.frozen=!1)}}tryTornado(){const t=this.powers;t.p3.cooldown>0||t.p3.active||t.p1.active||t.p2.casting||t.ult.phase==="cast"||t.ult.lock>0||this.landTimer>0||!this.grounded||(t.p3.active=!0,t.p3.time=0,t.p3.tickTimer=.18,t.p3.exploded=!1,t.p3.cooldown=4.3,t.p3.spin=0,t.p3.spinTime=0,this.aimAtNearest(),this.hero.playAction("Tornado",{once:!0,fade:.08,restart:!0}),this.vortex.start(),this.audio.tornadoStart(),this.ui.toast("p3Full","power"),this.shake=Math.max(this.shake,.14))}processTornado(t){const e=this.powers.p3;if(e.active){if(e.time+=t,e.time>.08&&e.time<2){e.spinTime+=t;const n=ln(e.spinTime/1.92,0,1);this.hero.spinAngle=n*6*Math.PI*2}else e.time>=2&&(this.hero.spinAngle=0);if(e.time<2.05){e.tickTimer-=t;let n=0;for(;e.tickTimer<=0&&n++<3;)e.tickTimer+=.25,this.tornadoTick()}!e.exploded&&e.time>=2.06&&(e.exploded=!0,this.explodeTornado()),e.time>=2.34&&(e.active=!1,e.spin=0,this.hero.spinAngle=0,this.vortex.stop(),this.hero.overrideName==="Tornado"&&(this.hero.overrideName=null),this.audio.tornadoStop(.22))}}tornadoTick(){const t=this.timeStopped,e=this.hero.position.x,n=this.hero.position.z;for(const i of this.dummies){if(!i.targetable)continue;let r=i.root.position.x-e,o=i.root.position.z-n,a=Math.hypot(r,o);if(a>7.6)continue;a<.01&&(r=0,o=1,a=1);const l=r/a,c=o/a,h=this.dealDamage(i,7,be.set(l,0,c),{defer:t,silent:!0});if(!t){const u=Math.max(0,a-1.45),d=Math.min(u,.62);i.root.position.x-=l*d,i.root.position.z-=c*d,i.tiltX+=-c*0}h&&!h.ignored&&(J.set(i.root.position.x,i.root.position.y+1.25+(Math.random()-.5)*.6,i.root.position.z),this.sparks.emit({pos:J,count:5,color:t?8838655:16767050,speed:4.5,dir:be.set(-l,.4,-c),bias:.8,spread:.9,life:.3,gravity:-1.5,jitter:.3}),this.popupAt(J.setY(i.root.position.y+2),{text:"+7",kind:t?"hold":"dmg",small:!0}))}}explodeTornado(){const t=this.timeStopped,e=this.hero.position.x,n=this.hero.position.z;J.set(e,.08,n),this.ringFx.spawn(J,16767050,{radius:7.6,duration:.62,start:.6,thickness:.13}),this.ringFx.spawn(J,6482175,{radius:6,duration:.55,start:.4,thickness:.17,delay:.06}),this.ringFx.spawn(J,16777215,{radius:4.2,duration:.4,start:.3,thickness:.08,delay:.02}),this.sparksHero.emit({pos:J.setY(1),count:46,color:16767050,speed:13,spread:1,life:.55,gravity:-3,drag:2.2,jitter:.4}),this.sparksHero.emit({pos:J,count:26,color:8382975,speed:10,spread:1,life:.5,gravity:-1,drag:2,jitter:.4}),this.flashOrb(J.setY(1.1),16770138,1.3,.2),this.shake=Math.max(this.shake,.82),this.cameraShakeBurst=.6,this.audio.tornadoBurst(),this.ui.flash("gold"),this.hero.spinAngle=0,this.vortex.stop();for(const i of this.dummies){if(!i.targetable)continue;let r=i.root.position.x-e,o=i.root.position.z-n;const a=Math.hypot(r,o);if(a>6.9)continue;a<.01&&(r=0,o=1);const l=Math.hypot(r,o);be.set(r/l,0,o/l),this.dealDamage(i,55,be,{defer:t,ragdoll:!t,knock:1.35,reaction:2}),J.set(i.root.position.x,i.root.position.y+1.2,i.root.position.z),this.flashOrb(J,t?9430783:16770138,.7,.17),t||this.ringFx.spawn(J,16767050,{radius:2.6,duration:.34,start:.2,thickness:.28,y:J.y,vertical:!0})}}tryVibration(){const t=this.powers;t.p4.active||t.p4.cooldown>0||t.p1.active||t.p2.casting||t.p3.active||t.ult.phase==="cast"||t.ult.lock>0||this.landTimer>0||(t.p4.active=!0,t.p4.time=7,t.p4.cooldown=0,this.hero.setVibration(!0),this.audio.phaseStart(),this.ui.toast("phaseOn","phase"),J.copy(this.hero.position),J.y=.08,this.ringFx.spawn(J,7662079,{radius:3.2,duration:.45,start:.25,thickness:.22}),this.sparksHero.emit({pos:J.setY(1),count:24,color:8841471,speed:6,spread:1,life:.45,gravity:0,jitter:.4}),this.shake=Math.max(this.shake,.15),this.ui.flash("cyan"))}endVibration(){const t=this.powers.p4;t.active&&(t.active=!1,t.time=0,t.cooldown=5,this.hero.setVibration(!1),this.audio.phaseStop(),this.ui.toast("phaseOff","phase"),this.hero.jitter.set(0,0,0))}tryUltimate(){const t=this.powers.ult;t.phase!=="idle"||t.cooldown>0||this.powers.p1.active||this.powers.p2.casting||this.powers.p3.active||!this.grounded||this.landTimer>0||(t.phase="cast",t.castTime=0,t.fired=!1,t.lock=0,t.timeLeft=0,this.aimAtNearest(),this.vel.multiplyScalar(.15),this.hero.playAction("TimeStopCast",{once:!0,fade:.07,restart:!0}),this.audio.ui(),this.ui.toast("ultCharging","timestop"))}processUltimate(t){const e=this.powers.ult;if(e.phase==="cast")e.castTime+=t,!e.fired&&e.castTime>=.42&&(e.fired=!0,this.fireTimeStop());else if(e.phase==="active"){const n=Math.ceil(e.timeLeft);e.timeLeft-=t,e.lock>0&&(e.lock-=t,e.lock<=0&&this.hero.overrideName==="TimeStopCast"&&(this.hero.overrideName=null));const i=Math.ceil(e.timeLeft);i!==n&&i>0&&i<=3&&this.audio.timeStopTick(!0),e.timeLeft<=0&&this.endTimeStop()}}fireTimeStop(){const t=this.powers.ult;t.phase="active",t.timeLeft=10,t.lock=.16;for(const i of this.projectiles)i.frozen||(i.frozen=!0),i.markRelease=!1;const e=this.hero.position.x,n=this.hero.position.z;J.set(e,.08,n),this.ringFx.spawn(J,7331071,{radius:17,duration:1.05,start:.5,thickness:.085}),this.ringFx.spawn(J,16765786,{radius:12.5,duration:.9,start:.4,thickness:.12,delay:.06}),this.ringFx.spawn(J,16777215,{radius:8.5,duration:.7,start:.3,thickness:.06,delay:.04}),J.set(e,1.25,n),this.ringFx.spawn(J,9431295,{radius:5.2,duration:.62,start:.4,thickness:.14,vertical:!0,y:1.25}),this.ringFx.spawn(J,16765786,{radius:4.2,duration:.55,start:.3,thickness:.1,vertical:!0,y:1.25,delay:.06}),J.set(e,1.1,n),this.sparksHero.emit({pos:J,count:70,color:8381695,speed:15,spread:1,life:.85,gravity:0,drag:2.6,jitter:.5}),this.sparksHero.emit({pos:J,count:45,color:16765786,speed:11,spread:1,life:.75,gravity:-1,drag:2.2,jitter:.5}),this.flashOrb(J,12578815,1.5,.35),this.shake=Math.max(this.shake,.95),this.audio.timeStopStart(),this.ui.timeStop(!0),this.ui.toast("tsStart","timestop"),this.ui.flash("blue")}endTimeStop(){const t=this.powers.ult;if(t.phase!=="active")return;t.phase="cooldown",t.cooldown=15,t.timeLeft=0,t.lock=0,this.hero.overrideName==="TimeStopCast"&&(this.hero.overrideName=null);const e=this.hero.position.x,n=this.hero.position.z;let i=0;for(const r of this.dummies){if(r.pending<=0)continue;let a=r.root.position.x-e,l=r.root.position.z-n;const c=Math.hypot(a,l)||1;be.set(a/c,0,l/c);const h=r.releasePending({dir:be});h>0&&(i+=h,this.retainedTotal+=h,this.registerDamage(h,r),J.set(r.root.position.x,r.root.position.y+1.25,r.root.position.z),this.popupAt(J,{text:`+${Math.round(h)}`,kind:"release",big:!0}),this.ringFx.spawn(J,7331071,{radius:4.6,duration:.6,start:.35,thickness:.2,y:J.y,vertical:!0}),this.ringFx.spawn(J,16765786,{radius:3.6,duration:.52,start:.25,thickness:.22,y:J.y,vertical:!0,delay:.06}),this.flashOrb(J,12578815,1.15,.3),this.flashOrb(J,16765786,.85,.26),this.sparks.emit({pos:J,count:26,color:9430783,speed:9,spread:1,life:.55,gravity:-4,jitter:.35}),this.sparks.emit({pos:J,count:16,color:16765786,speed:7.5,spread:1,life:.5,gravity:-4,jitter:.35}))}this.releaseFrozenProjectiles(),this.audio.timeStopRelease(),J.set(e,.09,n),this.ringFx.spawn(J,9431295,{radius:12,duration:.8,start:.5,thickness:.1}),this.ringFx.spawn(J,16765786,{radius:8.5,duration:.65,start:.4,thickness:.13,delay:.05}),J.set(e,1.1,n),this.sparksHero.emit({pos:J,count:48,color:9430783,speed:11,spread:1,life:.65,gravity:-2,drag:2,jitter:.4}),this.flashOrb(J,12579071,1.2,.28),this.shake=Math.max(this.shake,1.05),this.ui.flash("release"),this.ui.timeStop(!1),this.ui.toast(i>0?"tsEnd":"tsEndQuiet","timestop"),i>0&&(J.set(e,2.5,n),this.popupAt(J,{text:`+${Math.round(i)}`,kind:"releasedTotal",big:!0}))}finishGame(t){this.state==="playing"&&(this.state=t,this.input.setEnabled(!1),this.audio.stopAllLoops(),this.audio.setPaused(!1),this.ui.timeStop(!1),this.ui.setPaused(!1),t==="victory"?this.audio.victory():this.audio.defeat(),this.ui.onGameEnd({result:t,score:Math.round(this.score),kills:this.kills,needed:mr,timeLeft:this.timeLeft,bestCombo:this.bestCombo,totalDamage:Math.round(this.totalDamage),retainedTotal:Math.round(this.retainedTotal)}))}}function Mr(s){s.traverse(t=>{t.geometry&&t.geometry.dispose(),t.material&&(Array.isArray(t.material)?t.material:[t.material]).forEach(n=>{n!==void 0&&n.dispose?.()})})}Object.assign(vh.prototype,{flashOrb(s,t=16770138,e=.25,n=.16){const i=new ge({color:t,transparent:!0,opacity:.85,blending:Pe,depthWrite:!1,toneMapped:!1}),r=new at(new En(1,1),i);r.position.copy(s),r.scale.setScalar(e*.4),this.scene.add(r),this.flashes.push({mesh:r,life:n,maxLife:n,size:e,spin:(Math.random()-.5)*6})},heroArc(s,t,e,n=16769354,i={}){const r=J.copy(s);be.copy(t).normalize();const o=r.clone().addScaledVector(be,e);o.y<.08&&(o.y=.08);const a=i.life??.14,l=y_(r,o,{color:n,width:i.width??.052,segments:i.segments??7,amp:i.amp??.22,lookFrom:this.camera.position,branches:i.branches??1});this.scene.add(l);const c=l.userData.materials.map(h=>(h.userData.baseOpacity=h.opacity,h));this.arcs.push({mesh:l,life:a,maxLife:a,mats:c})},updateTransientFx(s){for(let t=this.arcs.length-1;t>=0;t--){const e=this.arcs[t];if(e.life-=s,e.life<=0){this.scene.remove(e.mesh),Mr(e.mesh),this.arcs.splice(t,1);continue}const n=e.life/e.maxLife;for(const i of e.mats)i.opacity=i.userData.baseOpacity*n}for(let t=this.flashes.length-1;t>=0;t--){const e=this.flashes[t];if(e.life-=s,e.life<=0){this.scene.remove(e.mesh),e.mesh.geometry.dispose(),e.mesh.material.dispose(),this.flashes.splice(t,1);continue}const n=1-e.life/e.maxLife,i=1-Math.pow(1-n,2);e.mesh.scale.setScalar(e.size*(.4+i*1.9)),e.mesh.material.opacity=.85*(1-n)*(1-n),e.mesh.rotation.y+=e.spin*s,e.mesh.rotation.x+=e.spin*.5*s}},_randomBackDir(s,t,e,n=.2,i=.35){return s.set(-t.x+e.x*(Math.random()-.5)*2*i,n+(Math.random()-.5)*.7,-t.z+e.z*(Math.random()-.5)*2*i).normalize()},updateHeroFx(s,t){const e=this.powers,n=this.heroFx,i=this.hero,r=i.forward(new w),o=new w(r.z,0,-r.x),a=e.ult.phase==="active";if(e.p4.active){const c=this.time;i.jitter.set(Math.sin(c*97)*.055+Math.sin(c*173)*.02,0,Math.cos(c*83)*.04),n.phaseGhost-=s;let h=0;for(;n.phaseGhost<=0&&h++<3;)n.phaseGhost+=.032,this.ghosts.spawn({color:7334143,opacity:.3,life:.21,fade:1.5,offset:J.set((Math.random()-.5)*.3,0,(Math.random()-.5)*.15),scale:1}),this.ghosts.spawn({color:13957119,opacity:.22,life:.16,fade:1.4,offset:J.set((Math.random()-.5)*.2,0,(Math.random()-.5)*.1),scale:1.01});for(n.phaseArc-=s;n.phaseArc<=0;){n.phaseArc+=.055;const u=["Chest","Head","LowerArmL","LowerArmR","UpperLegL","UpperLegR","HandL","HandR"],d=u[Math.floor(Math.random()*u.length)],f=i.boneWorld(d,new w),m=new w((Math.random()-.5)*2,(Math.random()-.3)*1.4,(Math.random()-.5)*2).normalize();this.heroArc(f,m,.55+Math.random()*.65,Math.random()<.5?8382975:15137791,{width:.045,amp:.23,life:.12,branches:1,segments:6})}this.sparksHero.emit({pos:J.set(i.position.x+(Math.random()-.5)*.7,i.position.y+.2+Math.random()*1.5,i.position.z+(Math.random()-.5)*.7),count:1,color:Math.random()<.5?8382975:16769354,speed:2.2,spread:1,life:.35,gravity:.8,jitter:.15,drag:1.5})}else i.jitter.multiplyScalar(Math.max(0,1-s*12)),n.phaseGhost=0,n.phaseArc=0;if(this.mode==="SuperRun"&&this.grounded&&!e.p2.casting&&!e.p3.active&&i.overrideName!=="PunchBarrage"){for(n.runGhost-=s,n.runGhost<=0&&(n.runGhost=.048,this.ghosts.spawn({color:16765503,opacity:.33,life:.27,fade:1.35}),e.p4.active&&this.ghosts.spawn({color:8382975,opacity:.25,life:.22,fade:1.3})),n.runArc-=s;n.runArc<=0;){n.runArc+=.06;const c=["Chest","LowerArmL","LowerArmR","FootL","FootR"],h=c[Math.floor(Math.random()*c.length)],u=i.boneWorld(h,new w);h==="Chest"&&(u.addScaledVector(r,-.18),u.y+=.1+Math.random()*.2);const d=this._randomBackDir(new w,r,o,.18,.45);this.heroArc(u,d,.75+Math.random()*.75,Math.random()<.3?16774320:16767034,{width:.06,amp:.25,life:.14,branches:1})}for(n.runSpark-=s;n.runSpark<=0;){n.runSpark+=.022;const c=["Chest","LowerArmL","LowerArmR","FootL","FootR"],h=i.boneWorld(c[Math.floor(Math.random()*c.length)],new w);h.y<.1&&(h.y=.1),this.sparksHero.emit({pos:h,count:1,color:Math.random()<.35?16774848:16766010,speed:2.3,dir:be.set(-r.x,.25,-r.z),bias:.9,spread:.55,life:.42,gravity:-1.4,drag:.8,jitter:.12})}}else n.runGhost=Math.max(0,n.runGhost-s),n.runArc=Math.max(0,n.runArc-s),n.runSpark=Math.max(0,n.runSpark-s);if(a){for(n.tsArc-=s;n.tsArc<=0;){n.tsArc+=.1;const c=["Chest","Head","LowerArmL","LowerArmR","FootL","FootR","HandL","HandR"],h=c[Math.floor(Math.random()*c.length)],u=i.boneWorld(h,new w),d=new w((Math.random()-.5)*2,(Math.random()-.25)*1.3,(Math.random()-.5)*2).normalize();this.heroArc(u,d,.65+Math.random()*.8,Math.random()<.55?8578815:16768874,{width:.05,amp:.25,life:.15,branches:1})}n.tsGhost-=s,n.tsGhost<=0&&(n.tsGhost=.085,this.ghosts.spawn({color:8379647,opacity:.18,life:.3,fade:.8,offset:J.set(0,0,0)}))}else n.tsArc=0,n.tsGhost=0;if(this.mode==="Idle"&&!i.overrideName&&this.grounded&&!e.p4.active&&!a&&(n.idleArc-=s,n.idleArc<=0)){n.idleArc=.5+Math.random()*.75;const c=["Chest","LowerArmL","LowerArmR","UpperLegL","UpperLegR","Head"],h=c[Math.floor(Math.random()*c.length)],u=i.boneWorld(h,new w),d=new w((Math.random()-.5)*2,(Math.random()-.5)*1.2,(Math.random()-.5)*2).normalize();this.heroArc(u,d,.35+Math.random()*.4,Math.random()<.7?16768842:16774056,{width:.036,amp:.16,life:.12,branches:1,segments:5}),this.sparksHero.emit({pos:u,count:2,color:16769354,speed:1.3,spread:1,life:.3,gravity:-.8,drag:1.6,jitter:.08})}if(this.grounded&&(this.mode==="Walk"||this.mode==="Jog"||this.mode==="SuperRun")&&!this.hero.overrideName&&(n.step-=s*(this.mode==="Walk"?1:this.mode==="Jog"?1.55:2.5),n.step<=0)){n.step=.27;const c=Math.random()<.5?"FootL":"FootR",h=i.boneWorld(c,new w);h.y=.07,this.sparksHero.emit({pos:h,count:this.mode==="SuperRun"?3:1,color:16767050,speed:2.4,dir:be.set(-r.x,.6,-r.z),bias:.6,spread:.7,life:.3,gravity:-3,jitter:.14})}if(e.p1.active&&(n.punchGhost=(n.punchGhost||0)-s,n.punchGhost<=0&&(n.punchGhost=.11,this.ghosts.spawn({color:16767050,opacity:.17,life:.2,fade:.9}))),e.ult.phase==="cast"){const c=i.boneWorld("Chest",new w);c.y+=.1;const h=this.time*14;J.set(c.x+Math.cos(h)*.9,c.y+Math.sin(h*1.3)*.55,c.z+Math.sin(h)*.9),this.sparksHero.emit({pos:J,count:2,color:Math.random()<.5?9430783:16765786,speed:4,dir:be.subVectors(c,J).normalize(),bias:1.2,spread:.25,life:.28,gravity:0,jitter:.05,drag:.4})}}});const vc=[{id:"pt",label:"PT-BR"},{id:"en",label:"EN"},{id:"ja",label:"日本語"},{id:"es",label:"ES"}],xc={pt:{titleTop:"FORÇA DE VELOCIDADE",titleMain:"VOLT RUNNER",tagline:"Protocolo Fenda Temporal",intro:"Domine a velocidade. Pare o tempo. Desative as sentinelas.",start:"INICIAR MISSÃO",loading:"CALIBRANDO O ACELERADOR...",objective:"DESATIVE 8 SENTINELAS",objectiveShort:"SENTINELAS",timeLabel:"TEMPO",scoreLabel:"PONTOS",comboLabel:"COMBO",gear:"Configurações",pauseTitle:"PAUSA",pauseSub:"Configurações da missão",language:"Idioma",orientation:"Orientação de tela",landscape:"Horizontal",portrait:"Vertical",music:"Música",yes:"Sim",no:"Não",resume:"CONTINUAR",restart:"REINICIAR TREINO",settings:"CONFIGURAÇÕES",p1:"SOCOS",p2:"RAIO",p3:"TORNADO",p4:"VIBRAÇÃO",ult:"PARAR TEMPO",jump:"SALTO",p1Full:"Rajada de Socos",p2Full:"Arremesso de Raio",p3Full:"Tornado de Vácuo",p4Full:"Vibração Molecular",ultFull:"Parar o Tempo",hintDesktop:"WASD mover · ESPAÇO saltar · J K L I poderes · Q parar o tempo · arraste para girar a câmera",hintTouch:"Analógico esquerdo para correr · segure os botões para atacar · arraste o cenário para girar a câmera",superRun:"SUPER-CORRIDA",walk:"CAMINHADA",jog:"TROTE",phaseOn:"VIBRAÇÃO MOLECULAR",phaseOff:"FASE ENCERRADA",phaseHint:"Atravessando obstáculos",tsStart:"TEMPO PARADO",tsEnd:"TEMPO RETOMADO",retained:"DANO RETIDO",released:"DANO LIBERADO",noRetained:"Nenhum dano acumulado",targetName:"SENTINELA",dummyDown:"DESATIVADA",resetting:"REINICIANDO",victory:"TREINAMENTO CONCLUÍDO",defeat:"TEMPO ESGOTADO",victorySub:"A Fenda foi estabilizada. As oito sentinelas foram desativadas.",defeatSub:"As sentinelas resistiram. Respire fundo e tente novamente.",statScore:"PONTUAÇÃO",statTime:"TEMPO RESTANTE",statCombo:"MAIOR COMBO",statDamage:"DANO TOTAL",statRetained:"DANO RETIDO",playAgain:"JOGAR NOVAMENTE",menu:"MENU INICIAL",powerReady:"PRONTO",powerSoon:"RECARREGANDO",paused:"PAUSADO",booting:"PREPARANDO A ARENA...",ultCharging:"CONCENTRANDO...",worldFrozen:"O MUNDO ESTÁ CONGELADO",trialTag:"TREINO DE CAMPO 07",fixNote:"Dica: a Vibração Molecular permite atravessar caixas e barreiras por 7 segundos.",close:"FECHAR",controlsTitle:"CONTROLES",settingsNote:"O jogo fica pausado enquanto este painel estiver aberto.",settingsSub:"Ajuste a experiência da missão",musicNote:"Trilha synthwave procedural gerada em tempo real",orientNoteLandscape:"Arena em tela cheia horizontal",orientNotePortrait:"Enquadramento vertical para celular",targetLabel:"ALVO"},en:{titleTop:"SPEED FORCE",titleMain:"VOLT RUNNER",tagline:"Time Breach Protocol",intro:"Master speed. Stop time. Shut down the sentinels.",start:"START MISSION",loading:"CALIBRATING THE ACCELERATOR...",objective:"SHUT DOWN 8 SENTINELS",objectiveShort:"SENTINELS",timeLabel:"TIME",scoreLabel:"SCORE",comboLabel:"COMBO",gear:"Settings",pauseTitle:"PAUSED",pauseSub:"Mission settings",language:"Language",orientation:"Screen orientation",landscape:"Landscape",portrait:"Portrait",music:"Music",yes:"On",no:"Off",resume:"RESUME",restart:"RESTART TRIAL",settings:"SETTINGS",p1:"PUNCHES",p2:"BOLT",p3:"TORNADO",p4:"PHASE",ult:"TIME STOP",jump:"JUMP",p1Full:"Hyper Punch Barrage",p2Full:"Lightning Throw",p3Full:"Vacuum Tornado",p4Full:"Molecular Vibration",ultFull:"Time Stop",hintDesktop:"WASD move · SPACE jump · J K L I powers · Q time stop · drag to orbit camera",hintTouch:"Left stick to run · hold buttons to attack · drag the scene to orbit the camera",superRun:"SUPER-RUN",walk:"WALK",jog:"JOG",phaseOn:"MOLECULAR VIBRATION",phaseOff:"PHASE ENDED",phaseHint:"Passing through obstacles",tsStart:"TIME STOPPED",tsEnd:"TIME RESUMED",retained:"RETAINED DAMAGE",released:"DAMAGE RELEASED",noRetained:"No damage stored",targetName:"SENTINEL",dummyDown:"OFFLINE",resetting:"REBOOTING",victory:"TRIAL COMPLETE",defeat:"TIME EXPIRED",victorySub:"The breach is stable. All eight sentinels are offline.",defeatSub:"The sentinels held out. Take a breath and try again.",statScore:"SCORE",statTime:"TIME LEFT",statCombo:"BEST COMBO",statDamage:"TOTAL DAMAGE",statRetained:"RETAINED DAMAGE",playAgain:"PLAY AGAIN",menu:"MAIN MENU",powerReady:"READY",powerSoon:"RECHARGING",paused:"PAUSED",booting:"PREPARING THE ARENA...",ultCharging:"FOCUSING...",worldFrozen:"THE WORLD IS FROZEN",trialTag:"FIELD TRIAL 07",fixNote:"Tip: Molecular Vibration lets you pass through crates and barriers for 7 seconds.",close:"CLOSE",controlsTitle:"CONTROLS",settingsNote:"The game is paused while this panel is open.",settingsSub:"Tune your mission experience",musicNote:"Procedural synthwave soundtrack generated in real time",orientNoteLandscape:"Full-width horizontal arena",orientNotePortrait:"Vertical framing for phones",targetLabel:"TARGET"},ja:{titleTop:"スピードフォース",titleMain:"VOLT RUNNER",tagline:"タイム・ブリーチ・プロトコル",intro:"速度を極め、時を止め、センチネルを停止せよ。",start:"ミッション開始",loading:"アクセラレーターを調整中...",objective:"センチネルを8体停止せよ",objectiveShort:"センチネル",timeLabel:"タイム",scoreLabel:"スコア",comboLabel:"コンボ",gear:"設定",pauseTitle:"一時停止",pauseSub:"ミッション設定",language:"言語",orientation:"画面の向き",landscape:"横向き",portrait:"縦向き",music:"音楽",yes:"オン",no:"オフ",resume:"再開",restart:"トレーニングをやり直す",settings:"設定",p1:"連打",p2:"雷撃",p3:"竜巻",p4:"分子振動",ult:"時間停止",jump:"ジャンプ",p1Full:"超高速連続パンチ",p2Full:"雷球投げ",p3Full:"真空竜巻",p4Full:"分子振動",ultFull:"時間停止",hintDesktop:"WASD 移動 · SPACE ジャンプ · J K L I 技 · Q 時間停止 · ドラッグで視点回転",hintTouch:"左スティックで移動 · ボタン長押しで攻撃 · 画面ドラッグで視点回転",superRun:"スーパーラン",walk:"ウォーク",jog:"ジョグ",phaseOn:"分子振動",phaseOff:"振動終了",phaseHint:"障害物をすり抜け中",tsStart:"時間停止",tsEnd:"時間再開",retained:"蓄積ダメージ",released:"ダメージ解放",noRetained:"蓄積ダメージなし",targetName:"センチネル",dummyDown:"停止",resetting:"再起動中",victory:"トレーニング完了",defeat:"タイムアップ",victorySub:"ブリーチは安定した。8体のセンチネルを停止した。",defeatSub:"センチネルに押し切られた。もう一度挑戦しよう。",statScore:"スコア",statTime:"残り時間",statCombo:"最大コンボ",statDamage:"総ダメージ",statRetained:"蓄積ダメージ",playAgain:"もう一度プレイ",menu:"メインメニュー",powerReady:"準備完了",powerSoon:"チャージ中",paused:"一時停止中",booting:"アリーナを準備中...",ultCharging:"集中...",worldFrozen:"世界は凍結している",trialTag:"フィールド訓練 07",fixNote:"ヒント：分子振動中は7秒間、箱や壁をすり抜けられる。",close:"閉じる",controlsTitle:"操作方法",settingsNote:"このパネルを開いている間はゲームが一時停止します。",settingsSub:"ミッション体験を調整",musicNote:"リアルタイム生成のプロシージャル・シンセウェーブ",orientNoteLandscape:"横画面フルワイド表示",orientNotePortrait:"スマートフォン向け縦画面表示",targetLabel:"ターゲット"},es:{titleTop:"FUERZA DE LA VELOCIDAD",titleMain:"VOLT RUNNER",tagline:"Protocolo Falla Temporal",intro:"Domina la velocidad. Detén el tiempo. Apaga a los centinelas.",start:"INICIAR MISIÓN",loading:"CALIBRANDO EL ACELERADOR...",objective:"DESACTIVA 8 CENTINELAS",objectiveShort:"CENTINELAS",timeLabel:"TIEMPO",scoreLabel:"PUNTOS",comboLabel:"COMBO",gear:"Configuración",pauseTitle:"PAUSA",pauseSub:"Ajustes de la misión",language:"Idioma",orientation:"Orientación de pantalla",landscape:"Horizontal",portrait:"Vertical",music:"Música",yes:"Sí",no:"No",resume:"CONTINUAR",restart:"REINICIAR ENTRENAMIENTO",settings:"CONFIGURACIÓN",p1:"PUÑOS",p2:"RAYO",p3:"TORNADO",p4:"VIBRACIÓN",ult:"PARAR TIEMPO",jump:"SALTO",p1Full:"Ráfaga de Puñetazos",p2Full:"Lanzamiento de Rayo",p3Full:"Tornado de Vacío",p4Full:"Vibración Molecular",ultFull:"Parar el Tiempo",hintDesktop:"WASD mover · ESPACIO saltar · J K L I poderes · Q parar el tiempo · arrastra para girar la cámara",hintTouch:"Joystick izquierdo para correr · mantén los botones para atacar · arrastra la escena para girar la cámara",superRun:"SUPERCORRIDA",walk:"CAMINATA",jog:"TROTE",phaseOn:"VIBRACIÓN MOLECULAR",phaseOff:"FASE TERMINADA",phaseHint:"Atravesando obstáculos",tsStart:"TIEMPO DETENIDO",tsEnd:"TIEMPO REANUDADO",retained:"DAÑO RETENIDO",released:"DAÑO LIBERADO",noRetained:"Sin daño acumulado",targetName:"CENTINELA",dummyDown:"DESACTIVADO",resetting:"REINICIANDO",victory:"ENTRENAMIENTO COMPLETADO",defeat:"TIEMPO AGOTADO",victorySub:"La falla está estable. Los ocho centinelas están desactivados.",defeatSub:"Los centinelas resistieron. Toma aire e inténtalo de nuevo.",statScore:"PUNTUACIÓN",statTime:"TIEMPO RESTANTE",statCombo:"MEJOR COMBO",statDamage:"DAÑO TOTAL",statRetained:"DAÑO RETENIDO",playAgain:"JUGAR DE NUEVO",menu:"MENÚ INICIAL",powerReady:"LISTO",powerSoon:"RECARGANDO",paused:"EN PAUSA",booting:"PREPARANDO LA ARENA...",ultCharging:"CONCENTRÁNDOSE...",worldFrozen:"EL MUNDO ESTÁ CONGELADO",trialTag:"ENTRENAMIENTO DE CAMPO 07",fixNote:"Consejo: la Vibración Molecular te deja atravesar cajas y barreras durante 7 segundos.",close:"CERRAR",controlsTitle:"CONTROLES",settingsNote:"El juego está en pausa mientras este panel esté abierto.",settingsSub:"Ajusta la experiencia de la misión",musicNote:"Banda sonora synthwave procedural en tiempo real",orientNoteLandscape:"Arena horizontal a pantalla completa",orientNotePortrait:"Encuadre vertical para móviles",targetLabel:"OBJETIVO"}};function me(s,t){return xc[s]?.[t]??xc.en[t]??t}function Ro(s){document.documentElement.lang=s==="pt"?"pt-BR":s,document.querySelectorAll("[data-i18n]").forEach(t=>{const e=t.dataset.i18n,n=me(s,e);n&&(t.textContent=n)}),document.querySelectorAll("[data-i18n-aria]").forEach(t=>{const e=me(s,t.dataset.i18nAria);e&&t.setAttribute("aria-label",e)}),document.querySelectorAll("[data-i18n-title]").forEach(t=>{const e=me(s,t.dataset.i18nTitle);e&&t.setAttribute("title",e)})}function ds(s){return Math.round(s).toLocaleString("en-US")}const Ut=(s,t=document)=>t.querySelector(s),fs=(s,t=document)=>Array.from(t.querySelectorAll(s)),ps=s=>Math.max(0,Math.min(1,s)),xh="volt-runner.prefs.v1";function C_(){try{const s=localStorage.getItem(xh);if(!s)return{};const t=JSON.parse(s);return t&&typeof t=="object"?t:{}}catch{return{}}}function L_(s){try{localStorage.setItem(xh,JSON.stringify(s))}catch{}}function yc(s){return s<=.05?"":s>=10||s>=3?Math.ceil(s).toString():s.toFixed(1)}const Co={p1:1.05,p2:1.5,p3:4.3};class P_{constructor(t,e={}){this.audio=t,this.callbacks=e,this.prefs=C_();const n=vc.some(i=>i.id===this.prefs.lang)?this.prefs.lang:"pt";this.lang=n,this.orientation=this.prefs.orientation==="portrait"?"portrait":"landscape",this.musicOn=this.prefs.music!==!1,this.state="menu",this.settingsMode=null,this.timeStopActive=!1,this.resultData=null,this.resultVisible=!1,this._resultToken=0,this._popupCount=0,this._tagEls=[],this._tagCache=[],this._frameCache={},this._toasts=[],this._buildResultSparks(),this.shell=Ut("#shell"),this.canvas=Ut("#game-canvas"),this.loading=Ut("#loading-screen"),this.startScreen=Ut("#start-screen"),this.hud=Ut("#hud"),this.settingsModal=Ut("#settings-modal"),this.resultModal=Ut("#result-modal"),this.tsOverlay=Ut("#fx-timestop"),this.tsCount=Ut("#ts-count"),this.tsPending=Ut("#ts-pending"),this.flashEl=Ut("#fx-flash"),this.tagsLayer=Ut("#target-tags"),this.damageLayer=Ut("#damage-layer"),this.toastsLayer=Ut("#toasts"),this.comboCard=Ut("#combo-card"),this.phaseBanner=Ut("#phase-banner"),this.locomotionChip=Ut("#locomotion-chip"),this.objPips=Ut("#obj-pips"),this.timerCard=Ut("#timer-card"),this.buttons={},fs(".act-btn",this.hud).forEach(i=>{this.buttons[i.dataset.slot]=i}),this.objPips.innerHTML="",this._pips=[];for(let i=0;i<8;i++){const r=document.createElement("i");this.objPips.appendChild(r),this._pips.push(r)}this._applyBasePrefs(),this._bindEvents(),this._buildTags(),this._refreshStaticTexts(),this.setState("menu"),window.addEventListener("resize",()=>this._scheduleResize(),{passive:!0}),window.visualViewport?.addEventListener("resize",()=>this._scheduleResize(),{passive:!0}),window.addEventListener("orientationchange",()=>this._scheduleResize())}_applyBasePrefs(){Ro(this.lang),document.documentElement.dataset.orientation=this.orientation,this.shell.dataset.orientation=this.orientation,this._syncSegmented(),this._updateMusicUI()}_refreshStaticTexts(){this._updateOrientationNote(),this._updateMusicNote();const t=Ut(".timer-card .card-label");t&&(t.textContent=me(this.lang,"timeLabel"));const e=Ut(".score-card .card-label");e&&(e.textContent=me(this.lang,"scoreLabel"));const n=Ut(".menu-hint");n&&(n.textContent=me(this.lang,this._isTouch()?"hintTouch":"hintDesktop"));const i=Ut(".hud-footnote");i&&(i.textContent=me(this.lang,this._isTouch()?"hintTouch":"hintDesktop")),this._tagEls.forEach(r=>{const o=Ut(".tag-name",r);o&&(o.textContent=me(this.lang,"targetName"))}),this._tagCache=this._tagCache.map(()=>({}))}_isTouch(){return window.matchMedia?.("(hover: none), (pointer: coarse)").matches||"ontouchstart"in window}_scheduleResize(){this._resizeRaf&&cancelAnimationFrame(this._resizeRaf),this._resizeRaf=requestAnimationFrame(()=>{this._resizeRaf=0,this.callbacks.resize?.()})}_persist(){this.prefs={lang:this.lang,orientation:this.orientation,music:this.musicOn},L_(this.prefs)}setLanguage(t){!vc.some(e=>e.id===t)||t===this.lang||(this.lang=t,this._persist(),Ro(t),this._refreshStaticTexts(),this._syncSegmented(),this._updateSettingsModeText(),this._refreshResultTexts(),this._frameCache={},this.callbacks.language?.(t))}setOrientation(t,e=!0){t!=="portrait"&&t!=="landscape"||(this.orientation=t,document.documentElement.dataset.orientation=t,this.shell.dataset.orientation=t,this._syncSegmented(),this._updateOrientationNote(),this._persist(),e&&(this.callbacks.orientation?.(t),this._scheduleResize(),setTimeout(()=>this.callbacks.resize?.(),340),setTimeout(()=>this.callbacks.resize?.(),700)))}setMusic(t){this.musicOn=!!t,this._updateMusicUI(),this._persist(),this.audio?.setMusic?.(this.musicOn),this.callbacks.music?.(this.musicOn)}_updateMusicUI(){const t=Ut("#music-toggle");if(!t)return;t.setAttribute("aria-checked",String(this.musicOn)),t.classList.toggle("on",this.musicOn),t.classList.toggle("off",!this.musicOn);const e=Ut("#music-state");e&&(e.textContent=me(this.lang,this.musicOn?"yes":"no")),this._updateMusicNote()}_updateMusicNote(){const t=Ut(".music-note");t&&(t.textContent=me(this.lang,"musicNote"))}_updateOrientationNote(){const t=Ut("#orient-note");t&&(t.textContent=me(this.lang,this.orientation==="portrait"?"orientNotePortrait":"orientNoteLandscape"))}_syncSegmented(){fs("#lang-seg button").forEach(t=>{const e=t.dataset.lang===this.lang;t.classList.toggle("active",e),t.setAttribute("aria-pressed",String(e))}),fs("#orient-seg button").forEach(t=>{const e=t.dataset.orient===this.orientation;t.classList.toggle("active",e),t.setAttribute("aria-pressed",String(e))})}_bindEvents(){const t=(e,n)=>{const i=typeof e=="string"?Ut(e):e;i&&i.addEventListener("click",r=>{r.preventDefault(),this.audio?.ui?.(),n(r)})};t("#btn-start",()=>this.callbacks.start?.()),t("#btn-menu-settings",()=>this.openSettings("menu")),t("#btn-menu-gear",()=>this.openSettings("menu")),t("#btn-gear",()=>this.callbacks.pause?.()),t("#btn-settings-close",()=>this._closeSettingsRequest()),t("#btn-resume",()=>this._closeSettingsRequest()),t("#btn-restart",()=>this.callbacks.restart?.()),t("#btn-result-menu",()=>this.callbacks.menu?.()),t("#btn-result-again",()=>this.callbacks.restart?.()),fs("#lang-seg button").forEach(e=>{e.addEventListener("click",()=>{this.audio?.ui?.(),this.setLanguage(e.dataset.lang)})}),fs("#orient-seg button").forEach(e=>{e.addEventListener("click",()=>{this.audio?.ui?.(),this.setOrientation(e.dataset.orient,!0)})}),t("#music-toggle",()=>this.setMusic(!this.musicOn)),this.settingsModal?.addEventListener("pointerdown",e=>{e.target===this.settingsModal&&this._closeSettingsRequest()}),this.resultModal?.addEventListener("pointerdown",e=>{e.target,this.resultModal}),this.shell?.addEventListener("touchmove",e=>{e.target===this.canvas&&e.preventDefault()},{passive:!1}),this.shell?.addEventListener("gesturestart",e=>e.preventDefault()),window.addEventListener("touchstart",()=>{this.shell.classList.add("is-touch"),this._refreshStaticTexts()},{once:!0,passive:!0})}_closeSettingsRequest(){this.settingsMode==="pause"?this.callbacks.resume?.():this.closeSettings()}openSettings(t="menu"){this.settingsMode=t,Ro(this.lang),this._updateSettingsModeText(),this.settingsModal?.classList.remove("hidden"),this.settingsModal?.setAttribute("aria-hidden","false"),this.shell.classList.add("modal-open"),this._syncSegmented(),this._updateMusicUI(),this._refreshStaticTexts()}closeSettings(){this.settingsMode==="pause"&&this.callbacks.resume?.(),this.settingsMode=null,this.settingsModal?.classList.add("hidden"),this.settingsModal?.setAttribute("aria-hidden","true"),this.shell.classList.remove("modal-open")}setPaused(t){t?(this.state==="playing"&&this.setState("paused"),this.settingsMode||this.openSettings("pause")):(this.settingsMode==="pause"&&(this.settingsMode=null,this.settingsModal?.classList.add("hidden"),this.settingsModal?.setAttribute("aria-hidden","true"),this.shell.classList.remove("modal-open")),this.state==="paused"&&this.setState("playing"))}_updateSettingsModeText(){if(!this.settingsMode)return;const t=Ut("#settings-title"),e=Ut(".modal-head-text p"),n=Ut("#btn-resume span");t&&(t.textContent=me(this.lang,this.settingsMode==="pause"?"pauseTitle":"settings")),e&&(e.textContent=me(this.lang,this.settingsMode==="pause"?"pauseSub":"settingsSub")),n&&(n.textContent=me(this.lang,this.settingsMode==="pause"?"resume":"close"))}setState(t){this.state=t,this.shell.dataset.state=t,document.body.dataset.state=t;const e=t!=="menu";this.hud?.setAttribute("aria-hidden",String(!e)),this.startScreen?.setAttribute("aria-hidden",String(e)),this.shell.classList.toggle("in-game",e),this.shell.classList.toggle("in-menu",!e),t==="menu"&&this.shell.classList.remove("is-superrun","is-vibrating","is-timestop","is-casting")}hideModalsForStart(){this._resultToken++,this.resultVisible=!1,this.resultModal?.classList.add("hidden"),this.resultModal?.setAttribute("aria-hidden","true"),this.settingsMode=null,this.settingsModal?.classList.add("hidden"),this.settingsModal?.setAttribute("aria-hidden","true"),this.shell.classList.remove("modal-open"),this.timeStop(!1),this._frameCache={},this.setState("playing")}updateHUD(t){const e=this.lang,n=this._frameCache,i=`${t.kills}/${t.needed}`;if(n.count!==i){n.count=i;const y=Ut("#obj-count");y&&(y.textContent=i),this._pips.forEach((b,v)=>b.classList.toggle("done",v<t.kills))}const r=Math.max(0,Math.ceil(t.timeLeft)),o=`${String(Math.floor(r/60)).padStart(2,"0")}:${String(r%60).padStart(2,"0")}`;if(n.timeTxt!==o){n.timeTxt=o;const y=Ut("#timer-digits");y&&(y.textContent=o)}const a=t.timeLeft<=20,l=t.timeLeft<=10;n.low!==a&&(n.low=a,this.timerCard?.classList.toggle("is-low",a)),n.critical!==l&&(n.critical=l,this.timerCard?.classList.toggle("is-critical",l));const c=ds(t.score);if(n.score!==c){n.score=c;const y=Ut("#score-digits");y&&(y.textContent=c)}const h=t.combo>=2&&t.comboTimer>0&&t.state==="playing";if(n.comboShow!==h&&(n.comboShow=h,this.comboCard?.classList.toggle("show",h)),h){if(n.combo!==t.combo){n.combo=t.combo;const R=Ut("#combo-value");R&&(R.textContent=String(t.combo))}const y=(1+Math.min(t.combo,120)*.02).toFixed(1);if(n.mult!==y){n.mult=y;const R=Ut("#combo-mult");R&&(R.textContent=`x${y}`)}const b=ps(t.comboTimer/2.4),v=Math.round(b*100);if(n.comboFill!==v){n.comboFill=v;const R=Ut("#combo-bar-fill");R&&(R.style.width=`${v}%`)}}this._updateSlot("p1",{cd:t.cooldowns.p1,max:Co.p1,active:t.active.p1}),this._updateSlot("p2",{cd:t.cooldowns.p2,max:Co.p2,active:t.active.p2}),this._updateSlot("p3",{cd:t.cooldowns.p3,max:Co.p3,active:t.active.p3}),this._updateSlot("p4",{cd:t.cooldowns.p4,max:t.active.p4?7:5,active:t.active.p4,showTime:!0}),this._updateSlot("ult",{cd:t.cooldowns.ult,max:t.active.ult&&t.tsActive?10:15,active:t.active.ult&&t.tsActive,casting:t.active.ult&&!t.tsActive,showTime:t.active.ult&&t.tsActive});const u=!!t.phaseActive;if(n.phaseShow!==u&&(n.phaseShow=u,this.phaseBanner?.classList.toggle("show",u),this.shell.classList.toggle("is-vibrating",u)),u){const y=`${Math.max(0,t.phaseTime).toFixed(1)}s`;if(n.phaseTxt!==y){n.phaseTxt=y;const b=Ut("#phase-time");b&&(b.textContent=y)}}const f={Walk:"walk",Jog:"jog",SuperRun:"superRun"}[t.mode],m=!!f&&t.state==="playing";n.locShow!==m&&(n.locShow=m,this.locomotionChip?.classList.toggle("show",m));const _=t.state==="playing"&&t.mode==="SuperRun";if(n.superRun!==_&&(n.superRun=_,this.shell.classList.toggle("is-superrun",_)),m){const y=me(e,f);if(n.modeTxt!==y){n.modeTxt=y;const v=Ut("#locomotion-text");v&&(v.textContent=y)}const b=t.mode==="SuperRun"?"super":t.mode==="Jog"?"jog":"walk";n.locFast!==b&&(n.locFast=b,this.locomotionChip.dataset.mode=b)}const g=Math.max(0,t.tsTime).toFixed(1);n.tsTxt!==g&&(n.tsTxt=g,this.tsCount&&(this.tsCount.textContent=g));const p=ds(t.tsPending);n.pendTxt!==p&&(n.pendTxt=p,this.tsPending&&(this.tsPending.textContent=p))}_updateSlot(t,{cd:e=0,max:n=1,active:i=!1,casting:r=!1,showTime:o=!1}){const a=this.buttons[t];if(!a)return;const l=Math.max(0,e),c=!i&&!r&&l>.05;let h=0;(c||i&&o)&&(h=ps(l/n));const u=`${i?1:0}${c?1:0}${r?1:0}`;a.dataset._state!==u&&(a.dataset._state=u,a.classList.toggle("is-active",i),a.classList.toggle("is-cooling",c),a.classList.toggle("is-ready",!i&&!c&&!r),a.classList.toggle("is-casting",r));const d=h.toFixed(3);a.dataset._ratio!==d&&(a.dataset._ratio=d,a.style.setProperty("--cd",d));const f=i||r?o?yc(l):"":c?yc(l):"";if(a.dataset._label!==f){a.dataset._label=f;const m=a.querySelector(".act-cd");m&&(m.textContent=f)}a.setAttribute("aria-disabled",String(c||r))}_buildTags(){if(this.tagsLayer)for(let t=0;t<8;t++){const e=document.createElement("div");e.className="target-tag",e.innerHTML=`
        <span class="tag-name"></span>
        <div class="tag-bar"><i class="tag-pending"></i><b class="tag-fill"></b></div>
      `,this.tagsLayer.appendChild(e),this._tagEls.push(e),this._tagCache.push({})}}updateTags(t){for(let e=0;e<this._tagEls.length;e++){const n=this._tagEls[e],i=t[e];if(!i){this._tagCache[e].visible!==!1&&(n.classList.remove("visible"),this._tagCache[e].visible=!1);continue}const r=this._tagCache[e];if(r.visible!==!!i.visible&&(r.visible=!!i.visible,n.classList.toggle("visible",!!i.visible)),!i.visible)continue;const o=`${i.x.toFixed(1)},${i.y.toFixed(1)}`;r.pos!==o&&(r.pos=o,n.style.transform=`translate3d(${i.x.toFixed(1)}px, ${i.y.toFixed(1)}px, 0) translate(-50%, -100%)`);const a=!!i.dead||i.state==="recovering";if(r.dead!==a){r.dead=a,n.classList.toggle("dead",a);const h=n.querySelector(".tag-name");h&&(h.textContent=a?me(this.lang,"resetting"):me(this.lang,"targetName"))}const l=Math.round(ps(i.hp/i.maxHp)*100);if(r.hpPct!==l){r.hpPct=l;const h=n.querySelector(".tag-fill");h&&(h.style.width=`${l}%`)}const c=Math.round(ps(i.pending/i.maxHp)*100);if(r.pendPct!==c){r.pendPct=c;const h=n.querySelector(".tag-pending");h&&(h.style.width=`${c}%`),n.classList.toggle("has-pending",c>0)}}}popup(t){if(!this.damageLayer)return;const e=document.createElement("div"),n=t.kind||"dmg";e.className=`popup popup-${n}${t.small?" small":""}${t.big?" big":""}`;let i="";t.key==="dummyDown"?i=`${me(this.lang,"dummyDown")}  +${t.value??0}`:t.key==="releasedTotal"?i=`${me(this.lang,"released")}  +${t.value??0}`:t.key?i=me(this.lang,t.key):i=t.text??"",e.textContent=i;const r=(Math.random()-.5)*30;e.style.left=`${t.x+r}px`,e.style.top=`${t.y}px`,e.style.setProperty("--rot",`${(Math.random()-.5)*8}deg`),this.damageLayer.appendChild(e),this._popupCount++;const o=()=>{e.isConnected&&(e.remove(),this._popupCount--)};for(e.addEventListener("animationend",o,{once:!0}),setTimeout(o,1250);this.damageLayer.children.length>36;)this.damageLayer.firstElementChild?.remove(),this._popupCount=Math.max(0,this._popupCount-1)}toast(t,e="power"){if(!this.toastsLayer)return;const n=e==="timestop"?"#i-clock":e==="phase"?"#i-wave":"#i-tornado",i=document.createElement("div");for(i.className=`toast toast-${e}`,i.innerHTML=`<span class="toast-ico"><svg><use href="${n}"/></svg></span><span class="toast-text"></span>`,i.querySelector(".toast-text").textContent=me(this.lang,t),this.toastsLayer.appendChild(i),this._toasts.push(i);this._toasts.length>3;)this._toasts.shift().remove();requestAnimationFrame(()=>i.classList.add("show")),setTimeout(()=>{i.classList.remove("show"),i.classList.add("hide"),setTimeout(()=>{i.remove();const r=this._toasts.indexOf(i);r>=0&&this._toasts.splice(r,1)},320)},1900)}flash(t="gold"){this.flashEl&&(this.flashEl.dataset.flash=t,this.flashEl.classList.remove("go"),this.flashEl.offsetWidth,this.flashEl.classList.add("go"))}timeStop(t){this.timeStopActive=!!t,this.tsOverlay?.classList.toggle("active",!!t),this.shell.classList.toggle("is-timestop",!!t),t&&(this.uiTick=performance.now())}_buildResultSparks(){const t=Ut(".result-burst");if(t){t.innerHTML="";for(let e=0;e<18;e++){const n=document.createElement("i");n.className="r-spark";const i=360/18*e+e%3*4,r=74+e%5*14;n.style.setProperty("--a",`${i}deg`),n.style.setProperty("--d",`${r}px`),n.style.animationDelay=`${e%6*.08}s`,t.appendChild(n)}}}_refreshResultTexts(){if(!this.resultData)return;const t=this.resultData,e=t.result==="victory",n=Ut("#result-title"),i=Ut("#result-sub");n&&(n.textContent=me(this.lang,e?"victory":"defeat")),i&&(i.textContent=me(this.lang,e?"victorySub":"defeatSub")),this._fillResultStats(t)}_fillResultStats(t){const e=(n,i)=>{const r=Ut(n);r&&(r.textContent=i)};e("#stat-score",ds(t.score)),e("#stat-time",`${Math.max(0,Math.ceil(t.timeLeft))}s`),e("#stat-combo",String(t.bestCombo)),e("#stat-damage",ds(t.totalDamage)),e("#stat-retained",ds(t.retainedTotal)),e("#stat-kills",`${t.kills}/${t.needed}`)}onGameEnd(t){this.resultData=t;const e=t.result==="victory";this.setState(t.result),this.resultVisible=!1;const n=Ut(".result-card"),i=Ut("#result-badge"),r=Ut(".result-kicker");if(n?.classList.toggle("win",e),n?.classList.toggle("lose",!e),i){const a=i.querySelector("use");a&&a.setAttribute("href",e?"#i-trophy":"#i-clock")}r&&(r.textContent=me(this.lang,"trialTag")),this._refreshResultTexts(),this.flash(e?"release":"red"),this._resultToken++;const o=this._resultToken;setTimeout(()=>{o===this._resultToken&&(this.resultVisible=!0,this.resultModal?.classList.remove("hidden"),this.resultModal?.setAttribute("aria-hidden","false"),this.shell.classList.add("result-open"))},420)}finishLoading(){this.loading&&(this.loading.classList.add("done"),setTimeout(()=>{this.loading?.remove()},900))}showLoadError(t){if(!this.loading)return;this.loading.classList.add("error");const e=Ut(".loader-text");e&&(e.textContent=t)}}const yh=document.getElementById("game-canvas"),I_=document.getElementById("joystick-zone"),D_=document.getElementById("joystick-knob"),U_=Array.from(document.querySelectorAll(".act-btn")),Ds=new Ch;let Yt=null,Lo=!1;function N_(s){Yt&&(Yt.setOrientation(s),requestAnimationFrame(()=>Yt.resize()),setTimeout(()=>Yt&&Yt.resize(),360),setTimeout(()=>Yt&&Yt.resize(),720))}const Ae=new P_(Ds,{start:()=>Ea(),restart:()=>Ea(),resume:()=>{Yt&&Yt.state==="paused"&&Yt.resume()},pause:()=>{Yt&&Yt.state==="playing"&&Yt.pause()},menu:()=>Mh(),resize:()=>{Yt&&Yt.resize()},orientation:N_,language:()=>{},music:s=>Ds.setMusic(s)}),zr=new Lh({onPause:()=>Sh(),onOrbit:(s,t)=>{Yt&&Yt.orbitCamera(s,t)},joystickEl:I_,knobEl:D_,canvas:yh,buttons:U_});try{Yt=new vh({canvas:yh,input:zr,audio:Ds,ui:Ae})}catch(s){console.error("Falha ao iniciar o renderizador 3D:",s),Ae.showLoadError("WebGL indisponível neste navegador. Ative a aceleração de hardware ou tente outro navegador.")}if(Yt){Yt.setOrientation(Ae.orientation),Ds.setMusic(Ae.musicOn),zr.setEnabled(!1),Ae._isTouch()&&Ae.shell.classList.add("is-touch"),Ae._refreshStaticTexts(),Ae.setState("menu"),Ae._scheduleResize();const s=performance.now(),t=()=>{if(performance.now()-s<650){requestAnimationFrame(t);return}requestAnimationFrame(()=>{Ae.finishLoading(),Ae._scheduleResize()})};requestAnimationFrame(t)}function Ea(){!Yt||Lo||(Lo=!0,Ae.hideModalsForStart(),Yt.startGame(),Ae.setState("playing"),Lo=!1)}function Mh(){Yt&&(Ae.hideModalsForStart(),Yt.toMenu(),Ae.setState("menu"))}function Sh(){if(Yt&&!Ae.resultVisible){if(Ae.settingsMode){Ae.settingsMode==="pause"?Yt.state==="paused"&&Yt.resume():Ae.closeSettings();return}Yt.state==="playing"?Yt.pause():Yt.state==="paused"&&Yt.resume()}}document.addEventListener("visibilitychange",()=>{document.hidden&&Yt&&Yt.state==="playing"&&Yt.pause()});window.addEventListener("blur",()=>{Yt&&Yt.state==="playing"&&!document.hidden&&zr.clear()});document.addEventListener("contextmenu",s=>{s.target.closest("#shell")&&s.preventDefault()});window.__volt={get game(){return Yt},ui:Ae,audio:Ds,input:zr,startMission:Ea,goToMenu:Mh,handleEscape:Sh};
