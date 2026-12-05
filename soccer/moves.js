/* Touchline Move Studio engine: top-down, step-by-step animations for every drill.
   MV.player(root, move, {onStep, compact}) mounts an animated player. MV.forDrill(drill) picks the animation.
   World: 360×380, player faces up (angle 0). Feet/ball are authored relative to the body: [right, forward, lift/height]. */
(function(){
"use strict";
const W=360,H=380,PI=Math.PI;
const rel=(b,p)=>{const a=b[2],r=p[0],f=p[1];return[b[0]+r*Math.cos(a)+f*Math.sin(a),b[1]+r*Math.sin(a)-f*Math.cos(a),p[2]||0]};
const cp=p=>p?p.slice():null;
function F(b,o={}){return{b:[b[0],b[1],b[2],b[3]||1],L:o.Lw||rel(b,o.L||[-14,0]),R:o.Rw||rel(b,o.R||[14,0]),B:o.Bw?[o.Bw[0],o.Bw[1],o.Bw[2]||0]:rel(b,o.B||[6,30]),
 hl:o.hl||"",s:o.s||0,d:o.d||400,def:cp(o.def),mate:cp(o.mate),kp:cp(o.kp),look:o.look||0}}
const ang=(x0,y0,x1,y1)=>Math.atan2(x1-x0,-(y1-y0));
const last=fr=>fr[fr.length-1];
/* run/dribble from the last frame's body to `to` */
function run(fr,to,n,dur,s,o={}){const L0=last(fr),b0=L0.b,a=o.a??ang(b0[0],b0[1],to[0],to[1]);
 for(let i=1;i<=n;i++){const t=i/n,b=[b0[0]+(to[0]-b0[0])*t,b0[1]+(to[1]-b0[1])*t,a],k=i%2,side=o.shuffle;
  const f=F(b,{L:side?[k?-18:-10,0]:k?[-12,10,1]:[-12,-6],R:side?[k?10:18,0]:k?[12,-6]:[12,10,1],B:[o.bx??4,o.bf??30],hl:o.touch&&!k?(o.foot||"R"):"",s,d:dur,
   def:o.def?o.def(t):L0.def,mate:o.mate?o.mate(t):L0.mate,kp:o.kp?o.kp(t):L0.kp});
  if(o.nb)f.B=L0.B.slice();fr.push(f)}return fr}
const keep=(fr,o={})=>{const L0=last(fr),f=JSON.parse(JSON.stringify(L0));Object.assign(f,{d:o.d||300,s:o.s??L0.s,hl:o.hl||""});if(o.Bw)f.B=[o.Bw[0],o.Bw[1],o.Bw[2]||0];if(o.def)f.def=o.def;if(o.mate)f.mate=o.mate;if(o.kp)f.kp=o.kp;if(o.b){const b=[...o.b,o.b[3]||1];f.b=b}fr.push(f);return fr};
const D0=[180,96];
/* ========================= AUTHORED MOVES ========================= */
const A={};
function dribbleIn(def,to=[180,222]){const fr=[F([180,360,0],{s:0,d:500,def:def?D0:null})];return run(fr,to,6,230,0,{touch:1,def:def?()=>D0:null})}
function explode(fr,to,s,defAt){return run(fr,to,6,200,s,{touch:1,bf:26,def:defAt?()=>defAt:null})}
const tip3=(...t)=>t;
/* ball mastery */
{const b=[180,250,0];
 A.toetaps={zoom:2.6,n:"Toe Taps",why:"Quick feet and soft touch: the base of all dribbling.",steps:["Stand behind the ball, on your tiptoes, knees soft.","Tap the TOP of the ball with the bottom of your RIGHT toes.","Put it down, then tap with your LEFT toes.","Keep swapping fast, like running on the spot. The ball stays still."],tips:tip3("Light taps: the ball shouldn't roll.","Arms help your balance.","Try 30 seconds without stopping."),
  fr:[F(b,{B:[0,36],s:0,d:500}),F(b,{B:[0,36],R:[4,32,1],hl:"R",s:1,d:350}),F(b,{B:[0,36],s:1,d:300}),F(b,{B:[0,36],L:[-4,32,1],hl:"L",s:2,d:350}),F(b,{B:[0,36],s:2,d:300}),F(b,{B:[0,36],R:[4,32,1],hl:"R",s:3,d:220}),F(b,{B:[0,36],s:3,d:200}),F(b,{B:[0,36],L:[-4,32,1],hl:"L",s:3,d:220}),F(b,{B:[0,36],s:3,d:200})]};
 A.solerolls={zoom:2.6,n:"Sole Rolls",why:"Move the ball sideways with the bottom of your foot.",steps:["Put the bottom of your RIGHT foot on top of the ball.","Roll the ball across in front of you to the LEFT, foot staying on it.","Your LEFT foot takes over on top of the ball.","LEFT foot rolls it back to the right. Keep going side to side."],tips:tip3("Hop lightly on your standing foot.","The ball always has a foot on it.","Start slow, then faster."),
  fr:[F(b,{B:[16,28],R:[16,28,1],s:0,d:600}),F(b,{B:[-16,28],R:[-16,28,1],hl:"R",s:1,d:800}),F(b,{B:[-16,28],L:[-16,28,1],s:2,d:400}),F(b,{B:[16,28],L:[16,28,1],hl:"L",s:3,d:800}),F(b,{B:[16,28],R:[16,28,1],s:3,d:400})]};
 A.insideout={zoom:2.6,n:"Inside-Inside (Bells)",why:"Super-fast little touches between your feet.",steps:["Ball between your feet, feet wide apart.","Tap it with the INSIDE of your RIGHT foot to your left foot.","The INSIDE of your LEFT foot taps it straight back.","Keep it going: tap-tap-tap, hopping lightly."],tips:tip3("Tiny touches: the ball moves only a little.","Try not to look down after a while.","Stay on your toes."),
  fr:[F(b,{L:[-24,0],R:[24,0],B:[8,12],s:0,d:600}),F(b,{L:[-24,0],R:[17,6,1],B:[8,12],hl:"R",s:1,d:260}),F(b,{L:[-24,0],R:[24,0],B:[-8,12],s:1,d:320}),F(b,{L:[-17,6,1],R:[24,0],B:[-8,12],hl:"L",s:2,d:260}),F(b,{L:[-24,0],R:[24,0],B:[8,12],s:2,d:320}),F(b,{L:[-24,0],R:[17,6,1],B:[8,12],hl:"R",s:3,d:180}),F(b,{L:[-24,0],R:[24,0],B:[-8,12],s:3,d:220}),F(b,{L:[-17,6,1],R:[24,0],B:[-8,12],hl:"L",s:3,d:180}),F(b,{L:[-24,0],R:[24,0],B:[8,12],s:3,d:220})]};
 A.vpull={zoom:2.6,n:"V-Pull Back",why:"Pull the ball back and away: the start of many turns.",steps:["Bottom of your RIGHT foot on top of the ball.","PULL the ball back toward you with your sole.","Quickly push it forward-left with the INSIDE of the same foot (that's the V).","Now do the same with your LEFT foot."],tips:tip3("Pull, then push in one smooth move.","Watch the V shape on the dotted line.","10 each foot."),
  fr:[F(b,{B:[14,44],R:[14,44,1],s:0,d:600}),F(b,{B:[14,14],R:[14,12,1],hl:"R",s:1,d:600}),F(b,{B:[14,14],R:[22,14,1],s:2,d:250}),F(b,{B:[-22,50],R:[-6,32,1],hl:"R",s:2,d:600}),F(b,{B:[-22,50],L:[-22,50,1],s:3,d:400}),F(b,{B:[-22,14],L:[-22,12,1],hl:"L",s:3,d:600}),F(b,{B:[-22,14],L:[-30,14,1],s:3,d:250}),F(b,{B:[14,44],L:[0,32,1],hl:"L",s:3,d:600}),F(b,{B:[14,44],R:[14,44,1],s:0,d:400})]};}
/* dribbling */
{const fr=[],cones=[];for(let i=0;i<6;i++)cones.push([180,320-i*48]);const N=60;let px=180,py=356;
 for(let i=0;i<=N;i++){const t=i/N,y=356-t*300,x=180+30*Math.sin(t*PI*6),a=ang(px,py,x,y)||0,k=i%2,dx=x-px;px=x;py=y;fr.push(F([x,y,a],{L:k?[-11,9,1]:[-11,-6],R:k?[11,-6]:[11,9,1],B:[0,24],hl:i%3===0?(dx<0?"R":"L"):"",s:t<.05?0:dx<0?1:2,d:i?140:600}))}
 keep(fr,{s:3,d:700});
 A.slalom={zoom:1,cones,n:"Cone Slalom",why:"Close control at speed, using both feet.",steps:["Line up 6 cones, one big step apart. Ball close to your feet.","Going LEFT round a cone: outside of the RIGHT foot (or inside of the left).","Going RIGHT: outside of the LEFT foot (or inside of the right).","Touch the ball every step. Time yourself and beat it."],tips:tip3("Ball no more than one step away.","Look up between touches.","Slow and perfect first, then faster."),fr}}
/* turns */
{const fr=dribbleIn(0,[180,250]),b=[180,250,0];
 fr.push(F(b,{R:[14,-16,1],L:[-14,6],s:1,d:420}),F(b,{R:[12,22,1],L:[-14,6],s:1,d:300}),F(b,{R:[8,44,1],L:[-14,8],s:2,d:350}),F(b,{R:[-6,8,1],L:[-14,8],B:[-22,-26],hl:"R",s:3,d:550}));
 const Bw=last(fr).B,b2=[174,254,PI+.35];fr.push(F(b2,{Bw,s:4,d:500}),F(b2,{B:[4,22],s:4,d:300}));run(fr,[130,350],5,220,4,{touch:1,bf:24});
 A.cruyff={n:"Cruyff Turn",why:"Fake a pass or shot, then go the other way.",steps:["Dribble forward with the ball in front of your right foot.","FAKE: swing your right leg back as if to kick it.","Instead of kicking, put your right foot IN FRONT of the ball.","With the INSIDE of that foot, push the ball BEHIND your standing (left) leg.","Turn your body and run away the other way."],tips:tip3("The fake must look real: big swing, eyes up.","Don't push the ball too far behind you.","Walk it, then jog, then full speed."),fr}}
{const fr=dribbleIn(0,[180,240]),b=[180,240,0];
 fr.push(F(b,{R:[6,30,1],s:1,d:350}),F(b,{R:[8,-4,1],B:[8,-18],hl:"R",s:2,d:550}));const Bw=last(fr).B,b2=[180,240,PI];
 fr.push(F(b2,{Bw,s:3,d:500}),F(b2,{B:[0,22],s:3,d:300}));run(fr,[180,350],5,220,4,{touch:1,bf:24});
 A.dragback={n:"Drag-Back",why:"Stop and go back when a defender blocks the way.",steps:["Dribble forward.","Put the BOTTOM of your foot on top of the ball.","PULL the ball straight back past you.","Spin your body round to face the other way.","Take the ball away with your next touch."],tips:tip3("Pull firmly so the ball rolls past your standing foot.","Turn fast, low and close to the ball.","Practise with both feet."),fr}}
{const fr=dribbleIn(0,[180,240]),b=[180,240,0];
 fr.push(F(b,{R:[18,46,1],s:1,d:400}),F(b,{R:[26,22,1],B:[36,10],hl:"R",s:2,d:500}));const Bw=last(fr).B,b2=[190,244,1.75];
 fr.push(F(b2,{Bw,s:3,d:450}),F(b2,{B:[2,22],s:3,d:300}));run(fr,[320,270],5,220,3,{touch:1,bf:24});
 A.hook={n:"Outside Hook",why:"A sharp turn using the outside of your foot.",steps:["Dribble forward, ball on your right foot.","Reach your right foot PAST the ball.","Hook it back and to the right with the OUTSIDE of your foot.","Turn with the ball and dribble away."],tips:tip3("Bend your knees: get low to turn quickly.","The hook is a C-shape around the ball."),fr}}
{const fr=dribbleIn(0,[180,240]),b=[180,240,0];
 fr.push(F(b,{R:[-2,46,1],s:1,d:400}),F(b,{R:[-10,24,1],B:[-30,12],hl:"R",s:2,d:500}));const Bw=last(fr).B,b2=[172,244,-1.75];
 fr.push(F(b2,{Bw,s:3,d:450}),F(b2,{B:[2,22],s:3,d:300}));run(fr,[40,270],5,220,3,{touch:1,bf:24});
 A.innerhook={n:"Inside Hook Turn",why:"Turn back across your body with the inside of your foot.",steps:["Dribble forward, ball on your right foot.","Reach your right foot round the FAR side of the ball.","Hook it back and to the LEFT with the INSIDE of your foot.","Turn with it and go."],tips:tip3("Get low as you turn.","Shield the ball with your body as you spin."),fr}}
{const fr=dribbleIn(0,[180,240]),b=[180,240,0];
 fr.push(F(b,{R:[14,36,1],s:1,d:300}),F(b,{R:[0,30,1],B:[-34,26],hl:"R",s:2,d:300}));const Bw=last(fr).B,b2=[176,236,-1.5];
 fr.push(F(b2,{Bw,s:3,d:300}),F(b2,{B:[2,22],s:3,d:200}));run(fr,[40,236],5,180,3,{touch:1,bf:24});
 A.insidecut={n:"Inside Cut (Chop Inside)",why:"A sudden change of direction at speed.",steps:["Dribble forward at speed.","Step slightly past the ball with your right foot.","CUT the ball sharply left with the INSIDE of your right foot.","Burst away in the new direction."],tips:tip3("The cut is sharp: almost a right angle.","Speed up straight after the cut."),fr}}
{const fr=dribbleIn(0,[180,240]),b=[180,240,0];
 fr.push(F(b,{L:[-16,24],R:[24,40,1],s:1,d:350}),F(b,{L:[-16,24],R:[-6,14,1],B:[-34,4],hl:"R",s:2,d:450}));const Bw=last(fr).B,b2=[172,236,-1.9];
 fr.push(F(b2,{Bw,s:3,d:400}),F(b2,{B:[2,22],s:3,d:250}));run(fr,[40,300],5,200,3,{touch:1,bf:24});
 A.chop={n:"Chop (Behind the Leg)",why:"Chop the ball behind your standing leg to change direction.",steps:["Dribble forward and plant your LEFT foot beside the ball.","Swing your RIGHT foot round in front of the ball.","Chop the ball BEHIND your standing leg with the inside of your right foot.","Turn and accelerate the new way."],tips:tip3("Plant foot firm and close to the ball.","Small, sharp chop: don't kick it far."),fr}}
{const fr=dribbleIn(0,[180,240]),b=[180,240,0];
 fr.push(F(b,{R:[6,30,1],s:1,d:350}),F(b,{R:[6,40,1],L:[-14,30,1],s:2,d:400}));const b2=[180,214,0];fr.push(F(b2,{R:[8,-8],L:[-14,4],Bw:last(fr).B,s:2,d:300}));const b3=[180,214,PI];
 fr.push(F(b3,{Bw:last(fr).B,s:3,d:450}),F(b3,{B:[0,22],s:3,d:250}));run(fr,[180,350],5,220,3,{touch:1,bf:24});
 A.stopturn={n:"Stop Turn (Step-on)",why:"Stop the ball dead and step past it to turn.",steps:["Dribble forward.","Stop the ball dead with the SOLE of your right foot.","Step past the ball with both feet so it's behind you.","Turn round and take the ball the other way."],tips:tip3("Stop it completely: the ball shouldn't move.","Turn tight, close to the ball."),fr}}
/* 1v1 moves */
const lean=t=>[180+26*t,96+22*t],leanL=t=>[180-26*t,96+22*t];
{const fr=dribbleIn(1),b=[180,222,0];
 fr.push(F(b,{R:[-6,22,1],s:1,d:300,def:D0}),F(b,{R:[-4,46,1],s:1,d:250,def:D0}),F(b,{R:[16,50,1],s:1,d:250,def:D0}),F(b,{R:[28,30,1],s:1,d:250,def:D0}));
 const Bw=last(fr).B;fr.push(F([190,222,.15],{R:[22,4],L:[-12,2],Bw,s:2,d:450,def:lean(1)}));
 fr.push(F([190,222,0],{L:[2,30,1],Bw,s:3,d:250,def:lean(1)}),F([190,222,0],{L:[-14,40,1],B:[-46,64],hl:"L",s:3,d:450,def:lean(1)}));
 fr.push(F([170,214,-.6],{Bw:last(fr).B,s:4,d:250,def:lean(1)}));explode(fr,[110,80],4,lean(1));
 A.stepover={n:"Step-Over",why:"Fake one way, go the other. The classic 1v1 move.",steps:["Dribble at the defender, not too fast.","Swing your RIGHT foot round the FRONT of the ball, left to right, without touching it.","Land it and LEAN your body right. The defender follows the fake.","Push the ball LEFT with the OUTSIDE of your LEFT foot.","EXPLODE away past the defender."],tips:tip3("Lean your shoulders: that's what sells it.","The burst of speed afterwards matters most.","Cone first, then a friend."),fr}}
{const fr=dribbleIn(1),b=[180,222,0];
 fr.push(F(b,{R:[-6,22,1],s:1,d:260,def:D0}),F(b,{R:[-4,46,1],s:1,d:220,def:D0}),F(b,{R:[16,50,1],s:1,d:220,def:D0}),F(b,{R:[26,26],s:1,d:220,def:lean(.6)}),
  F(b,{R:[26,26],L:[18,22,1],s:2,d:220,def:lean(.6)}),F(b,{R:[26,26],L:[12,48,1],s:2,d:220,def:lean(.3)}),F(b,{R:[26,26],L:[-8,50,1],s:2,d:220,def:leanL(.3)}),F([172,222,0],{R:[30,26],L:[-14,26],Bw:last(fr).B,s:2,d:260,def:leanL(.8)}));
 fr.push(F([172,222,0],{R:[14,28,1],Bw:last(fr).B,s:3,d:220,def:leanL(1)}),F([172,222,0],{R:[26,40,1],B:[56,64],hl:"R",s:3,d:420,def:leanL(1)}));
 fr.push(F([196,214,.6],{Bw:last(fr).B,s:4,d:250,def:leanL(1)}));explode(fr,[256,80],4,leanL(1));
 A.doublestep={n:"Double Step-Over",why:"Two fakes in a row: right foot, then left foot. Then go.",steps:["Dribble at the defender.","Step-over with your RIGHT foot (round the front of the ball, no touch).","Straight away, step-over with your LEFT foot the other way.","Push the ball RIGHT with the outside of your right foot.","Explode past."],tips:tip3("Keep the ball still between the step-overs.","Lean with each fake."),fr}}
{const fr=dribbleIn(1),b=[180,222,0];
 fr.push(F(b,{R:[22,20,1],s:1,d:300,def:D0}),F(b,{R:[22,46,1],s:1,d:250,def:D0}),F(b,{R:[2,52,1],s:1,d:250,def:D0}),F(b,{R:[-12,32,1],s:1,d:250,def:D0}));
 const Bw=last(fr).B;fr.push(F([172,222,-.15],{R:[-6,8],L:[-24,0],Bw,s:2,d:450,def:leanL(1)}));
 fr.push(F([172,222,0],{R:[4,28,1],L:[-14,0],Bw,s:3,d:250,def:leanL(1)}),F([172,222,0],{R:[22,40,1],B:[52,64],hl:"R",s:3,d:450,def:leanL(1)}));
 fr.push(F([196,214,.6],{Bw:last(fr).B,s:4,d:250,def:leanL(1)}));explode(fr,[256,80],4,leanL(1));
 A.scissors={n:"Scissors",why:"Like the step-over, but your foot circles the other way.",steps:["Dribble at the defender.","Swing your RIGHT foot round the FRONT of the ball, right to left, without touching it.","Land it on the LEFT of the ball and lean left. The defender follows.","Push the ball RIGHT with the OUTSIDE of your RIGHT foot.","Burst away past the defender."],tips:tip3("Step-over = foot circles outward. Scissors = foot circles inward.","Sell it with your shoulders.","Try two in a row."),fr}}
{const fr=dribbleIn(1),b=[180,222,0];
 fr.push(F(b,{L:[-30,18],R:[14,0],s:1,d:420,def:leanL(1)}),F([174,222,-.25],{L:[-30,18],R:[10,4],s:1,d:200,def:leanL(1)}));
 fr.push(F([180,222,0],{L:[-14,4],R:[12,26,1],s:2,d:250,def:leanL(1)}),F([180,222,0],{R:[24,40,1],B:[52,66],hl:"R",s:2,d:420,def:leanL(1)}));
 fr.push(F([196,214,.6],{Bw:last(fr).B,s:3,d:250,def:leanL(1)}));explode(fr,[256,80],3,leanL(1));
 A.bodyfeint={n:"Body Feint (Shoulder Drop)",why:"Fake with your body. The ball doesn't even move.",steps:["Dribble at the defender.","Drop your shoulder and step your LEFT foot out to the left. Don't touch the ball.","The defender leans left: push the ball RIGHT with the outside of your right foot.","Accelerate past."],tips:tip3("Big, believable step and shoulder drop.","It's the simplest fake, and it works at every level."),fr}}
{const fr=dribbleIn(1),b=[180,222,0];
 fr.push(F(b,{R:[0,30,1],s:1,d:250,def:D0}),F(b,{R:[12,32,1],B:[22,34],hl:"R",s:1,d:200,def:lean(.6)}),F(b,{R:[28,34,1],B:[22,34],s:2,d:120,def:lean(1)}),F(b,{R:[4,40,1],B:[-40,70],hl:"R",s:2,d:360,def:lean(1)}));
 fr.push(F([172,214,-.6],{Bw:last(fr).B,s:3,d:250,def:lean(1)}));explode(fr,[110,80],3,lean(1));
 A.elastico={n:"Elastico (Flip-Flap)",why:"Push out, then snap back in, in one quick motion.",steps:["Dribble at the defender.","Push the ball OUTWARD (right) with the OUTSIDE of your right foot.","Without lifting your foot, snap it round and pull the ball back IN with the INSIDE.","Go past on the other side."],tips:tip3("The ball must stay glued to your foot.","Practise slowly: out-in, out-in."),fr}}
{const fr=dribbleIn(1,[180,224]),b=[180,224,0],def2=[178,150];
 fr.push(F(b,{B:[10,28],s:1,d:400,def:def2}),F(b,{R:[18,28,1],B:[10,28],s:1,d:150,def:def2}),F(b,{R:[18,28,1],B:[-14,28],hl:"R",s:1,d:220,def:[190,158]}),
  F(b,{L:[-24,26,1],B:[-14,28],s:2,d:120,def:[190,158]}),F(b,{L:[-26,40,1],B:[-36,80],hl:"L",s:2,d:300,def:[190,160]}));
 fr.push(F([168,210,-.35],{Bw:last(fr).B,s:3,d:250,def:[190,160]}));explode(fr,[130,70],3,[190,160]);
 A.croqueta={n:"Croqueta",why:"Slide the ball across, foot to foot, just as the defender lunges.",steps:["Dribble at the defender and wait for them to reach in.","Tap the ball across with the INSIDE of your RIGHT foot…","…and straight away push it forward with the INSIDE of your LEFT foot: tap-tap!","Run past the defender."],tips:tip3("Do it when the defender lunges, not before.","It's Inside-Inside, but moving forward.","Two quick touches, very close together."),fr}}
{const fr=dribbleIn(1,[180,224]),b=[180,224,0];
 fr.push(F(b,{R:[16,28,1],B:[16,28],s:1,d:300,def:[180,150]}),F(b,{R:[-18,28,1],B:[-18,28],hl:"R",s:1,d:500,def:[186,152]}),F(b,{L:[-18,30,1],R:[10,4],B:[-18,28],s:2,d:200,def:[192,154]}),F(b,{L:[-26,44,1],B:[-40,80],hl:"L",s:2,d:350,def:[196,156]}));
 fr.push(F([170,212,-.4],{Bw:last(fr).B,s:3,d:250,def:[196,156]}));explode(fr,[120,70],3,[196,156]);
 A.ballroll={n:"Sole Roll Across",why:"Roll the ball across the defender, then go.",steps:["Dribble at the defender.","Roll the ball across your body with the SOLE of your right foot.","Push it forward with your LEFT foot.","Accelerate away."],tips:tip3("Keep the ball moving, sideways then forward.","Look at the space you're going into."),fr}}
{const fr=dribbleIn(1,[180,230]),b=[180,230,0];
 fr.push(F(b,{R:[12,24,1],s:1,d:400,def:[180,140]}),F(b,{L:[-16,24],R:[14,-14,1],s:1,d:350,def:[180,150]}),F(b,{L:[-16,24],R:[10,34,1],s:2,d:220,def:[186,162]}),F(b,{L:[-16,24],R:[0,30,1],B:[-30,34],hl:"R",s:3,d:300,def:[200,168]}));
 fr.push(F([168,222,-.5],{Bw:last(fr).B,s:4,d:250,def:[200,168]}));explode(fr,[100,80],4,[200,168]);
 A.feintshot={n:"Fake Shot",why:"Pretend to shoot. The defender blocks, you cut past.",steps:["Dribble toward goal with a defender in front.","Big shooting wind-up with your right leg.","Swing it down… but STOP just above the ball.","The defender jumps to block: cut the ball inside with the inside of your foot.","Go past and shoot for real."],tips:tip3("Make the wind-up look exactly like a real shot.","Eyes on goal sell the fake."),fr}}
{const fr=dribbleIn(1,[180,230]),b=[180,230,0];const dlegs=[180,150,1];
 fr.push(F(b,{s:1,d:500,def:dlegs}),F(b,{R:[4,28,1],B:[0,24],s:1,d:200,def:dlegs}),F(b,{R:[4,30,1],B:[0,108],hl:"R",s:2,d:500,def:dlegs}));
 const Bw=last(fr).B;run(fr,[226,172],3,180,3,{nb:1,def:()=>dlegs});run(fr,[210,110],3,180,3,{nb:1,def:()=>dlegs});
 const b2=last(fr).b;fr.push(F([b2[0],b2[1],-.6],{Bw,s:4,d:250,def:dlegs}));run(fr,[170,40],4,200,4,{touch:1,bf:24,def:()=>dlegs});
 A.nutmeg={n:"Nutmeg",why:"Play the ball through the defender's legs and run round them.",steps:["Dribble at a defender who's standing with legs apart.","Wait for their legs to open wide.","Poke the ball BETWEEN their legs with the inside or toe.","Run AROUND the defender (not through!).","Collect the ball behind them."],tips:tip3("Best when the defender stretches for the ball.","Run round them fast: don't bump into them."),fr}}
{const b=[180,240,0],fr=[],dp=t=>{const a=-2.2+t*2.4;return[180+80*Math.sin(a),240-80*Math.cos(a)]};
 for(let i=0;i<=10;i++){const t=i/10,d=dp(t),fa=ang(d[0],d[1],180,240);fr.push(F([180,240,fa],{B:[14,14],R:[14,14,1],L:[-14,-2],hl:i%3?"":"R",s:t<.15?0:t<.4?1:t<.7?2:3,d:i?280:600,def:d}))}
 keep(fr,{s:3,d:600});
 A.shield={zoom:1.9,n:"Shielding",why:"Keep the ball by putting your body between it and the defender.",steps:["See the defender coming.","Turn side-on: your body between the defender and the ball.","Ball on your FAR foot, sole on top, knees bent.","Keep turning as they move round: always keep your back to them."],tips:tip3("Arm out for balance, but don't push.","Low and wide: strong base."),fr}}
{const fr=dribbleIn(1,[180,234]),b=[180,234,0],D1=[180,150];
 fr.push(F(b,{B:[0,10],L:[-8,8],R:[10,-4],s:1,d:500,def:D1}),F(b,{B:[-4,-6],R:[-2,-2,1],L:[-8,6],hl:"R",s:1,d:350,def:D1}),F(b,{B:[-4,-6],L:[-8,6,1],R:[10,0],hl:"L",s:2,d:200,def:D1}),
  F(b,{B:[0,60,46],s:3,d:450,def:D1}),F(b,{B:[0,110,30],s:3,d:400,def:[176,152]}),F(b,{B:[0,150,0],s:3,d:350,def:[176,152]}));
 const Bw=last(fr).B;run(fr,[208,170],3,180,4,{nb:1,def:()=>[176,152]});run(fr,[184,96],3,180,4,{nb:1,def:()=>[176,152]});keep(fr,{Bw,s:4,d:200});
 A.rainbow={zoom:1.6,n:"Rainbow Flick",why:"Flick the ball up over your head and over the defender.",steps:["Dribble forward, ball between your feet.","Roll the ball up the back of your LEFT heel with the sole of your RIGHT foot.","Flick your LEFT heel up hard.","The ball loops over your head and the defender (the bigger it looks, the higher it is).","Run round and collect it."],tips:tip3("Practise standing still first.","Lean forward as you flick."),fr}}
{const fr=dribbleIn(1,[180,224]),b=[180,224,0],D1=[180,160];
 fr.push(F(b,{R:[6,30,1],s:1,d:400,def:D1}),F(b,{R:[6,34,1],B:[6,40,8],hl:"R",s:2,d:200,def:D1}),F(b,{B:[6,80,44],s:2,d:400,def:D1}),F(b,{B:[6,120,10],s:3,d:400,def:D1}));
 const Bw=last(fr).B;run(fr,[214,180],3,180,3,{nb:1,def:()=>D1});run(fr,[192,112],3,180,3,{nb:1,def:()=>D1});keep(fr,{Bw:[...Bw.slice(0,2),0],s:3,d:200});
 A.sombrero={zoom:1.6,n:"Sombrero Flick",why:"Scoop the ball up over the defender's head.",steps:["Dribble at the defender.","Get your toes UNDER the ball.","Scoop it up and over the defender's head (bigger ball = higher).","Run round and collect it."],tips:tip3("Gentle scoop: height, not power.","Best when the defender rushes at you."),fr}}
{const D1=[180,150],fr=dribbleIn(1,[180,236]),b=[180,236,0];
 fr.push(F(b,{R:[6,30,1],s:1,d:300,def:D1}),F([178,224,-1.57],{Rw:last(fr).B,Bw:last(fr).B,s:1,d:350,def:[180,156]}),F([170,214,-3.14],{Lw:[172,196],Bw:[172,196],hl:"L",s:2,d:350,def:[182,160]}),
  F([158,222,-4.71],{Lw:[150,200],Bw:[150,200],hl:"L",s:3,d:350,def:[182,160]}),F([150,236,-6.28],{B:[2,30],s:3,d:300,def:[182,160]}));explode(fr,[110,80],4,[182,160]);
 A.roulette={n:"Roulette (360 Spin)",why:"Spin round the defender, keeping the ball with you.",steps:["Dribble at the defender.","Put your RIGHT sole on the ball and drag it back as you start to spin.","Keep spinning: your back is to the defender, LEFT sole takes over.","Finish the 360° spin with the ball moved sideways.","Accelerate past."],tips:tip3("Stay close to the ball the whole spin.","Spin away from the defender's tackling foot."),fr}}
/* map drill ids to authored moves */
const ALIAS={toetaps:"toetaps",solerolls:"solerolls",insideout:"insideout",vpull:"vpull",cones_slalom:"slalom",turns:"cruyff",fake:"stepover",stepover:"stepover",scissors:"scissors",bodyfeint:"bodyfeint",dragback:"dragback",cruyff:"cruyff",outsidecut:"hook",insidecut:"insidecut",chop:"chop",croqueta:"croqueta",roulette:"roulette",mcgeady:"roulette",elastico:"elastico",rainbow:"rainbow",nutmeg:"nutmeg",ballroll:"ballroll",stepoverstop:"doublestep",sombrero:"sombrero",feintshot:"feintshot",turninside:"innerhook",stopturn:"stopturn",shield:"shield"};
/* ========================= TEMPLATES (use the drill's own steps) ========================= */
function cyc(base,n){const out=[];for(let k=0;k<n;k++)base.forEach((f,j)=>{const c=JSON.parse(JSON.stringify(f));c.s=k;out.push(c)});return out}
function tPass(d){const id=d.id,b=[180,262,0],partner=d.eq.includes("partner"),fr=[];let tgt=[180,118],h=0,mate=partner?[180,100]:null,m={};
 if(id==="longball"){tgt=[180,40];h=60;mate=[180,24];m.zoom=1.1}
 if(id==="outsidepass")tgt=[236,118];
 if(id==="through"){mate=[120,130];tgt=[230,70]}
 const outside=id==="outsidepass";
 fr.push(F(b,{d:500,mate}),F(b,{L:[-16,22],R:outside?[2,-10,1]:[16,-12,1],d:350,mate}),F(b,{L:[-16,22],R:outside?[0,30,1]:[8,30,1],hl:"R",d:200,mate}));
 if(h)fr.push(F(b,{Bw:[180,150,h],d:500,mate}));
 if(id==="through"){fr.push(F(b,{Bw:[205,100],d:400,mate:[200,100]}),F(b,{Bw:tgt,d:300,mate:[226,82]}),F(b,{Bw:[226,52],d:300,mate:[226,62]}))}
 else{fr.push(F(b,{Bw:[tgt[0],tgt[1]+(partner?20:12)],d:h?500:450,mate}));
  if(id==="onetouch"){fr.push(F(b,{L:[-16,22],R:[8,26,1],B:[6,28],hl:"R",d:450,mate}),F(b,{Bw:[180,130],d:400,mate}),F(b,{B:[6,30],d:450,mate}))}
  else{if(h)fr.push(F(b,{Bw:[180,150,h],d:500,mate}));fr.push(F(b,{R:[8,40,1],B:[6,40],d:450,mate}),F(b,{R:[8,30,1],B:[6,30],hl:"R",d:250,mate}))}}
 return Object.assign(m,{wall:partner||id==="longball"||id==="through"?null:tgt[1],fr})}
function tTouch(d){const id=d.id,b=[180,262,0],fr=[],m={wall:100};
 if(id==="aerial"){m.wall=null;fr.push(F(b,{Bw:[180,120,70],d:500,mate:[180,100]}),F(b,{Bw:[184,200,50],d:400,mate:[180,100]}),F(b,{R:[6,26,1],Bw:[186,226,14],hl:"R",d:300,mate:[180,100]}),F(b,{B:[6,30],d:300,mate:[180,100]}));return Object.assign(m,{fr})}
 const scan=id==="scan"||id==="gameiq";
 fr.push(F(b,{Bw:[180,118],d:400}));if(scan){fr.push(F([180,262,-.9],{Bw:[180,118],d:300,look:1}),F([180,262,.9],{Bw:[180,150],d:400,look:1}),F(b,{Bw:[182,190],d:300}))}else fr.push(F(b,{Bw:[182,180],d:500}));
 const open=id==="halfspin"||id==="receiveturn";const b1=open?[180,262,.6]:b;
 fr.push(F(b1,{R:[8,40,1],Bw:[184,222],d:300}),F(b1,{R:[8,28,1],B:[6,28],hl:"R",d:250}));
 if(open){const b2=[180,262,PI];fr.push(F(b2,{Bw:last(fr).B,d:350}),F(b2,{B:[4,30],hl:"R",d:250}));run(fr,[180,340],3,220,0,{touch:1})}
 return Object.assign(m,{cones:scan?[[120,200],[240,200]]:null,fr})}
function tShoot(d){const id=d.id,fr=[];let b=[180,240,0],m={goal:40,zoom:1.15},kp=[180,54],tgt=[214,46,4],foot="R";
 if(id==="penalty"){b=[180,150,0];m.spot=[186,122]}
 if(id==="wallshot"){m.goal=null;m.wall=90;kp=null;tgt=[214,100]}
 if(id==="weakfoot")foot="L";
 if(id==="chip"){kp=[180,120];tgt=[186,46,0]}
 const kick=(o={})=>{const sw=foot==="R"?{L:[-16,24],R:[14,-14,1]}:{R:[16,24],L:[-14,-14,1]},hit=foot==="R"?{L:[-16,24],R:[8,30,1],hl:"R"}:{R:[16,24],L:[4,30,1],hl:"L"};
  fr.push(F(o.b||b,{...sw,B:o.B,Bw:o.Bw,d:350,kp:kp}),F(o.b||b,{...hit,B:o.B,Bw:o.Bw,d:180,kp:kp}))};
 if(id==="onevone"){fr.push(F([180,330,0],{d:500,kp:[180,54]}));run(fr,[180,200],5,240,0,{touch:1,kp:t=>[180,54+80*t]});run(fr,[210,168],2,220,0,{touch:1,kp:()=>[176,140]});run(fr,[200,110],3,220,0,{touch:1,kp:()=>[170,146]});fr.push(F(last(fr).b,{R:[8,30,1],hl:"R",Bw:[196,70],d:300,kp:[170,146]}),F(last(fr).b,{Bw:[188,40],d:300,kp:[170,146]}));return Object.assign(m,{fr})}
 const B0=id==="volley"||id==="bicycle"?[200,206,28]:id==="header"?[180,206,40]:id==="firsttime"?[186,210]:null,mate=B0?[300,150]:null;
 fr.push(F(b,{d:500,kp,mate,...(B0?{Bw:[300,170,B0[2]?30:0]}:{})}));
 if(B0){fr.push(F(b,{Bw:B0,d:550,kp,mate}))}
 if(id==="header"){fr.push(F([180,226,0,1.22],{Bw:[180,210,40],d:250,kp,mate}),F([180,232,0,1],{Bw:[150,48,6],d:450,kp:[170,54],mate}));return Object.assign(m,{fr})}
 if(id==="freekick"){m.wallMen=[[160,150],[178,150],[196,150]];tgt=[150,44,4]}
 if(id==="rebound")tgt=[184,58];
 kick(B0?{Bw:B0}:{});
 const curve=id==="finesse"||id==="freekick"?-28:id==="trivela"?30:0;
 if(id==="chip")fr.push(F(b,{L:[-16,24],Bw:[183,130,50],d:500,kp}));
 else if(curve)fr.push(F(b,{L:[-16,24],Bw:[(b[0]+tgt[0])/2-curve,(b[1]+tgt[1])/2,id==="freekick"?30:6],d:400,kp}));
 const kdive=[tgt[0]>180?188:172,54];
 fr.push(F(b,{L:[-16,24],Bw:tgt,d:id==="power"||id==="driven"||id==="knuckle"?280:400,kp:id==="rebound"?[184,54]:kdive}));
 if(id==="rebound"){fr.push(F(b,{Bw:[200,140],d:400,kp:[184,54]}));run(fr,[196,164],3,200,0,{nb:1,kp:()=>[184,54]});fr.push(F(last(fr).b,{R:[8,30,1],hl:"R",Bw:[200,136],d:200,kp:[184,54]}),F(last(fr).b,{Bw:[150,44],d:350,kp:[184,54]}))}
 else keep(fr,{d:500});
 return Object.assign(m,{fr})}
function tJuggle(d){const b=[180,250,0],fr=[],thigh=d.id==="juggle_adv";
 for(let k=0;k<4;k++){const ft=k%2?"L":"R",side=ft==="R"?4:-4,fo=thigh&&k===2?{}:{[ft]:[side,24,1]};
  fr.push(F(b,{...fo,B:[0,24,thigh&&k===2?22:2],hl:thigh&&k===2?"":ft,d:300}),F(b,{B:[0,24,46],d:380}))}
 return{zoom:2.2,fr}}
function tMastery(d){return{zoom:2.6,fr:JSON.parse(JSON.stringify(A.insideout.fr.slice(0,5)))}}
function tDribble(d){const id=d.id;
 if(id==="box"){const P=[[140,290],[220,290],[220,210],[140,210]],fr=[F([140,330,0],{d:500})];P.concat([P[0]]).forEach(p=>run(fr,p,4,180,0,{touch:1}));return{cones:P,zoom:1.4,fr}}
 if(id==="speeddribble"){const fr=[F([180,350,0],{d:500})];run(fr,[180,60],8,170,0,{touch:1,bf:44});return{cones:[[160,340],[200,340],[160,60],[200,60]],zoom:1.1,fr}}
 if(id==="gates"){const G=[[130,300],[230,250],[150,180],[230,110],[160,60]],fr=[F([180,350,0],{d:500})];G.forEach(p=>run(fr,p,4,180,0,{touch:1}));return{cones:G.flatMap(([x,y])=>[[x-12,y],[x+12,y]]),zoom:1,fr}}
 const fr=dribbleIn(1),b=[180,222,0];fr.push(F(b,{R:[20,30,1],B:[26,44],hl:"R",d:350,def:lean(.5)}));fr.push(F([186,214,.5],{Bw:last(fr).B,d:250,def:leanL(.6)}));explode(fr,[250,80],0,leanL(.6));return{fr}}
function tSpeed(d){const id=d.id;
 if(id==="ladder"){const fr=[];for(let k=0;k<=12;k++){const y=330-k*20,o=k%2;fr.push(F([180,y,0],{L:o?[-8,6,1]:[-8,-4],R:o?[8,-4]:[8,6,1],d:k?200:500}))}return{noball:1,ladder:{x:180,y0:70,y1:330},zoom:1.3,fr}}
 if(id==="tdrill"){const fr=[F([180,330,0],{d:500})];run(fr,[180,190],5,160,0,{nb:1});run(fr,[110,190],4,160,0,{nb:1,a:0,shuffle:1});run(fr,[250,190],6,160,0,{nb:1,a:0,shuffle:1});run(fr,[180,190],3,160,0,{nb:1,a:0,shuffle:1});run(fr,[180,330],5,200,0,{nb:1,a:0});return{noball:1,cones:[[180,330],[180,190],[110,190],[250,190]],zoom:1.1,fr}}
 if(id==="plyo"){const fr=[];for(let k=0;k<6;k++){const x=k%2?200:160;fr.push(F([x,220,0,1],{d:250}),F([(x===160?180:180),220,0,1.3],{d:200}),F([x===160?200:160,220,0,1],{d:200}))}return{noball:1,lines:[{x:180}],zoom:1.8,fr}}
 const fr=[F([180,340,0],{d:600})];run(fr,[180,70],8,110,0,{nb:1});run(fr,[180,340],6,260,0,{nb:1,a:0});return{noball:1,cones:[[160,340],[200,340],[160,70],[200,70]],zoom:1,fr}}
function tFitness(d){const id=d.id;
 if(id==="beep"||id==="repsprint"){const fr=[F([180,320,0],{d:500})];run(fr,[180,110],6,id==="repsprint"?110:170,0,{nb:1});fr.push(F([180,110,PI],{d:200}));run(fr,[180,320],6,id==="repsprint"?110:170,0,{nb:1});fr.push(F([180,320,0],{d:300}));return{noball:1,cones:[[150,320],[210,320],[150,110],[210,110]],zoom:1,fr}}
 return exercise()}
function exercise(){const fr=[];for(let k=0;k<4;k++)fr.push(F([180,230,0,1],{L:[-18,0],R:[18,0],d:500}),F([180,230,0,.85],{L:[-20,0],R:[20,0],d:500}));return{noball:1,zoom:2.4,exercise:1,fr}}
function tDefend(d){const id=d.id,fr=[];const me=y=>[180,y,PI+.5],att=t=>[180,330-150*t];
 if(id==="defheader"){fr.push(F([180,150,PI],{Bw:[180,330,10],d:400}),F([180,150,PI],{Bw:[180,230,60],d:500}),F([180,154,PI,1.25],{Bw:[180,176,50],d:300}),F([180,150,PI],{Bw:[120,320,60],d:600}),F([180,150,PI],{Bw:[110,340,0],d:400}));return{zoom:1.2,fr}}
 for(let k=0;k<=8;k++){const t=k/8,a=att(t),y=120+50*t;fr.push(F(me(y),{L:k%2?[-18,0]:[-10,0],R:k%2?[10,0]:[18,0],Bw:[a[0]+4,a[1]-24],def:a,d:k?260:500}))}
 if(id==="tackle"){const a=att(1);fr.push(F(me(170),{Bw:[184,200],def:[a[0],a[1]+4],d:300}),F([180,176,PI],{R:[-4,22,1],hl:"R",Bw:[184,200],def:[a[0],a[1]+4],d:250}),F([180,176,PI],{B:[4,24],def:[196,186],d:400}))}
 return{defLabel:"ATTACKER",zoom:1.4,fr}}
function tGK(d){const id=d.id,fr=[],me=(x,a,s)=>[x,74,PI+(a||0),s||1],sh=[180,250];
 if(id==="gkdist"){fr.push(F(me(180),{B:[0,10],d:500,mate:[90,300]}),F(me(180),{B:[-6,-8,10],d:350,mate:[90,300]}),F(me(180),{Bw:[135,190,30],d:500,mate:[90,300]}),F(me(180),{Bw:[96,280,0],d:500,mate:[90,300]}),F(me(180),{Bw:[96,280,0],d:400,mate:[90,300]}));return{goal:40,zoom:1.1,mateLabel:"TEAMMATE",fr}}
 fr.push(F(me(180),{Bw:[180,226],d:500,mate:sh}));
 if(id==="gkdive"){fr.push(F(me(180),{Bw:[200,160],d:300,mate:sh}),F([206,70,PI-1.35,1.1],{Bw:[226,84],d:300,mate:sh}),F([204,70,PI-1.35],{Bw:[218,84],d:400,mate:sh}),F(me(180),{Bw:[180,226],d:500,mate:sh}),F(me(180),{Bw:[160,160],d:300,mate:sh}),F([154,70,PI+1.35,1.1],{Bw:[134,84],d:300,mate:sh}),F([156,70,PI+1.35],{Bw:[142,84],d:400,mate:sh}))}
 else fr.push(F(me(180),{Bw:[180,150,16],d:350,mate:sh}),F(me(180,0,1.08),{Bw:[180,92,16],d:300,mate:sh}),F(me(180),{Bw:[180,92,10],d:500,mate:sh}));
 return{goal:40,zoom:1.15,mateLabel:"SHOOTER",fr}}
function tWarm(d){if(d.id==="cooldown")return exercise();const fr=[F([180,320,0],{d:400})];const P=[[250,250],[250,140],[180,90],[110,140],[110,250],[180,320]];P.forEach(p=>run(fr,p,4,220,0,{nb:1}));return{noball:1,zoom:1,cones:[[180,205]],fr}}
function tMental(d){if(d.id==="gameiq")return tTouch(d);const m=tTouch({id:"scan",eq:[]});return m}
function forDrill(d){
 const al=ALIAS[d.id];if(al&&A[al])return Object.assign({key:al},A[al]);
 let m;const c=d.c;
 try{m=c==="pass"?tPass(d):c==="touch"?tTouch(d):c==="shoot"?tShoot(d):c==="juggle"?tJuggle(d):c==="speed"?tSpeed(d):c==="fitness"?tFitness(d):c==="defend"?tDefend(d):c==="gk"?tGK(d):c==="warm"?tWarm(d):c==="mental"?tMental(d):c==="dribble"?tDribble(d):c==="moves"?tDribble({id:"x"}):tMastery(d)}catch(e){m=tMastery(d)}
 const steps=d.steps.slice(0,6);m.fr=cyc(m.fr,steps.length);return Object.assign(m,{n:d.n,steps,tips:d.tips||[],why:d.d})}
/* ========================= PLAYER ========================= */
const ease=u=>u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2,lerp=(a,b,u)=>a+(b-a)*u,lerpP=(a,b,u)=>a&&b?[lerp(a[0],b[0],u),lerp(a[1],b[1],u),lerp(a[2]||0,b[2]||0,u)]:(a||b);
function lerpA(a,b,u){let d=b-a;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;return a+d*u}
let cssDone=false;
function css(){if(cssDone)return;cssDone=true;const s=document.createElement("style");s.textContent=`
.mv-stage{position:relative;border-radius:18px;overflow:hidden;border:1px solid #ffffff1a;box-shadow:0 10px 26px #0006;background:#1f7a46}
.mv-stage canvas{display:block;width:100%;height:auto}
.mv-cap{position:absolute;left:8px;right:8px;bottom:8px;background:#000b;border-radius:12px;padding:7px 10px;font-weight:800;text-align:center;font-size:.92em;line-height:1.3;color:#fff}
.mv-n{position:absolute;left:8px;top:8px;background:#c6ff3d;color:#06210f;border-radius:9px;padding:2px 9px;font-weight:900;font-size:.78em}
.mv-sp{position:absolute;right:8px;top:8px;background:#000a;color:#fff;border-radius:9px;padding:2px 9px;font-weight:900;font-size:.78em}
.mv-leg{position:absolute;left:8px;top:34px;font-size:.66em;font-weight:800;color:#fff;background:#0007;border-radius:8px;padding:2px 7px}
.mv-ctl{display:flex;gap:6px;margin-top:8px}.mv-ctl button{flex:1;background:#ffffff12;border:1px solid #ffffff1c;border-radius:12px;padding:9px 4px;font-weight:900;font-size:.85em;color:#fff}
.mv-ctl .mv-play{background:linear-gradient(135deg,#c6ff3d,#8fe84a);color:#06210f;border:0}.mv-ctl .on{background:#ffffff2a}
.mv-compact .mv-ctl{display:none}.mv-compact .mv-cap{font-size:.8em}`;document.head.appendChild(s)}
function player(root,m,opt={}){css();
 root.innerHTML=`<div class="${opt.compact?"mv-compact":""}"><div class="mv-stage"><canvas width="720" height="${opt.compact?600:760}"></canvas><div class="mv-n"></div><div class="mv-sp"></div><div class="mv-leg">🔴 R foot · 🔵 L foot · ✨ = touch</div><div class="mv-cap"></div></div>
 <div class="mv-ctl"><button data-a="prev">⏮</button><button class="mv-play" data-a="play">⏸</button><button data-a="next">⏭</button><button data-a="sp" data-v=".25">🐢 ¼</button><button data-a="sp" data-v=".5">½</button><button data-a="sp" data-v="1">1×</button></div></div>`;
 const cv=root.querySelector("canvas"),g=cv.getContext("2d"),VH=opt.compact?300:380,$=s=>root.querySelector(s);
 let i=0,t=0,play=true,spd=opt.speed||.5,last=performance.now(),raf=0,cam=null,spin=0,lastB=null,lastS=-1,alive=true;
 const trail=[];if(!m.noball)for(let k=0;k<m.fr.length-1;k++)for(let u=0;u<1;u+=.125)trail.push(lerpP(m.fr[k].B,m.fr[k+1].B,ease(u)));
 function state(){const A0=m.fr[i],B0=m.fr[Math.min(i+1,m.fr.length-1)],u=ease(Math.min(1,Math.max(0,t)/B0.d));
  return{b:[lerp(A0.b[0],B0.b[0],u),lerp(A0.b[1],B0.b[1],u),lerpA(A0.b[2],B0.b[2],u),lerp(A0.b[3]||1,B0.b[3]||1,u)],L:lerpP(A0.L,B0.L,u),R:lerpP(A0.R,B0.R,u),B:lerpP(A0.B,B0.B,u),hl:u>.5?B0.hl:A0.hl,s:u>.5?B0.s:A0.s,
   def:lerpP(A0.def,B0.def,u),mate:lerpP(A0.mate,B0.mate,u),kp:lerpP(A0.kp,B0.kp,u),look:u>.5?B0.look:A0.look}}
 function fig(x,y,col,label,legs,face){g.fillStyle="#0005";g.beginPath();g.ellipse(x+3,y+5,22,12,0,0,7);g.fill();
  const sp=legs?17:11;g.fillStyle="#222";[-1,1].forEach(s=>{g.beginPath();g.ellipse(x+s*sp,y+(face>0?9:-9),4.5,8,0,0,7);g.fill()});
  g.fillStyle=col;g.beginPath();g.ellipse(x,y,22,11,0,0,7);g.fill();g.fillStyle="#e7b98f";g.beginPath();g.arc(x,y,8.5,0,7);g.fill();g.fillStyle="#2b1a12";g.beginPath();g.arc(x,y-(face>0?1:-1),8,face>0?PI:0,face>0?2*PI:PI);g.fill();
  if(label){g.fillStyle="#fff";g.font="900 9px system-ui";g.textAlign="center";g.fillText(label,x,y-19)}}
 function foot(p,a,col,lab,hl,top){const[x,y,l]=p,sc=1+.18*l;g.save();g.translate(x,y);g.rotate(a);
  if(!top){g.fillStyle="#0005";g.beginPath();g.ellipse(2+5*l,4+6*l,6,12,0,0,7);g.fill()}
  g.scale(sc,sc);if(hl){g.shadowColor="#fffb3d";g.shadowBlur=16}g.fillStyle=col;g.beginPath();g.moveTo(0,-14);g.bezierCurveTo(7,-14,7,-2,6,6);g.bezierCurveTo(6,12,-6,12,-6,6);g.bezierCurveTo(-7,-2,-7,-14,0,-14);g.fill();
  g.shadowBlur=0;if(hl){g.strokeStyle="#fffb3d";g.lineWidth=2.5;g.stroke()}g.fillStyle="#fff";g.font="900 9px system-ui";g.textAlign="center";g.fillText(lab,0,3);g.restore()}
 function draw(){const S=state(),z=m.zoom||1.8;let tx,ty;
  if(m.zoom===1){tx=180;ty=VH/2+20}else{tx=m.noball?S.b[0]:(S.b[0]*2+S.B[0])/3;ty=(m.noball?S.b[1]:(S.b[1]*2+S.B[1])/3)-(z>2?4:28);if(S.def&&z<2){tx=(tx*2+S.def[0])/3;ty=Math.min(ty,(ty*2+S.def[1])/3)}}
  if(!cam)cam={x:tx,y:ty};else{cam.x+=(tx-cam.x)*.08;cam.y+=(ty-cam.y)*.08}
  g.setTransform(2*z,0,0,2*z,2*(180-cam.x*z),2*(VH*.43-cam.y*z));
  g.fillStyle="#1f7a46";g.fillRect(-500,-500,1400,1400);for(let k=-12;k<26;k++){g.fillStyle=k%2?"#228250":"#1d7343";g.fillRect(-500,k*H/8,1400,H/8)}
  if(m.goal!=null){const y=m.goal;g.fillStyle="#ffffff22";g.fillRect(130,y-18,100,18);g.strokeStyle="#fff";g.lineWidth=3;g.beginPath();g.moveTo(130,y);g.lineTo(130,y-18);g.lineTo(230,y-18);g.lineTo(230,y);g.stroke();g.lineWidth=2;g.beginPath();g.moveTo(-200,y);g.lineTo(560,y);g.stroke();g.strokeStyle="#ffffff88";g.strokeRect(100,y,160,70)}
  if(m.wall!=null){g.fillStyle="#a8a29e";g.fillRect(90,m.wall-12,180,12);g.fillStyle="#78716c";for(let x=90;x<270;x+=18)g.fillRect(x,m.wall-12,1.5,12)}
  if(m.spot){g.fillStyle="#fff";g.beginPath();g.arc(m.spot[0],m.spot[1],2.5,0,7);g.fill()}
  if(m.ladder){const L=m.ladder;g.strokeStyle="#ffd23f";g.lineWidth=2.5;g.strokeRect(L.x-16,L.y0,32,L.y1-L.y0);for(let y=L.y0;y<L.y1;y+=20){g.beginPath();g.moveTo(L.x-16,y);g.lineTo(L.x+16,y);g.stroke()}}
  (m.lines||[]).forEach(l=>{g.strokeStyle="#fff";g.lineWidth=2.5;g.beginPath();g.moveTo(l.x,150);g.lineTo(l.x,290);g.stroke()});
  (m.cones||[]).forEach(([x,y])=>{g.fillStyle="#0004";g.beginPath();g.ellipse(x+3,y+4,9,6,0,0,7);g.fill();g.fillStyle="#ff8a1f";g.beginPath();g.moveTo(x,y-11);g.lineTo(x+9,y+7);g.lineTo(x-9,y+7);g.closePath();g.fill();g.fillStyle="#fff";g.fillRect(x-5,y-2,10,3)});
  if(trail.length){g.setLineDash([3,5]);g.strokeStyle="#ffffff99";g.lineWidth=2;g.beginPath();trail.forEach((p,k)=>k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.setLineDash([])}
  (m.wallMen||[]).forEach(([x,y])=>fig(x,y,"#7a1d2a","",0,1));
  if(S.kp)fig(S.kp[0],S.kp[1],"#eab308","KEEPER",0,1);
  if(S.def)fig(S.def[0],S.def[1],"#7a1d2a",m.defLabel||"DEFENDER",S.def[2]>.5,m.defLabel?-1:1);
  if(S.mate)fig(S.mate[0],S.mate[1],"#2563eb",m.mateLabel||"PARTNER",0,1);
  const[bx,by,ba,bs]=S.b;
  if(!m.exercise){foot(S.L,ba,"#4aa8ff","L",S.hl==="L");foot(S.R,ba,"#ff5a5f","R",S.hl==="R")}
  g.save();g.translate(bx,by);g.rotate(ba);g.scale(bs,bs);g.translate(0,9);g.fillStyle="#0004";g.beginPath();g.ellipse(3+(bs-1)*30,5+(bs-1)*30,22,11,0,0,7);g.fill();
  g.fillStyle="#f4f4f4";g.beginPath();g.ellipse(0,0,22,11,0,0,7);g.fill();g.fillStyle="#c6ff3d";g.fillRect(-22,-1,44,3);
  g.fillStyle="#7b4a2e";g.beginPath();g.arc(0,0,9,0,7);g.fill();g.fillStyle="#24140c";g.beginPath();g.arc(0,1.5,8.5,0,PI,false);g.fill();g.fillStyle="#7b4a2e";g.beginPath();g.moveTo(-3,-8);g.lineTo(3,-8);g.lineTo(0,-13);g.fill();
  if(S.look){g.strokeStyle="#ffd23f";g.lineWidth=2;g.setLineDash([2,3]);g.beginPath();g.moveTo(0,-12);g.lineTo(0,-70);g.stroke();g.setLineDash([]);g.fillStyle="#ffd23f";g.font="900 10px system-ui";g.textAlign="center";g.fillText("👀",0,-74)}
  g.restore();
  if(!m.noball){const[x,y,h]=S.B;if(lastB)spin+=Math.hypot(x-lastB[0],y-lastB[1])/11;lastB=[x,y];const sc=1+h/55,yy=y-h*.7;
   g.fillStyle="#0005";g.beginPath();g.ellipse(x+3,y+4,11*(1-h/160),7*(1-h/160),0,0,7);g.fill();g.save();g.translate(x,yy);g.scale(sc,sc);
   g.fillStyle="#fff";g.beginPath();g.arc(0,0,11,0,7);g.fill();g.strokeStyle="#222";g.lineWidth=1;g.stroke();g.beginPath();g.arc(0,0,11,0,7);g.clip();g.fillStyle="#222";for(let k=0;k<5;k++){const a=spin+k*1.2566;g.beginPath();g.arc(Math.cos(a)*8,Math.sin(a)*8,3.2,0,7);g.fill()}g.beginPath();g.arc(0,0,3.6,0,7);g.fill();g.restore()}
  if(!m.exercise){if(S.L[2]>.5)foot(S.L,ba,"#4aa8ff","L",S.hl==="L",true);if(S.R[2]>.5)foot(S.R,ba,"#ff5a5f","R",S.hl==="R",true)}
  g.setTransform(1,0,0,1,0,0);ui(S)}
 function ui(S){$(".mv-cap").textContent=m.steps[S.s]||"";$(".mv-n").textContent=`STEP ${S.s+1}/${m.steps.length}`;$(".mv-sp").textContent=play?(spd===.25?"🐢 ¼×":spd===.5?"½×":"1×"):"⏸ paused";
  $("[data-a=play]").textContent=play?"⏸":"▶";root.querySelectorAll("[data-a=sp]").forEach(b=>b.classList.toggle("on",+b.dataset.v===spd));
  if(S.s!==lastS){lastS=S.s;opt.onStep&&opt.onStep(S.s)}}
 function loop(now){if(!alive)return;const dt=Math.min(60,now-last);last=now;
  if(play){t+=dt*spd;let nd=m.fr[Math.min(i+1,m.fr.length-1)].d;while(t>=nd){t-=nd;i++;if(i>=m.fr.length-1){i=0;t=-600;lastB=null;break}nd=m.fr[i+1].d}}
  draw();raf=requestAnimationFrame(loop)}
 function goStep(s){const j=m.fr.findIndex(f=>f.s===s);if(j<0)return;i=Math.max(0,j-1);t=j===0?0:m.fr[j].d*.99;lastB=null;play=false}
 root.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{const a=b.dataset.a;if(a==="play")play=!play;else if(a==="sp"){spd=+b.dataset.v;play=true}else{const s=state().s;goStep(Math.max(0,Math.min(m.steps.length-1,s+(a==="next"?1:-1))))}});
 raf=requestAnimationFrame(loop);
 return{stop(){alive=false;cancelAnimationFrame(raf)},goStep,setPlay(v){play=v}}}
window.MV={A,ALIAS,forDrill,player,authored:()=>Object.keys(A).map(k=>Object.assign({key:k},A[k]))};
})();
