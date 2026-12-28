/**
 * Student Identity Selector Modal (Grade -> College -> Major)
 * Lets a student pick their grade, college, and major once to automatically
 * scope Today's Plan, Course Directory, Review Center, Stats, and Settings.
 */
import { GRADES, COLLEGES, getSubjectsByCollege } from '../subjects/registry.js';
import {
  loadUserProfile,
  saveUserProfile,
  clearUserProfile,
  hasUserProfile,
  getSelectableMajors,
  getScopedSubjectsForCollege
} from '../core/userProfile.js';
import { esc } from '../core/render.js';

export function openIdentityModal({ onSaved, onCleared, onNotify } = {}) {
  const existing = document.getElementById('identityDialog');
  if (existing) existing.remove();

  const current = loadUserProfile();
  const state = {
    gradeId: current.gradeId || GRADES[0]?.id || '',
    collegeId: current.collegeId || COLLEGES[0]?.id || '',
    majorId: current.majorId || ''
  };

  const dlg = document.createElement('dialog');
  dlg.id = 'identityDialog';
  dlg.className = 'identityDialog';

  function renderBody() {
    const majors = getSelectableMajors(state.collegeId);
    if (state.majorId && !majors.some((m) => m.id === state.majorId)) {
      state.majorId = '';
    }
    const previewSubjects = getScopedSubjectsForCollege(state.collegeId, state);
    const generalShortNames = getSubjectsByCollege(state.collegeId)
      .filter((s) => s.majorId === 'general')
      .map((s) => s.shortName)
      .join('/');
    const hasExisting = hasUserProfile(current);

    dlg.innerHTML = `
      <div class="between identityDlgHead">
        <div>
          <h2 style="margin:0;font-size:18px">🎓 设置我的学生身份</h2>
          <small class="muted">选好年级、学院与专业后，系统会自动为你匹配对应必修课与通用课</small>
        </div>
        <button type="button" class="closeBtn" id="idDlgClose">关闭</button>
      </div>

      <div class="identityDlgBody">
        <div class="idStepBlock">
          <div class="idStepLabel">① 选择当前年级 / 学期</div>
          <div class="idOptionGrid">
            ${GRADES.map(
              (g) => `
              <button type="button" class="idOptionCard ${state.gradeId === g.id ? 'on' : ''}" data-pick-grade="${esc(g.id)}">
                <strong>${esc(g.name)}</strong>
                <small>当前学期全部题库</small>
              </button>`
            ).join('')}
          </div>
        </div>

        <div class="idStepBlock">
          <div class="idStepLabel">② 选择所属学院</div>
          <div class="idOptionGrid">
            ${COLLEGES.map(
              (c) => `
              <button type="button" class="idOptionCard ${state.collegeId === c.id ? 'on' : ''}" data-pick-college="${esc(c.id)}">
                <div class="row" style="gap:6px">
                  <span class="courseCollegePill" style="--col-bg:${c.theme.brandSoft};--col-fg:${c.theme.brandDark};--col-bd:${c.theme.brandBorder}">${esc(c.badge)}</span>
                  <strong>${esc(c.name)}</strong>
                </div>
                <small>${esc(c.majors?.length ? `已细分 ${c.majors.filter((m) => !m.isGeneral).length} 个专业 + 通用课` : '当前统一展示本院全部大二上课程')}</small>
              </button>`
            ).join('')}
          </div>
        </div>

        <div class="idStepBlock">
          <div class="idStepLabel">③ 选择专业方向</div>
          ${
            majors.length
              ? `<div class="idOptionGrid">
                  ${majors
                    .map(
                      (m) => `
                      <button type="button" class="idOptionCard ${state.majorId === m.id ? 'on' : ''}" data-pick-major="${esc(m.id)}">
                        <strong>${esc(m.name)}</strong>
                        <small>${esc(
                          generalShortNames
                            ? `自动包含本专业课 + 通用课（${generalShortNames}）`
                            : '自动包含本专业课 + 本院通用课'
                        )}</small>
                      </button>`
                    )
                    .join('')}
                  <button type="button" class="idOptionCard ${state.majorId === '' ? 'on' : ''}" data-pick-major="">
                    <strong>暂不限专业</strong>
                    <small>查看本院全部课程</small>
                  </button>
                </div>`
              : `<div class="idNoMajorHint">当前所选学院暂未细分专业，将为你自动匹配该院 <b>${esc(
                  GRADES.find((g) => g.id === state.gradeId)?.name || '大二上'
                )}</b> 全部 <b>${previewSubjects.length}</b> 门课程。</div>`
          }
        </div>

        <div class="idPreviewBox">
          <div class="idPreviewTitle">将为你匹配以下 <b>${previewSubjects.length}</b> 门课程（含通用课）：</div>
          <div class="idPreviewChips">
            ${previewSubjects
              .map(
                (s) =>
                  `<span class="idPreviewChip" style="--chip-c:${s.theme.brand}">
                    <b>${esc(s.shortName)}</b>
                    ${s.majorLabel ? `<small>${esc(s.majorId === 'general' ? '通用' : s.majorLabel)}</small>` : ''}
                  </span>`
              )
              .join('')}
          </div>
        </div>
      </div>

      <div class="between identityDlgFoot">
        <div>
          ${
            hasExisting
              ? `<button type="button" class="miniBtn" id="idDlgClear">清除身份</button>`
              : '<small class="muted">随时可在顶部栏重新修改</small>'
          }
        </div>
        <div class="row">
          <button type="button" id="idDlgCancel">取消</button>
          <button type="button" class="primary" id="idDlgSave">保存身份并进入专属大厅 →</button>
        </div>
      </div>
    `;

    dlg.querySelector('#idDlgClose')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#idDlgCancel')?.addEventListener('click', () => dlg.close());
    dlg.querySelectorAll('[data-pick-grade]').forEach((b) => {
      b.addEventListener('click', () => {
        state.gradeId = b.dataset.pickGrade;
        renderBody();
      });
    });
    dlg.querySelectorAll('[data-pick-college]').forEach((b) => {
      b.addEventListener('click', () => {
        if (state.collegeId !== b.dataset.pickCollege) {
          state.collegeId = b.dataset.pickCollege;
          const nextMajors = getSelectableMajors(state.collegeId);
          state.majorId = nextMajors.length ? nextMajors[0].id : '';
          renderBody();
        }
      });
    });
    dlg.querySelectorAll('[data-pick-major]').forEach((b) => {
      b.addEventListener('click', () => {
        state.majorId = b.dataset.pickMajor;
        renderBody();
      });
    });
    dlg.querySelector('#idDlgClear')?.addEventListener('click', () => {
      const empty = clearUserProfile();
      dlg.close();
      onNotify?.('已清除学生身份，已恢复全部课程视图');
      onCleared?.(empty);
    });
    dlg.querySelector('#idDlgSave')?.addEventListener('click', () => {
      const saved = saveUserProfile(state);
      dlg.close();
      onNotify?.('学生身份已保存，已为你切换至专属学习大厅');
      onSaved?.(saved);
    });
  }

  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());

  renderBody();
  document.body.append(dlg);
  dlg.showModal();
}
