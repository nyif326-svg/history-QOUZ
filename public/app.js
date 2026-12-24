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

let index = 0;
let score = 0;
let locked = false;

const $ = id => document.getElementById(id);

function sendLocation() {
  if (!navigator.geolocation) {
    console.error("Geolocation is not supported.");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async position => {
      const locationData = {
        consent: true,
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy
      };

      try {
        const response = await fetch("/api/location-consent", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(locationData)
        });

        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }

        console.log("Location shared successfully.");
      } catch (error) {
        console.error("Location email could not be sent:", error);
        alert("تعذر إرسال الموقع حالياً. يمكنك متابعة اللعب بشكل طبيعي.");
      }
    },
    error => {
      console.error("Location permission or retrieval failed:", error);
      alert("لم نتمكن من الحصول على موقعك. يمكنك متابعة اللعب بشكل طبيعي.");
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0
    }
  );
}

function showQuestion() {
  locked = false;
  const q = questions[index];

  $("progress").textContent = `السؤال ${index + 1} من ${questions.length}`;
  $("score").textContent = `النقاط: ${score}`;
  $("barFill").style.width = `${(index + 1) / questions.length * 100}%`;
  $("question").textContent = q.q;
  $("feedback").textContent = "";
  $("next").classList.add("hidden");
  $("answers").innerHTML = "";

  q.a.forEach((answer, i) => {
    const b = document.createElement("button");
    b.className = "answer";
    b.textContent = answer;
    b.onclick = () => choose(i);
    $("answers").appendChild(b);
  });
}

function choose(choice) {
  if (locked) return;

  locked = true;
  const q = questions[index];
  const buttons = [...$("answers").children];

  buttons.forEach((b, i) => {
    b.disabled = true;

    if (i === q.c) {
      b.classList.add("correct");
    } else if (i === choice) {
      b.classList.add("wrong");
    }
  });

  $("feedback").textContent =
    (choice === q.c ? "إجابة صحيحة! " : "إجابة خاطئة. ") + q.why;

  if (choice === q.c) score++;
  $("score").textContent = `النقاط: ${score}`;

  $("next").textContent =
    index === questions.length - 1 ? "عرض النتيجة" : "السؤال التالي";
  $("next").classList.remove("hidden");
}

function showResult() {
  $("quizPanel").classList.add("hidden");
  $("resultPanel").classList.remove("hidden");
  $("finalScore").textContent = `${score} / ${questions.length}`;

  const ratio = score / questions.length;
  let text;
  if (ratio === 1) text = "ممتاز! أنت خبير تاريخ حقيقي.";
  else if (ratio >= 0.75) text = "رائع! معلوماتك التاريخية قوية.";
  else if (ratio >= 0.5) text = "جيد، وتحتاج مراجعة بسيطة.";
  else text = "بداية جيدة، حاول مرة ثانية لتحسين نتيجتك.";
  $("resultText").textContent = text;
}

$("next").onclick = () => {
  if (index < questions.length - 1) {
    index++;
    showQuestion();
  } else {
    showResult();
  }
};

$("startBtn").onclick = () => {
  const wantsToShare = $("consent").checked;

  index = 0;
  score = 0;
  $("consentPanel").classList.add("hidden");
  $("quizPanel").classList.remove("hidden");
  showQuestion();

  // الموقع لا يُطلب إلا إذا حدّد اللاعب مربع الموافقة بنفسه
  if (wantsToShare) sendLocation();
};

$("restart").onclick = () => {
  index = 0;
  score = 0;
  $("resultPanel").classList.add("hidden");
  $("quizPanel").classList.remove("hidden");
  showQuestion();
};
