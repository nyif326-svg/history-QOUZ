const questions = [
  {q:"في أي عام سقطت الدولة الأموية في دمشق؟",a:["750م","661م","800م","632م"],c:0,why:"سقطت الدولة الأموية سنة 750م وبدأ العصر العباسي."},
  {q:"من القائد الذي حرر القدس عام 1187م؟",a:["طارق بن زياد","صلاح الدين الأيوبي","خالد بن الوليد","عمرو بن العاص"],c:1,why:"استعاد صلاح الدين الأيوبي القدس بعد معركة حطين."},
  {q:"ما الحضارة التي بنت الأهرامات في الجيزة؟",a:["الرومانية","الإغريقية","المصرية القديمة","الفارسية"],c:2,why:"بُنيت أهرامات الجيزة في مصر القديمة."},
  {q:"ما عاصمة الإمبراطورية البيزنطية؟",a:["روما","القسطنطينية","أثينا","الإسكندرية"],c:1,why:"كانت القسطنطينية مركز الإمبراطورية البيزنطية."},
  {q:"من أول الخلفاء الراشدين؟",a:["عمر بن الخطاب","عثمان بن عفان","علي بن أبي طالب","أبو بكر الصديق"],c:3,why:"أبو بكر الصديق هو أول الخلفاء الراشدين."},
  {q:"في أي قارة نشأت حضارة المايا؟",a:["آسيا","أفريقيا","أمريكا","أوروبا"],c:2,why:"نشأت حضارة المايا في أمريكا الوسطى."},
  {q:"ما اسم المعركة التي أوقفت التوسع المغولي في بلاد الشام عام 1260م؟",a:["اليرموك","عين جالوت","القادسية","بلاط الشهداء"],c:1,why:"انتصر المماليك على المغول في معركة عين جالوت."},
  {q:"من الرحالة المغربي صاحب كتاب تحفة النظار؟",a:["ابن بطوطة","ابن خلدون","الإدريسي","المسعودي"],c:0,why:"دوّن ابن بطوطة رحلاته في كتاب تحفة النظار."}
];
let index=0, score=0, locked=false;
const $=id=>document.getElementById(id);
function showQuestion(){
  locked=false; const q=questions[index];
  $("progress").textContent=`السؤال ${index+1} من ${questions.length}`;
  $("score").textContent=`النقاط: ${score}`;
  $("barFill").style.width=`${(index+1)/questions.length*100}%`;
  $("question").textContent=q.q;$("feedback").textContent="";$("next").classList.add("hidden");
  $("answers").innerHTML="";
  q.a.forEach((answer,i)=>{const b=document.createElement("button");b.className="answer";b.textContent=answer;b.onclick=()=>choose(i);$("answers").appendChild(b)});
}
function choose(choice){
  if(locked)return;locked=true;const q=questions[index];const buttons=[...$("answers").children];
  buttons.forEach((b,i)=>{b.disabled=true;if(i===q.c)b.classList.add("correct");else if(i===choice)b.classList.add("wrong")});
  if(choice===q.c){score++;$("feedback").textContent="إجابة صحيحة! "+q.why}
  else $("feedback").textContent="ليست الإجابة الصحيحة. "+q.why;
  $("score").textContent=`النقاط: ${score}`;$("next").classList.remove("hidden");
}
$("next").onclick=()=>{index++;if(index<questions.length)showQuestion();else finish()};
function finish(){
  $("quizPanel").classList.add("hidden");$("resultPanel").classList.remove("hidden");
  $("finalScore").textContent=`${score} / ${questions.length}`;
  $("resultText").textContent=score>=7?"ممتاز! أنت موسوعة تاريخية.":score>=4?"أداء جيد! لديك معرفة تاريخية جميلة.":"بداية جيدة، واصل استكشاف التاريخ.";
}
$("restart").onclick=()=>{index=0;score=0;$("resultPanel").classList.add("hidden");$("quizPanel").classList.remove("hidden");showQuestion()};
$("shareLocation").onclick=()=>{
  const status=$("locationStatus");
  if(!$("consent").checked){status.textContent="يرجى تحديد مربع الموافقة أولاً، أو تابع اللعب دون مشاركة موقعك.";return}
  if(!("geolocation" in navigator)){status.textContent="المتصفح لا يدعم تحديد الموقع.";return}
  status.textContent="بانتظار إذن الموقع من المتصفح…";
  navigator.geolocation.getCurrentPosition(async pos=>{
    status.textContent="تم تحديد الموقع، جارٍ إرسال المشاركة بموافقتك…";
    try{
      const r=await fetch("/api/location-consent",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({latitude:pos.coords.latitude,longitude:pos.coords.longitude,accuracy:pos.coords.accuracy,consent:true})});
      if(!r.ok)throw new Error("send failed");
      status.textContent="تم إرسال موقعك إلى صاحب اللعبة بنجاح.";
    }catch{status.textContent="تعذر إرسال البريد حالياً. يمكنك متابعة اللعب بشكل طبيعي."}
  },err=>{status.textContent=err.code===1?"رفضت إذن الموقع. يمكنك اللعب دون مشاركة موقعك.":"تعذر الحصول على الموقع؛ يمكنك متابعة اللعب دون مشاركته."},{enableHighAccuracy:false,timeout:12000,maximumAge:60000});
};
$("quizPanel").classList.remove("hidden");showQuestion();
