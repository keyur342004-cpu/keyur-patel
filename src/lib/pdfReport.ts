import { jsPDF } from 'jspdf';
import type { ChallengeState } from '../types/app';
import { getPhoto } from './photoDb';
import { formatPace, getCompletedDaysCount } from './utils';

export async function generateTransformationPdf(state: ChallengeState): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  let y = 18;

  // Obsidian header banner
  doc.setFillColor(8, 8, 8);
  doc.rect(0, 0, pageWidth, 42, 'F');
  doc.setFillColor(32, 201, 151);
  doc.rect(margin, 33, 36, 1.8, 'F');

  doc.setTextColor(245, 245, 247);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('75 HARD', margin, 19);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(158, 163, 174);
  doc.text('FINAL TRANSFORMATION REPORT', margin, 27);

  const reportMeta = `${state.profile.name}  ·  ${state.mode === 'original' ? 'Original 75 Hard' : 'Modified Challenge'}  ·  ${new Date().toLocaleDateString()}`;
  doc.setTextColor(200, 205, 214);
  doc.setFontSize(9);
  doc.text(reportMeta, pageWidth - margin, 27, { align: 'right' });

  y = 54;

  // Key metrics summary
  const completedDays = getCompletedDaysCount(state);
  const completionRate = Math.round((completedDays / 75) * 100);
  const allDays = Object.values(state.days);
  const totalPages = allDays.reduce(
    (sum, d) => sum + d.readingEntries.reduce((rs, r) => rs + r.pagesRead, 0),
    0
  );
  const totalStudyHours = allDays.reduce((sum, d) => sum + d.studyHours, 0);
  const totalRunsKm = state.runningLogs.reduce((sum, r) => sum + r.distanceKm, 0);
  const bestPace = state.runningLogs.length
    ? Math.min(...state.runningLogs.map((r) => r.paceMinPerKm))
    : 0;

  const sortedMeasurements = [...state.measurements].sort((a, b) => a.dayNumber - b.dayNumber);
  const startWeight = sortedMeasurements[0]?.weightKg ?? state.profile.startingWeightKg;
  const endWeight = sortedMeasurements[sortedMeasurements.length - 1]?.weightKg ?? startWeight;
  const weightDelta = endWeight - startWeight;

  const kpis = [
    { label: 'Days Completed', value: `${completedDays} / 75 (${completionRate}%)` },
    { label: 'Longest Streak', value: `${state.longestStreak} days` },
    { label: 'Weight Change', value: `${weightDelta >= 0 ? '+' : ''}${weightDelta.toFixed(1)} kg` },
    { label: 'Pages Read', value: `${totalPages} pages` },
    { label: 'Study Hours', value: `${totalStudyHours.toFixed(1)} hrs` },
    { label: 'Distance Run', value: `${totalRunsKm.toFixed(1)} km` },
  ];

  doc.setTextColor(18, 18, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Executive Summary', margin, y);
  y += 6;

  const colW = (pageWidth - margin * 2 - 8) / 3;
  kpis.forEach((kpi, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = margin + col * (colW + 4);
    const boxY = y + row * 20;
    doc.setFillColor(244, 245, 247);
    doc.roundedRect(x, boxY, colW, 16, 2, 2, 'F');
    doc.setTextColor(100, 106, 118);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(kpi.label, x + 4, boxY + 6);
    doc.setTextColor(15, 20, 24);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(kpi.value, x + 4, boxY + 12);
  });

  y += 48;

  // Body measurements table
  doc.setTextColor(18, 18, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Body Measurements Progression', margin, y);
  y += 6;

  if (sortedMeasurements.length > 0) {
    const first = sortedMeasurements[0];
    const last = sortedMeasurements[sortedMeasurements.length - 1];
    const rows: [string, string, string, string][] = [
      ['Weight (kg)', first.weightKg.toFixed(1), last.weightKg.toFixed(1), `${(last.weightKg - first.weightKg >= 0 ? '+' : '')}${(last.weightKg - first.weightKg).toFixed(1)}`],
      ['Chest (cm)', first.chestCm?.toFixed(1) ?? '-', last.chestCm?.toFixed(1) ?? '-', first.chestCm && last.chestCm ? `${(last.chestCm - first.chestCm >= 0 ? '+' : '')}${(last.chestCm - first.chestCm).toFixed(1)}` : '-'],
      ['Waist (cm)', first.waistCm?.toFixed(1) ?? '-', last.waistCm?.toFixed(1) ?? '-', first.waistCm && last.waistCm ? `${(last.waistCm - first.waistCm >= 0 ? '+' : '')}${(last.waistCm - first.waistCm).toFixed(1)}` : '-'],
      ['Arms (cm)', first.armsCm?.toFixed(1) ?? '-', last.armsCm?.toFixed(1) ?? '-', first.armsCm && last.armsCm ? `${(last.armsCm - first.armsCm >= 0 ? '+' : '')}${(last.armsCm - first.armsCm).toFixed(1)}` : '-'],
      ['Thighs (cm)', first.thighsCm?.toFixed(1) ?? '-', last.thighsCm?.toFixed(1) ?? '-', first.thighsCm && last.thighsCm ? `${(last.thighsCm - first.thighsCm >= 0 ? '+' : '')}${(last.thighsCm - first.thighsCm).toFixed(1)}` : '-'],
    ];
    doc.setFontSize(9);
    doc.setFillColor(235, 238, 242);
    doc.rect(margin, y, pageWidth - margin * 2, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.text('Metric', margin + 3, y + 5);
    doc.text(`Start (Day ${first.dayNumber})`, margin + 62, y + 5);
    doc.text(`Latest (Day ${last.dayNumber})`, margin + 108, y + 5);
    doc.text('Delta', pageWidth - margin - 3, y + 5, { align: 'right' });
    y += 7;
    doc.setFont('helvetica', 'normal');
    rows.forEach((row, idx) => {
      if (idx % 2 === 1) {
        doc.setFillColor(249, 250, 251);
        doc.rect(margin, y, pageWidth - margin * 2, 7, 'F');
      }
      doc.setTextColor(35, 40, 48);
      doc.text(row[0], margin + 3, y + 5);
      doc.text(row[1], margin + 62, y + 5);
      doc.text(row[2], margin + 108, y + 5);
      doc.text(row[3], pageWidth - margin - 3, y + 5, { align: 'right' });
      y += 7;
    });
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 106, 118);
    doc.text('No body measurements recorded yet.', margin, y + 4);
    y += 8;
  }

  y += 10;

  // Strength & Running Progression
  doc.setTextColor(18, 18, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Strength Personal Records & Running', margin, y);
  y += 6;

  const prs = new Map<string, number>();
  state.gymLogs.forEach((log) => {
    const prev = prs.get(log.exercise) ?? 0;
    if (log.bestWeightKg > prev) prs.set(log.exercise, log.bestWeightKg);
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  if (prs.size > 0) {
    Array.from(prs.entries()).slice(0, 6).forEach(([exercise, bestKg]) => {
      doc.setTextColor(35, 40, 48);
      doc.text(`${exercise}: ${bestKg.toFixed(1)} kg PR`, margin, y + 4);
      y += 5.5;
    });
  } else {
    doc.setTextColor(100, 106, 118);
    doc.text('No gym strength records logged yet.', margin, y + 4);
    y += 6;
  }
  doc.setTextColor(35, 40, 48);
  doc.text(
    bestPace > 0
      ? `Running Summary: ${state.runningLogs.length} runs logged · ${totalRunsKm.toFixed(1)} km total · Best pace ${formatPace(bestPace)}`
      : 'Running Summary: No runs logged yet.',
    margin,
    y + 5
  );
  y += 14;

  // Achievements & Lessons Learned
  doc.setTextColor(18, 18, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Personal Achievements & Lessons Learned', margin, y);
  y += 6;

  const achievements = allDays
    .filter((d) => d.journal?.achievement)
    .sort((a, b) => a.dayNumber - b.dayNumber)
    .slice(-4);
  const lessons = allDays
    .filter((d) => d.journal?.learned)
    .sort((a, b) => a.dayNumber - b.dayNumber)
    .slice(-4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  if (achievements.length > 0) {
    achievements.forEach((d) => {
      const lines = doc.splitTextToSize(`Day ${d.dayNumber} Win: ${d.journal!.achievement}`, pageWidth - margin * 2);
      doc.text(lines, margin, y + 3);
      y += lines.length * 4.5 + 1;
    });
  } else {
    doc.setTextColor(100, 106, 118);
    doc.text('Log daily journal entries to capture achievements in this report.', margin, y + 3);
    y += 6;
  }

  y += 3;
  if (lessons.length > 0) {
    doc.setTextColor(35, 40, 48);
    lessons.forEach((d) => {
      const lines = doc.splitTextToSize(`Day ${d.dayNumber} Lesson: ${d.journal!.learned}`, pageWidth - margin * 2);
      doc.text(lines, margin, y + 3);
      y += lines.length * 4.5 + 1;
    });
  }

  // Before and after photos on page 2 if available
  const photoDays = Object.values(state.days)
    .filter((d) => d.progressPhotoId)
    .sort((a, b) => a.dayNumber - b.dayNumber);
  const bodyPhotos = sortedMeasurements.filter((m) => m.photoId);

  const firstPhotoId = bodyPhotos[0]?.photoId ?? photoDays[0]?.progressPhotoId;
  const lastPhotoId =
    bodyPhotos[bodyPhotos.length - 1]?.photoId ?? photoDays[photoDays.length - 1]?.progressPhotoId;

  if (firstPhotoId) {
    const beforeData = await getPhoto(firstPhotoId);
    const afterData = lastPhotoId && lastPhotoId !== firstPhotoId ? await getPhoto(lastPhotoId) : null;
    if (beforeData) {
      doc.addPage();
      doc.setFillColor(8, 8, 8);
      doc.rect(0, 0, pageWidth, 24, 'F');
      doc.setTextColor(245, 245, 247);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('Before & After Visual Progress', margin, 15);

      const imgW = (pageWidth - margin * 2 - 8) / 2;
      try {
        doc.addImage(beforeData, 'JPEG', margin, 36, imgW, imgW * 1.25);
        doc.setTextColor(40, 45, 55);
        doc.setFontSize(10);
        doc.text('Starting Check-In', margin, 36 + imgW * 1.25 + 6);
      } catch {
        // Skip invalid image safely
      }
      if (afterData) {
        try {
          doc.addImage(afterData, 'JPEG', margin + imgW + 8, 36, imgW, imgW * 1.25);
          doc.text('Latest Check-In', margin + imgW + 8, 36 + imgW * 1.25 + 6);
        } catch {
          // Skip invalid image safely
        }
      }
    }
  }

  // Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(130, 136, 148);
    doc.text(`75 HARD – Transformation Tracker  ·  Page ${i} of ${pageCount}`, pageWidth / 2, 288, {
      align: 'center',
    });
  }

  doc.save(`75-HARD-Transformation-Report-Day-${state.currentDay}.pdf`);
}
