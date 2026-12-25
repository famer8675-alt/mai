document.addEventListener("DOMContentLoaded", () => {
  /* ===== 1. Preloader ===== */
  const preloader = document.getElementById("preloader");
  setTimeout(() => preloader?.classList.add("hide"), 1500);

  /* ===== 2. Custom Magnetic Cursor ===== */
  const cDot = document.getElementById("cursorDot");
  const cRing = document.getElementById("cursorRing");
  let mx = 0, my = 0, rx = 0, ry = 0;
  document.addEventListener("mousemove", (e) => {
    mx = e.clientX; my = e.clientY;
    if (cDot) { cDot.style.left = mx + "px"; cDot.style.top = my + "px"; }
  });
  function animCursor() {
    rx += (mx - rx) * 0.15; ry += (my - ry) * 0.15;
    if (cRing) { cRing.style.left = rx + "px"; cRing.style.top = ry + "px"; }
    requestAnimationFrame(animCursor);
  }
  animCursor();

  /* ===== 3. Interactive Starfield Canvas ===== */
  const sf = document.getElementById("starfield");
  if (sf) {
    const ctx = sf.getContext("2d");
    let stars = [];
    const resize = () => {
      sf.width = window.innerWidth; sf.height = window.innerHeight;
      stars = Array.from({ length: 85 }, () => ({
        x: Math.random() * sf.width, y: Math.random() * sf.height,
        r: Math.random() * 1.8 + 0.4, s: Math.random() * 0.35 + 0.1
      }));
    };
    resize(); window.addEventListener("resize", resize);
    const drawStars = () => {
      ctx.clearRect(0, 0, sf.width, sf.height);
      stars.forEach((st) => {
        st.y -= st.s;
        if (st.y < 0) st.y = sf.height;
        const dx = mx - st.x, dy = my - st.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 110) { st.x -= dx * 0.01; st.y -= dy * 0.01; }
        ctx.fillStyle = "rgba(212,175,55,0.65)";
        ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
      });
      requestAnimationFrame(drawStars);
    };
    drawStars();
  }

  /* ===== 4. Audio Engine (Soft UI Click + Ambient Mixer) ===== */
  let audioCtx = null, noiseNode = null, gainNode = null;
  const ensureAudio = () => {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  };
  const playTick = () => {
    try {
      ensureAudio();
      const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
      osc.type = "sine"; osc.frequency.setValueAtTime(620, audioCtx.currentTime);
      g.gain.setValueAtTime(0.06, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(); osc.stop(audioCtx.currentTime + 0.09);
    } catch {}
  };
  const startNoise = (type) => {
    ensureAudio(); stopNoise();
    const bufSize = 2 * audioCtx.sampleRate;
    const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const out = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufSize; i++) {
      const w = Math.random() * 2 - 1;
      out[i] = type === "rain" ? (last + 0.03 * w) / 1.03 : w * 0.3;
      last = out[i];
    }
    noiseNode = audioCtx.createBufferSource(); noiseNode.buffer = buf; noiseNode.loop = true;
    gainNode = audioCtx.createGain();
    gainNode.gain.value = parseFloat(document.getElementById("soundVol").value || 0.2);
    noiseNode.connect(gainNode); gainNode.connect(audioCtx.destination); noiseNode.start();
    const mp = document.getElementById("miniPlayer");
    if (mp) { mp.hidden = false; document.getElementById("miniPlayerLabel").textContent = type === "rain" ? "🌧️ صوت مطر" : "🌊 عزل ضوضاء"; }
    toast("تم تشغيل صوت التركيز 🎧");
  };
  const stopNoise = () => {
    if (noiseNode) { noiseNode.stop(); noiseNode.disconnect(); noiseNode = null; }
    const mp = document.getElementById("miniPlayer"); if (mp) mp.hidden = true;
  };
  document.getElementById("soundRain")?.addEventListener("click", () => startNoise("rain"));
  document.getElementById("soundWhite")?.addEventListener("click", () => startNoise("white"));
  document.getElementById("soundStop")?.addEventListener("click", stopNoise);
  document.getElementById("miniStopBtn")?.addEventListener("click", stopNoise);
  document.getElementById("soundVol")?.addEventListener("input", (e) => { if (gainNode) gainNode.gain.value = e.target.value; });

  /* ===== 5. Toast & Confetti ===== */
  const toast = (msg) => {
    const c = document.getElementById("toastContainer");
    if (!c) return;
    const el = document.createElement("div"); el.className = "toast"; el.textContent = msg;
    c.appendChild(el); setTimeout(() => el.remove(), 3000);
  };

  const confettiCanvas = document.getElementById("confettiCanvas");
  const fireConfetti = () => {
    if (!confettiCanvas) return;
    const ctx = confettiCanvas.getContext("2d");
    confettiCanvas.width = window.innerWidth; confettiCanvas.height = window.innerHeight;
    const parts = Array.from({ length: 70 }, () => ({
      x: Math.random() * confettiCanvas.width, y: -10,
      vx: (Math.random() - 0.5) * 4, vy: Math.random() * 4 + 2,
      col: ["#d4af37", "#3ef2b2", "#f472b6", "#fff"][Math.floor(Math.random() * 4)]
    }));
    let frames = 0;
    const tick = () => {
      ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      parts.forEach((p) => { p.x += p.vx; p.y += p.vy; ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, 7, 10); });
      if (++frames < 130) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    };
    tick();
  };

  /* ===== 6. XP & Level System ===== */
  let xp = parseInt(localStorage.getItem("mai_xp") || "0", 10);
  const renderXP = () => {
    const lvl = Math.floor(xp / 100) + 1;
    const pct = xp % 100;
    document.getElementById("levelBadge").textContent = `المستوى ${lvl}`;
    document.getElementById("xpFill").style.width = `${pct}%`;
    document.getElementById("xpText").textContent = `${xp} XP`;
  };
  const addXP = (amount, reason) => {
    const oldLvl = Math.floor(xp / 100) + 1;
    xp += amount; localStorage.setItem("mai_xp", xp); renderXP();
    const newLvl = Math.floor(xp / 100) + 1;
    if (newLvl > oldLvl) { fireConfetti(); toast(`مبروك! طلعتي للمستوى ${newLvl} 🎉`); }
    else if (reason) toast(`${reason} (+${amount} XP)`);
  };
  renderXP();

  /* ===== 7. Themes & Zen Mode ===== */
  const savedTheme = localStorage.getItem("mai_theme");
  if (savedTheme) document.body.dataset.theme = savedTheme;
  document.querySelectorAll("[data-set-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = btn.dataset.setTheme;
      document.body.dataset.theme = t; localStorage.setItem("mai_theme", t); playTick();
    });
  });
  document.getElementById("zenToggle")?.addEventListener("click", () => {
    document.body.classList.toggle("zen-mode");
    toast(document.body.classList.contains("zen-mode") ? "وضع التركيز شغال 🧘" : "تم إلغاء وضع التركيز");
  });

  /* ===== 8. Scroll Progress & Reveal ===== */
  window.addEventListener("scroll", () => {
    const h = document.documentElement;
    const pct = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100;
    document.getElementById("scrollProgress").style.width = `${pct}%`;
  });
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("visible"); });
  }, { threshold: 0.1 });
  document.querySelectorAll(".reveal").forEach((el) => obs.observe(el));

  /* ===== 9. Smart Greeting & Daily Auto Quote ===== */
  const hr = new Date().getHours();
  const greet = hr < 12 ? "صباح الخير يا مي.. يلا نبدأ يوم جديد بنشاط ☀️" : hr < 18 ? "عاش على مجهودك النهاردة.. كملي يا بطلة 💛" : "وقت الهدوء والراحة.. ربنا يبارك في يومك 🌙";
  document.getElementById("smartGreeting").textContent = greet;
  const quotes = [
    "وإن ليس للإنسان إلا ما سعى.. تعبك محفوظ عند ربنا.",
    "كل خطوة صغيرة النهاردة بتقربك من كلية حلمك.",
    "أنتِ قدها ونص وهتفرحي بالنتيجة بإذن الله.",
    "ابدئي بالصلاة واطلبي التوفيق.. وكل صعب هيهون."
  ];
  const dayIdx = new Date().getDate() % quotes.length;
  document.getElementById("dailyAutoQuote").textContent = quotes[dayIdx];
  document.getElementById("dailyDateLabel").textContent = new Date().toLocaleDateString("ar-EG");

  /* ===== 10. Streak Dots ===== */
  const streakSaved = JSON.parse(localStorage.getItem("mai_streak") || "[]");
  document.querySelectorAll("#streakDots span").forEach((sp, i) => {
    if (streakSaved[i]) sp.classList.add("done");
    sp.addEventListener("click", () => {
      sp.classList.toggle("done"); playTick();
      const states = Array.from(document.querySelectorAll("#streakDots span")).map((s) => s.classList.contains("done"));
      localStorage.setItem("mai_streak", JSON.stringify(states));
      if (sp.classList.contains("done")) addXP(10, "حافظتي على السلسلة!");
    });
  });

  /* ===== 11. Countdown to Thanaweya Amma (June 14, 2027) ===== */
  const target = new Date("2027-06-14T09:00:00").getTime();
  const updateCD = () => {
    const diff = Math.max(0, target - Date.now());
    document.getElementById("cdDays").textContent = Math.floor(diff / 86400000);
    document.getElementById("cdHours").textContent = String(Math.floor((diff / 3600000) % 24)).padStart(2, "0");
    document.getElementById("cdMins").textContent = String(Math.floor((diff / 60000) % 60)).padStart(2, "0");
    document.getElementById("cdSecs").textContent = String(Math.floor((diff / 1000) % 60)).padStart(2, "0");
  };
  updateCD(); setInterval(updateCD, 1000);

  /* ===== 12. Fingerprint Hold 3s ===== */
  const fpBtn = document.getElementById("fpBtn"), fpProg = document.getElementById("fpProgress"), fpMsg = document.getElementById("fpMsg");
  let fpTimer = null, fpVal = 0;
  const startFP = () => {
    fpVal = 0;
    fpTimer = setInterval(() => {
      fpVal += 5; fpProg.style.height = `${fpVal}%`;
      if (fpVal >= 100) {
        clearInterval(fpTimer); fireConfetti(); playTick();
        fpMsg.textContent = "تم الشحن 100%! أنتِ أقوى مما تتخيلي يا مي ❤️";
        addXP(20, "شحنتي طاقتك");
      }
    }, 100);
  };
  const stopFP = () => { clearInterval(fpTimer); if (fpVal < 100) fpProg.style.height = "0%"; };
  fpBtn?.addEventListener("mousedown", startFP); fpBtn?.addEventListener("mouseup", stopFP);
  fpBtn?.addEventListener("mouseleave", stopFP); fpBtn?.addEventListener("touchstart", startFP); fpBtn?.addEventListener("touchend", stopFP);

  /* ===== 13. Prayers Tracker + Ring ===== */
  const pBoxes = document.querySelectorAll('#prayerList input[type="checkbox"]');
  const pSaved = JSON.parse(localStorage.getItem("mai_prayers") || "[]");
  const updatePrayerRing = () => {
    const done = Array.from(pBoxes).filter((b) => b.checked).length;
    const pct = Math.round((done / 5) * 100);
    document.getElementById("prayerPct").textContent = `${pct}%`;
    document.getElementById("prayerRing").style.strokeDashoffset = 264 - (264 * pct) / 100;
  };
  pBoxes.forEach((b, i) => {
    if (pSaved[i]) b.checked = true;
    b.addEventListener("change", () => {
      localStorage.setItem("mai_prayers", JSON.stringify(Array.from(pBoxes).map((x) => x.checked)));
      updatePrayerRing(); playTick();
      if (b.checked) addXP(15, `تقبل الله صلاة ${b.dataset.name}`);
    });
  });
  updatePrayerRing();

  /* ===== 14. Digital Tasbih & Azkar ===== */
  const phrases = ["استغفر الله العظيم", "سبحان الله وبحمده", "الحمد لله", "الله أكبر", "لا إله إلا الله"];
  let tCount = parseInt(localStorage.getItem("mai_tasbih") || "0", 10), pIdx = 0;
  document.getElementById("tasbihCount").textContent = tCount;
  document.getElementById("tasbihBtn").addEventListener("click", () => {
    tCount++; localStorage.setItem("mai_tasbih", tCount);
    document.getElementById("tasbihCount").textContent = tCount; playTick();
    if (tCount % 33 === 0) addXP(10, "عاش يا بطلة! 33 تسبيحة");
  });
  document.getElementById("tasbihSwitch").addEventListener("click", () => {
    pIdx = (pIdx + 1) % phrases.length; document.getElementById("tasbihPhrase").textContent = phrases[pIdx];
  });
  document.getElementById("tasbihReset").addEventListener("click", () => {
    tCount = 0; localStorage.setItem("mai_tasbih", "0"); document.getElementById("tasbihCount").textContent = 0;
  });

  document.querySelectorAll(".azkar-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      let left = parseInt(chip.dataset.left, 10);
      if (left > 0) {
        left--; chip.dataset.left = left; chip.querySelector("b").textContent = left; playTick();
        if (left === 0) { chip.classList.add("done"); addXP(10, "تم الذكر"); }
      }
    });
  });

  /* ===== 15. Pomodoro ===== */
  let pomoSec = 25 * 60, pomoInt = null;
  const renderPomo = () => {
    const m = String(Math.floor(pomoSec / 60)).padStart(2, "0");
    const s = String(pomoSec % 60).padStart(2, "0");
    document.getElementById("pomoTimer").textContent = `${m}:${s}`;
  };
  document.getElementById("pomoStart").addEventListener("click", () => {
    if (pomoInt) return;
    pomoInt = setInterval(() => {
      if (pomoSec > 0) { pomoSec--; renderPomo(); }
      else { clearInterval(pomoInt); pomoInt = null; fireConfetti(); toast("خلصتي الجلسة! خدي بريك ☕"); addXP(25, "أنجزتي جلسة بومودورو"); }
    }, 1000);
  });
  document.getElementById("pomoPause").addEventListener("click", () => { clearInterval(pomoInt); pomoInt = null; });
  document.getElementById("pomoReset").addEventListener("click", () => { clearInterval(pomoInt); pomoInt = null; pomoSec = 25 * 60; document.getElementById("pomoModeLabel").textContent = "وقت التركيز"; renderPomo(); });
  document.getElementById("pomoBreak").addEventListener("click", () => { clearInterval(pomoInt); pomoInt = null; pomoSec = 5 * 60; document.getElementById("pomoModeLabel").textContent = "وقت البريك"; renderPomo(); });

  /* ===== 16. Full Dynamic To-Do List ===== */
  let todos = JSON.parse(localStorage.getItem("mai_todos") || '[{"text":"مذاكرة الدرس الأساسي النهاردة","done":false}]');
  const todoList = document.getElementById("todoList");
  const renderTodos = () => {
    todoList.innerHTML = "";
    todos.forEach((t, i) => {
      const li = document.createElement("li"); if (t.done) li.className = "done";
      const sp = document.createElement("span"); sp.textContent = (t.done ? "✅ " : "⬜ ") + t.text;
      sp.addEventListener("click", () => { todos[i].done = !todos[i].done; saveTodos(); if (todos[i].done) addXP(15, "مهمة خلصت!"); });
      const del = document.createElement("button"); del.className = "del-todo"; del.textContent = "✕";
      del.addEventListener("click", () => { todos.splice(i, 1); saveTodos(); });
      li.append(sp, del); todoList.appendChild(li);
    });
  };
  const saveTodos = () => { localStorage.setItem("mai_todos", JSON.stringify(todos)); renderTodos(); };
  document.getElementById("todoAddBtn").addEventListener("click", () => {
    const inp = document.getElementById("todoInput"), val = inp.value.trim();
    if (!val) return;
    todos.push({ text: val, done: false }); inp.value = ""; saveTodos(); playTick();
  });
  renderTodos();

  /* ===== 17. Dream Calculator ===== */
  document.getElementById("calcDreamBtn").addEventListener("click", () => {
    const f = document.getElementById("dreamFaculty").value.trim() || "كلية أحلامك";
    const s = document.getElementById("dreamScore").value || "95";
    document.getElementById("dreamResult").textContent = `خطة الوصول لـ ${f} (${s}%): صلواتك في وقتها + 3 ساعات تركيز صافي يومياً + حل امتحانات = هتوصلي بإذن الله! 🎓`;
  });

  /* ===== 18. Spin the Wheel ===== */
  const rewards = ["خدي بريك 10 دقايق ☕", "اشربي كوباية مية 💧", "استغفري 33 مرة 📿", "ابعتيلي رسالة دلوقتي ❤️", "اسمعي أغنية إهدى 🎵", "قومي مددي جسمك 2 دقيقة 🌿"];
  let deg = 0;
  document.getElementById("spinBtn").addEventListener("click", () => {
    deg += 1080 + Math.floor(Math.random() * 360);
    document.getElementById("luckyWheel").style.transform = `rotate(${deg}deg)`;
    setTimeout(() => {
      const r = rewards[Math.floor(Math.random() * rewards.length)];
      document.getElementById("wheelResult").textContent = `طلعلك: ${r}`; playTick();
    }, 3500);
  });

  /* ===== 19. Connect the Stars Mini Game ===== */
  const cCanvas = document.getElementById("constellationCanvas");
  if (cCanvas) {
    const cCtx = cCanvas.getContext("2d");
    let pts = [];
    cCanvas.addEventListener("click", (e) => {
      const r = cCanvas.getBoundingClientRect();
      pts.push({ x: (e.clientX - r.left) * (cCanvas.width / r.width), y: (e.clientY - r.top) * (cCanvas.height / r.height) });
      cCtx.clearRect(0, 0, cCanvas.width, cCanvas.height);
      cCtx.strokeStyle = "rgba(212,175,55,0.7)"; cCtx.lineWidth = 2;
      cCtx.beginPath();
      pts.forEach((p, i) => (i === 0 ? cCtx.moveTo(p.x, p.y) : cCtx.lineTo(p.x, p.y)));
      cCtx.stroke();
      pts.forEach((p) => { cCtx.fillStyle = "#3ef2b2"; cCtx.beginPath(); cCtx.arc(p.x, p.y, 4, 0, Math.PI * 2); cCtx.fill(); });
      playTick();
    });
    document.getElementById("clearStars").addEventListener("click", () => { pts = []; cCtx.clearRect(0, 0, cCanvas.width, cCanvas.height); });
  }

  /* ===== 20. Polaroid Lightbox ===== */
  const lb = document.getElementById("lightboxModal");
  document.querySelectorAll(".polaroid").forEach((p) => {
    p.addEventListener("click", () => {
      document.getElementById("lightboxImg").src = p.querySelector("img").src;
      document.getElementById("lightboxCaption").textContent = p.dataset.caption;
      lb.hidden = false;
    });
  });
  document.getElementById("closeLightbox").addEventListener("click", () => (lb.hidden = true));

  /* ===== 21. Mood Tracker ===== */
  let moods = JSON.parse(localStorage.getItem("mai_moods") || "[]");
  const renderMoods = () => {
    document.getElementById("moodHistory").innerHTML = moods.slice(-6).map((m) => `<span>${m}</span>`).join("");
  };
  document.querySelectorAll(".m-btn").forEach((b) => {
    b.addEventListener("click", () => {
      moods.push(b.dataset.mood); localStorage.setItem("mai_moods", JSON.stringify(moods));
      renderMoods(); toast(`اتسجل مودك: ${b.dataset.mood}`); playTick();
    });
  });
  renderMoods();

  /* ===== 22. Envelopes Typewriter Effect ===== */
  let twInt = null;
  document.querySelectorAll(".env-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      clearInterval(twInt);
      const box = document.getElementById("typewriterBox"), text = btn.dataset.msg;
      box.textContent = ""; let i = 0;
      twInt = setInterval(() => {
        box.textContent += text[i++];
        if (i >= text.length) clearInterval(twInt);
      }, 38);
      playTick();
    });
  });

  /* ===== 23. Poster Maker, Journal Export & Time Capsule ===== */
  document.getElementById("posterInput").addEventListener("input", (e) => {
    document.getElementById("posterText").textContent = e.target.value || "أنا قدها وهحقق حلمي بإذن الله ✨";
  });
  const journal = document.getElementById("journalText");
  journal.value = localStorage.getItem("mai_journal") || "";
  journal.addEventListener("input", () => localStorage.setItem("mai_journal", journal.value));
  document.getElementById("exportJournal").addEventListener("click", () => {
    const blob = new Blob([journal.value || "لا توجد مذكرات بعد"], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "مذكرات_مي.txt"; a.click();
    toast("تم تحميل مذكراتك 📥");
  });
  const savedCap = localStorage.getItem("mai_capsule");
  if (savedCap) document.getElementById("capsuleStatus").textContent = `🔒 رسالتك مقفولة ومحفوظة ليوم النتيجة 2027!`;
  document.getElementById("saveCapsuleBtn").addEventListener("click", () => {
    const v = document.getElementById("capsuleInput").value.trim();
    if (!v) return;
    localStorage.setItem("mai_capsule", v);
    document.getElementById("capsuleStatus").textContent = `🔒 تم قفل كبسولة الزمن وحفظها ليوم النتيجة!`;
    fireConfetti(); addXP(20, "قفلتِ كبسولة الزمن");
  });

  /* ===== 24. Smart Chatbot ===== */
  const chatWin = document.getElementById("chatWin"), chatBody = document.getElementById("chatBody");
  const replies = {
    "أبدأ بإيه النهاردة؟": "ابدئي بصلاة الفجر/فرضك، وبعدين أمسكي أصعب مادة لمدة 25 دقيقة بومودورو وهتلاقي اليوم فتح معاكي!",
    "أنا خايفة من الامتحان": "الخوف طبيعي عشان أنتِ شاطرة ومهتمة. ادخلي متوكلة على الله وإن شاء الله هتيجي سهلة!",
    "نسيت كل اللي ذاكرته!": "دماغك مش بتنسى، هي بس محتاجة ترتاح 10 دقايق وتراجعي العناوين الرئيسية وهتفتكري كل حاجة."
  };
  document.getElementById("chatFab").addEventListener("click", () => (chatWin.hidden = !chatWin.hidden));
  document.getElementById("chatClose").addEventListener("click", () => (chatWin.hidden = true));
  document.querySelectorAll(".chat-quick button").forEach((b) => {
    b.addEventListener("click", () => {
      const q = b.dataset.q;
      chatBody.innerHTML += `<div class="user-msg">${q}</div>`;
      setTimeout(() => {
        chatBody.innerHTML += `<div class="bot-msg">${replies[q]}</div>`;
        chatBody.scrollTop = chatBody.scrollHeight;
      }, 450);
    });
  });

  /* ===== 25. Emergency Modal ===== */
  const em = document.getElementById("emergencyModal");
  document.getElementById("openEmergency").addEventListener("click", () => (em.hidden = false));
  document.getElementById("closeEmergency").addEventListener("click", () => (em.hidden = true));
  document.getElementById("okEmergency").addEventListener("click", () => (em.hidden = true));

  /* ===== 26. 3D Tilt Effect on Cards ===== */
  document.querySelectorAll(".tilt-card").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(800px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
    });
    card.addEventListener("mouseleave", () => (card.style.transform = ""));
  });
});