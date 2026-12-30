import { esc } from '../core/escape.js';
import { svgIcon } from '../core/uiAssets.js';
import { getScopedDailySummaries } from '../core/studyEvents.js';

// A college with no courses must not inherit all subjects from the global fallback.
export function panelSummaries(ids, options) {
  if (ids?.length === 0) return {};
  return getScopedDailySummaries(ids, options);
}

export function pageHeading(title, context, action = '') {
  return `<div class="studyHeading">
    <div><h1>${esc(title)}</h1>${context ? `<span>${esc(context)}</span>` : ''}</div>
    ${action}
  </div>`;
}

export function studyLink(college, tab, text, icon = 'next') {
  const path = college ? `college/${encodeURIComponent(college.id)}/${tab}` : tab;
  return `<a href="#/${path}" class="studyLink">${svgIcon(icon)}${esc(text)}</a>`;
}

export function measure(label, value, note = '') {
  return `<div class="studyMeasure"><dt>${esc(label)}</dt><dd>${esc(String(value))}</dd>${
    note ? `<dd class="measureNote">${esc(note)}</dd>` : ''
  }</div>`;
}

export function progressTrack(percent) {
  const safe = Math.min(100, Math.max(0, Number(percent) || 0));
  return `<span class="studyTrack" aria-hidden="true"><i style="width:${safe}%"></i></span>`;
}

// Some question banks include the type already shown by the surrounding view.
export function questionStem(question) {
  const text = question.q;
  const prefix = '[' + question.t + ']';
  return typeof text === 'string' && text.startsWith(prefix)
    ? text.slice(prefix.length).trimStart() || text
    : text;
}
