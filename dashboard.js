function dashboardCourseProgress(course, progress) {
  const total = Array.isArray(course.topics) ? course.topics.length : 0;
  const saved = progress[course.name] || {};
  const viewed = Array.isArray(saved.viewed)
    ? new Set(saved.viewed.filter(index => Number.isInteger(index) && index >= 0 && index < total)).size
    : 0;
  const attempts = Array.isArray(saved.attempts) ? saved.attempts.length : 0;
  return { total, viewed, attempts, percent: total ? Math.round(viewed / total * 100) : 0 };
}

function renderDashboardCourseCards(target, entries, progress) {
  if (!target) return;
  if (!entries.length) {
    target.innerHTML = '<div class="dashboard-empty"><b>No courses saved yet</b>Your course progress will appear here after you save a course.<button class="primary" type="button" data-action="go-create">Create a course</button></div>';
    return;
  }
  target.innerHTML = entries.map(({ course, index }) => {
    const stats = dashboardCourseProgress(course, progress);
    const name = esc(course.name);
    return `<article class="course-card">
      <div class="course-card-head">
        <button class="course-title" type="button" data-course-index="${index}" aria-label="Open ${name}">${name}</button>
        <span class="course-topic-count">${stats.total} ${stats.total === 1 ? "topic" : "topics"}</span>
      </div>
      <div class="course-progress-label"><span>${stats.viewed} of ${stats.total} topics reviewed</span><strong>${stats.percent}%</strong></div>
      <div class="course-progress-track" role="progressbar" aria-label="${name} progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${stats.percent}"><span style="width:${stats.percent}%"></span></div>
      <button class="secondary" type="button" data-course-index="${index}" aria-label="Continue learning: ${name}">Continue</button>
    </article>`;
  }).join("");
  target.querySelectorAll("[data-course-index]").forEach(button => {
    button.addEventListener("click", () => openCourse(Number(button.dataset.courseIndex)));
  });
}

function renderDashboard() {
  const courses = getCourses();
  const progress = allProgress();
  const entries = courses.map((course, index) => ({ course, index }));
  const totals = entries.reduce((result, { course }) => {
    const stats = dashboardCourseProgress(course, progress);
    result.topics += stats.total;
    result.viewed += stats.viewed;
    result.attempts += stats.attempts;
    return result;
  }, { topics: 0, viewed: 0, attempts: 0 });
  const percent = totals.topics ? Math.round(totals.viewed / totals.topics * 100) : 0;

  $("courseStat").textContent = courses.length;
  $("topicStat").textContent = totals.topics;
  $("reviewedStat").textContent = totals.viewed;
  $("learningProgressPercent").textContent = percent + "%";
  $("pulseAttemptCount").textContent = totals.attempts;
  $("learningProgressBar").style.width = percent + "%";
  $("progressRing").style.setProperty("--progress", percent + "%");
  $("progressRing").setAttribute("aria-label", percent + "% of saved topics reviewed");

  renderDashboardCourseCards($("recentCourses"), entries.slice(0, 3), progress);
  renderDashboardCourseCards($("saved"), entries, progress);
  renderDashboardCourseCards($("pulseCourses"), entries, progress);
}

const originalDashboardRender = render;
render = function () {
  originalDashboardRender();
  renderDashboard();
};

const originalShowView = showView;
showView = function (view) {
  if (view === "learningPulse") renderDashboard();
  originalShowView(view);
  if (view === "learningPulse") {
    document.querySelectorAll(".mobile-nav [data-view]").forEach(button => {
      button.classList.toggle("active", button.dataset.view === "home");
    });
  }
};

function continueLearning() {
  const courses = getCourses();
  if (!courses.length) {
    showView("create");
    return;
  }
  const progress = allProgress();
  const nextIndex = courses.findIndex(course => {
    const stats = dashboardCourseProgress(course, progress);
    return stats.total > 0 && stats.viewed < stats.total;
  });
  openCourse(nextIndex < 0 ? 0 : nextIndex);
}

document.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  if (button.dataset.action === "continue-learning") continueLearning();
  if (button.dataset.action === "go-create") showView("create");
});

render();
