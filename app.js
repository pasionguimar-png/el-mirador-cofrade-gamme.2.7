(() => {
  "use strict";
  const levels = window.COFRADE_LEVELS || [];
  const $ = (id) => document.getElementById(id);
  const elements = {
    score: $("score"), medals: $("medals"), reset: $("resetProgress"),
    levels: $("levels"), panel: $("gamePanel"), back: $("backToLevels"),
    levelLabel: $("levelLabel"), questionCount: $("questionCount"),
    progressBar: $("progressBar"), category: $("category"),
    questionText: $("questionText"), answers: $("answers"),
    feedback: $("feedback"), next: $("nextQuestion"),
    photoFrame: $("photoFrame"), questionImage: $("questionImage"),
    photoFallback: $("photoFallback"), photoCredit: $("photoCredit")
  };

  const STORAGE_KEY = "miradorCofradeProgressV1";
  let progress = loadProgress();
  let activeLevel = null;
  let questionIndex = 0;
  let answered = false;
  let correctInLevel = 0;

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        score: Number(saved.score) || 0,
        completed: Array.isArray(saved.completed) ? saved.completed : [],
        unlocked: Math.max(1, Number(saved.unlocked) || 1)
      };
    } catch (_) {
      return { score: 0, completed: [], unlocked: 1 };
    }
  }

  function saveProgress() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }

  function updateStats() {
    if (elements.score) elements.score.textContent = progress.score;
    if (elements.medals) elements.medals.textContent = progress.completed.length;
  }

  function renderLevels() {
    if (!elements.levels) return;
    elements.levels.innerHTML = "";
    levels.forEach((level) => {
      const unlocked = level.id <= progress.unlocked || progress.completed.includes(level.id);
      const completed = progress.completed.includes(level.id);
      const card = document.createElement("button");
      card.type = "button";
      card.className = "level-card" + (unlocked ? "" : " locked") + (completed ? " completed" : "");
      card.disabled = !unlocked;
      card.innerHTML = `
        <span class="level-number">${String(level.id).padStart(2, "0")}</span>
        <span class="level-content">
          <strong>${escapeHTML(level.title)}</strong>
          <small>${escapeHTML(level.description)}</small>
        </span>
        <span class="level-status">${completed ? "✓" : (unlocked ? "→" : "🔒")}</span>`;
      card.addEventListener("click", () => startLevel(level.id));
      elements.levels.appendChild(card);
    });
    updateStats();
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    }[char]));
  }

  function startLevel(id) {
    activeLevel = levels.find((level) => level.id === id);
    if (!activeLevel) return;
    questionIndex = 0;
    correctInLevel = 0;
    answered = false;
    elements.panel.classList.remove("hidden");
    elements.levels.classList.add("hidden");
    const intro = document.querySelector(".intro-row");
    if (intro) intro.classList.add("hidden");
    const hero = document.querySelector(".hero");
    if (hero) hero.classList.add("compact");
    renderQuestion();
    elements.panel.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderQuestion() {
    const question = activeLevel.questions[questionIndex];
    answered = false;
    elements.levelLabel.textContent = `Nivel ${activeLevel.id}: ${activeLevel.title}`;
    elements.questionCount.textContent = `Pregunta ${questionIndex + 1}/${activeLevel.questions.length}`;
    elements.progressBar.style.width = `${(questionIndex / activeLevel.questions.length) * 100}%`;
    elements.category.textContent = question.category || "CULTURA COFRADE";
    elements.questionText.textContent = question.question;
    elements.answers.innerHTML = "";
    elements.feedback.className = "feedback hidden";
    elements.feedback.textContent = "";
    elements.next.classList.add("hidden");
    elements.next.textContent = questionIndex === activeLevel.questions.length - 1 ? "Terminar nivel →" : "Continuar →";

    if (question.image) {
      elements.photoFrame.classList.remove("hidden");
      elements.questionImage.src = question.image;
      elements.questionImage.alt = question.imageAlt || "Imagen relacionada con la pregunta";
      elements.questionImage.classList.remove("hidden");
      elements.photoFallback.classList.add("hidden");
      elements.questionImage.onerror = () => {
        elements.questionImage.classList.add("hidden");
        elements.photoFallback.classList.remove("hidden");
      };
    } else {
      elements.photoFrame.classList.add("hidden");
      elements.questionImage.removeAttribute("src");
    }

    question.answers.forEach((answer, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "answer-button";
      button.textContent = answer;
      button.addEventListener("click", () => chooseAnswer(index, button));
      elements.answers.appendChild(button);
    });
  }

  function chooseAnswer(index, selectedButton) {
    if (answered) return;
    answered = true;
    const question = activeLevel.questions[questionIndex];
    const buttons = [...elements.answers.querySelectorAll("button")];
    buttons.forEach((button, i) => {
      button.disabled = true;
      if (i === question.correct) button.classList.add("correct");
      if (i === index && index !== question.correct) button.classList.add("incorrect");
    });

    const isCorrect = index === question.correct;
    if (isCorrect) {
      correctInLevel++;
      progress.score += 10;
      elements.feedback.textContent = `¡Correcto! ${question.explanation || ""}`;
      elements.feedback.className = "feedback correct-feedback";
    } else {
      elements.feedback.textContent = `No es esa respuesta. ${question.explanation || ""}`;
      elements.feedback.className = "feedback incorrect-feedback";
    }
    saveProgress();
    updateStats();
    elements.progressBar.style.width = `${((questionIndex + 1) / activeLevel.questions.length) * 100}%`;
    elements.next.classList.remove("hidden");
  }

  function nextQuestion() {
    if (!answered) return;
    if (questionIndex < activeLevel.questions.length - 1) {
      questionIndex++;
      renderQuestion();
    } else {
      finishLevel();
    }
  }

  function finishLevel() {
    const passed = correctInLevel >= Math.ceil(activeLevel.questions.length * 0.6);
    if (passed) {
      if (!progress.completed.includes(activeLevel.id)) progress.completed.push(activeLevel.id);
      progress.unlocked = Math.max(progress.unlocked, Math.min(levels.length, activeLevel.id + 1));
      saveProgress();
    }
    elements.questionText.textContent = passed ? "¡Nivel superado!" : "¡Buen intento!";
    elements.category.textContent = "RESULTADO";
    elements.answers.innerHTML = "";
    elements.photoFrame.classList.add("hidden");
    elements.feedback.textContent = `Has acertado ${correctInLevel} de ${activeLevel.questions.length} preguntas. ${passed ? "Has desbloqueado el siguiente nivel." : "Necesitas acertar al menos 3 preguntas para superar este nivel. Puedes intentarlo de nuevo."}`;
    elements.feedback.className = "feedback " + (passed ? "correct-feedback" : "incorrect-feedback");
    elements.next.classList.add("hidden");
    const resultButton = document.createElement("button");
    resultButton.type = "button";
    resultButton.className = "primary-button";
    resultButton.textContent = "Volver a los niveles";
    resultButton.addEventListener("click", backToLevels);
    elements.answers.appendChild(resultButton);
    updateStats();
  }

  function backToLevels() {
    activeLevel = null;
    elements.panel.classList.add("hidden");
    elements.levels.classList.remove("hidden");
    const intro = document.querySelector(".intro-row");
    if (intro) intro.classList.remove("hidden");
    const hero = document.querySelector(".hero");
    if (hero) hero.classList.remove("compact");
    renderLevels();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetProgress() {
    if (!window.confirm("¿Seguro que quieres reiniciar todos tus puntos, medallas y niveles desbloqueados?")) return;
    progress = { score: 0, completed: [], unlocked: 1 };
    saveProgress();
    backToLevels();
  }

  if (!elements.levels || !elements.panel || !elements.answers || levels.length === 0) {
    console.error("El Mirador Cofrade: faltan elementos del HTML o no se ha cargado questions.js.");
    if (elements.levels) elements.levels.textContent = "No se han podido cargar los niveles. Comprueba que questions.js está junto a index.html.";
    return;
  }

  elements.next.addEventListener("click", nextQuestion);
  elements.back.addEventListener("click", backToLevels);
  elements.reset.addEventListener("click", resetProgress);
  renderLevels();
})(); 
