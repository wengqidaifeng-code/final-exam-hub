import { esc } from '../../core/render.js';
import { isAnswered } from '../../core/judge.js';
import { isOfficialPastPaper } from '../../core/probabilityMotifs.js';

// History is newest first. Match the whole original paper, not a random quiz or a title alone.
export function originalPaperProgress(questions, history) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const sizes = new Map();
  for (const { paper } of questions) {
    if (isOfficialPastPaper(paper)) sizes.set(paper, (sizes.get(paper) || 0) + 1);
  }
  const papers = new Set();
  const missed = [];
  for (const exam of history) {
    const ids = exam.q;
    if (!ids?.length || !exam.marks) continue;
    const paper = byId.get(ids[0])?.paper;
    if (papers.has(paper) || sizes.get(paper) !== ids.length || new Set(ids).size !== ids.length) continue;
    if (!ids.every((id) => byId.get(id)?.paper === paper && exam.marks[id] != null)) continue;
    if (!ids.some((id) => exam.marks[id] > 0 || isAnswered(byId.get(id), exam.a?.[id]))) continue;
    papers.add(paper);
    for (const id of ids) {
      if (exam.marks[id] < (exam.weights?.[id] ?? byId.get(id).w)) missed.push(id);
    }
  }
  return { papers: [...papers], missed };
}

export function mountCourseReview(ctx) {
  const { root, Q, cfg, getDb, CHAPTERS, done, start, go, bar, specialState } = ctx;
  const host = root.querySelector('#courseReview');
  if (!host) return;
  const db = getDb();
  const { papers, missed } = originalPaperProgress(Q, db.history || []);
  const course = Q.filter((q) => q.paper === 'COURSE26');
  const completed = course.filter(done).length;
  const labels = papers.map((p) => p.slice(0, 4) + ' ' + p.slice(-1) + ' 卷');
  host.innerHTML = `
    <section class="chapterCard">
      <div class="between">
        <h2>2026 课件精练</h2>
        <span class="pill blue">已练 ${completed} / ${course.length}</span>
      </div>
      ${bar(completed, course.length)}
      <label class="row">章节
        <select id="courseChapter" style="max-width:100%">
          ${CHAPTERS.map((c) => `<option value="${c.ch}">${esc(c.code)} · ${esc(c.title)}</option>`).join('')}
        </select>
      </label>
      <div id="courseLesson" aria-live="polite"></div>
    </section>
    <section class="chapterCard">
      <div class="between">
        <h2>原卷模考与订正</h2>
        <span class="pill ${papers.length >= 3 ? 'ok' : 'gold'}">已交 ${papers.length} 套 · 目标 3 套</span>
      </div>
      ${bar(papers.length, 3)}
      <p>至少做三套不同的历年原卷。每套交卷后，先重做失分题，再对照解析找出出错的步骤。</p>
      <p><small>${labels.length ? '已交卷　' + esc(labels.join('、')) : '从最近一套开始，限时 120 分钟。空白卷和重复卷不累计。'}</small></p>
      <div class="row">
        <button type="button" class="primary" id="courseExams">${db.exam ? '继续模考' : '选择原卷'} →</button>
        <button type="button" id="courseRetry" ${missed.length ? '' : 'disabled'}>重练失分题（${missed.length}）</button>
      </div>
      <small>失分题取每套原卷最近一次有效交卷的未满分题，含漏答。</small>
    </section>`;
  host.querySelector('#courseExams').onclick = () => go('exams');
  host.querySelector('#courseRetry').onclick = () => start(missed, 0, { taskTitle: '原卷失分题订正' });

  const picker = host.querySelector('#courseChapter');
  picker.value = String(specialState.courseChapter ?? 0);
  function showLesson() {
    const ch = Number(picker.value);
    specialState.courseChapter = ch;
    const { tip, assigned } = cfg.courseReview[ch];
    const drills = course.filter((q) => q.ch === ch);
    const homework = assigned.filter((x) => x.id);
    const missing = assigned.filter((x) => !x.id);
    const panel = host.querySelector('#courseLesson');
    panel.innerHTML = `
      <p>${esc(tip)}</p>
      <p><small>课件指定作业　${homework.map((x) => x.no).join('、')} 题</small></p>
      ${missing.length ? `<p><small>第 ${missing.map((x) => x.no).join('、')} 题缺题干，待补。</small></p>` : ''}
      <div class="row">
        <button type="button" class="primary" id="courseDrill">练例题（${drills.length}）</button>
        <button type="button" id="courseAssigned">做指定作业（${homework.length}）</button>
      </div>`;
    const name = CHAPTERS[ch].code;
    panel.querySelector('#courseDrill').onclick = () => start(drills.map((q) => q.id), 0, { taskTitle: name + '课件精练' });
    panel.querySelector('#courseAssigned').onclick = () => start(homework.map((x) => x.id), 0, { taskTitle: name + '指定作业' });
  }
  picker.onchange = showLesson;
  showLesson();
}
