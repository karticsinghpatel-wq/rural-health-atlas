import { FACILITY_LABELS, STAFF_LABELS, cellValue, nationalData } from './metrics';
import { fmtInt, fmtPct, fmtSignedPp } from './format';
import { StaffKey, StateRecord } from '../types/data';

function drawChairOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  filled: boolean
) {
  const s = size / 16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineWidth = 1.45;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const drawRoundedRect = (rx: number, ry: number, rw: number, rh: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(rx + r, ry);
    ctx.arcTo(rx + rw, ry, rx + rw, ry + rh, r);
    ctx.arcTo(rx + rw, ry + rh, rx, ry + rh, r);
    ctx.arcTo(rx, ry + rh, rx, ry, r);
    ctx.arcTo(rx, ry, rx + rw, ry, r);
    ctx.closePath();
  };

  if (filled) {
    ctx.fillStyle = '#0F766E';
    ctx.strokeStyle = '#0F766E';
  } else {
    ctx.fillStyle = '#F6F8F5';
    ctx.strokeStyle = '#D1495B';
  }

  // Backrest
  drawRoundedRect(3.5, 1.8, 9, 6.2, 1.6);
  if (filled) ctx.fill();
  ctx.stroke();

  // Seat
  drawRoundedRect(2.5, 9.2, 11, 2.7, 1);
  if (filled) ctx.fill();
  ctx.stroke();

  // Legs
  ctx.beginPath();
  ctx.moveTo(4.4, 12);
  ctx.lineTo(4.4, 14.6);
  ctx.moveTo(11.6, 12);
  ctx.lineTo(11.6, 14.6);
  ctx.stroke();

  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
): number {
  const words = text.split(/\s+/);
  let line = '';
  let lines = 0;
  let curY = y;

  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lines++;
      if (lines >= maxLines) {
        let truncated = line;
        while (ctx.measureText(`${truncated}…`).width > maxWidth && truncated.length > 0) {
          truncated = truncated.slice(0, -1);
        }
        ctx.fillText(`${truncated}…`, x, curY);
        return curY + lineHeight;
      }
      ctx.fillText(line, x, curY);
      curY += lineHeight;
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

export async function generateStateCardBlob(
  state: StateRecord,
  preferredStaff: StaffKey = 'specialists'
): Promise<Blob> {
  if (document.fonts) {
    try {
      await document.fonts.ready;
      await Promise.all([
        document.fonts.load('800 58px "Anek Latin"'),
        document.fonts.load('700 44px "Mukta"'),
        document.fonts.load('500 24px "Mukta"'),
      ]);
    } catch {
      // Fallback to system fonts if font loading throws offline
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D not available');

  const W = 1080;
  const H = 1350;
  const PAD = 72;

  // Background
  ctx.fillStyle = '#F6F8F5';
  ctx.fillRect(0, 0, W, H);

  // Top accent rule
  ctx.fillStyle = '#14213D';
  ctx.fillRect(PAD, 56, W - PAD * 2, 4);

  // Kicker
  ctx.fillStyle = '#434F63';
  ctx.font = '700 20px "Mukta", system-ui, sans-serif';
  ctx.fillText('BUILDINGS CAME UP. DID THE STAFF?  ·  RURAL HEALTH IN INDIA (2005 VS 2025)', PAD, 96);

  // State title
  ctx.fillStyle = '#14213D';
  ctx.font = '800 62px "Anek Latin", system-ui, sans-serif';
  wrapText(ctx, state.name, PAD, 174, W - PAD * 2, 68, 2);

  // Pick cadre to display in chairs (prefer preferredStaff if valid in 2025, else doctors, else first valid)
  const order: StaffKey[] = [preferredStaff, 'specialists', 'doctors', 'nurses', 'pharmacists', 'labTechs', 'radiographers'];
  let chosenKey: StaffKey = preferredStaff;
  for (const k of order) {
    const san25 = cellValue(state.staff[k].y25.san);
    const pos25 = cellValue(state.staff[k].y25.pos);
    if (san25 !== null && san25 > 0 && pos25 !== null) {
      chosenKey = k;
      break;
    }
  }

  const stSeries = state.staff[chosenKey];
  const san25 = cellValue(stSeries.y25.san);
  const pos25 = cellValue(stSeries.y25.pos);
  const san05 = cellValue(stSeries.y05.san);
  const pos05 = cellValue(stSeries.y05.pos);
  const rate25 = san25 && san25 > 0 && pos25 !== null ? (pos25 / san25) * 100 : null;
  const rate05 = san05 && san05 > 0 && pos05 !== null ? (pos05 / san05) * 100 : null;

  // Subtitle / Chair lead sentence
  ctx.fillStyle = '#14213D';
  ctx.font = '600 32px "Mukta", system-ui, sans-serif';
  let cursorY = 266;
  if (rate25 !== null) {
    const filledOf100 = Math.min(100, Math.round(rate25));
    const lead = `In 2025, of every 100 sanctioned ${STAFF_LABELS[chosenKey].phrase} posts, ${filledOf100} are filled (${rate25.toFixed(1)}%).`;
    cursorY = wrapText(ctx, lead, PAD, cursorY, W - PAD * 2, 42, 2);
  } else {
    const lead = `Rural health snapshot for ${state.name} (${state.unitType === 'UT' ? 'Union Territory' : 'State'}).`;
    cursorY = wrapText(ctx, lead, PAD, cursorY, W - PAD * 2, 42, 2);
  }

  // Chairs panel box (quiet 1px hairline)
  const boxTop = cursorY + 18;
  const boxHeight = 520;
  ctx.strokeStyle = 'rgba(20, 33, 61, 0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(PAD, boxTop, W - PAD * 2, boxHeight);

  if (rate25 !== null) {
    const filledCount = Math.max(0, Math.min(100, Math.round(rate25)));
    const chairSize = 36;
    const gap = 8;
    const gridW = 10 * chairSize + 9 * gap; // 432
    const gridX = PAD + 48;
    const gridY = boxTop + 44;

    for (let i = 0; i < 100; i++) {
      const col = i % 10;
      const row = Math.floor(i / 10);
      drawChairOnCanvas(
        ctx,
        gridX + col * (chairSize + gap),
        gridY + row * (chairSize + gap),
        chairSize,
        i < filledCount
      );
    }

    // Right column inside chairs box
    const infoX = gridX + gridW + 52;
    const infoW = W - PAD - 40 - infoX;

    ctx.fillStyle = '#434F63';
    ctx.font = '700 20px "Mukta", system-ui, sans-serif';
    ctx.fillText(STAFF_LABELS[chosenKey].label.toUpperCase(), infoX, boxTop + 78);

    ctx.fillStyle = rate25 >= 50 ? '#0F766E' : '#D1495B';
    ctx.font = '800 92px "Anek Latin", system-ui, sans-serif';
    ctx.fillText(`${filledCount}`, infoX, boxTop + 178);
    const numW = ctx.measureText(`${filledCount}`).width;
    ctx.fillStyle = '#434F63';
    ctx.font = '600 36px "Mukta", system-ui, sans-serif';
    ctx.fillText('/ 100', infoX + numW + 10, boxTop + 178);

    ctx.fillStyle = '#14213D';
    ctx.font = '600 26px "Mukta", system-ui, sans-serif';
    wrapText(
      ctx,
      `${fmtInt(pos25!)} in position of ${fmtInt(san25!)} sanctioned (${rate25.toFixed(1)}%)`,
      infoX,
      boxTop + 236,
      infoW,
      34,
      3
    );

    if (rate05 !== null) {
      const diffPp = rate25 - rate05;
      ctx.fillStyle = '#434F63';
      ctx.font = '500 24px "Mukta", system-ui, sans-serif';
      wrapText(
        ctx,
        `2005 comparison: ${rate05.toFixed(1)}% (${fmtSignedPp(diffPp)})`,
        infoX,
        boxTop + 340,
        infoW,
        32,
        2
      );
    } else if (state.parent2005) {
      ctx.fillStyle = '#434F63';
      ctx.font = '500 22px "Mukta", system-ui, sans-serif';
      wrapText(
        ctx,
        `2005 figure combined in ${state.parent2005 === 'INAP' ? 'undivided Andhra Pradesh' : 'undivided J&K'}.`,
        infoX,
        boxTop + 340,
        infoW,
        30,
        2
      );
    } else {
      ctx.fillStyle = '#434F63';
      ctx.font = '500 22px "Mukta", system-ui, sans-serif';
      wrapText(ctx, '2005 staffing data not available (NA).', infoX, boxTop + 340, infoW, 30, 2);
    }

    // Legend at bottom right of box
    drawChairOnCanvas(ctx, infoX, boxTop + 432, 22, true);
    ctx.fillStyle = '#14213D';
    ctx.font = '500 20px "Mukta", system-ui, sans-serif';
    ctx.fillText('Filled', infoX + 30, boxTop + 450);

    drawChairOnCanvas(ctx, infoX + 112, boxTop + 432, 22, false);
    ctx.fillStyle = '#14213D';
    ctx.fillText('Empty', infoX + 142, boxTop + 450);
  } else {
    ctx.fillStyle = '#434F63';
    ctx.font = '600 32px "Mukta", system-ui, sans-serif';
    wrapText(
      ctx,
      'No rural PHCs/CHCs with sanctioned clinical posts reported in 2025 (NAPP / 0 sanctioned).',
      PAD + 48,
      boxTop + 230,
      W - PAD * 2 - 96,
      44,
      3
    );
  }

  // Three key numbers section
  const kpiTop = boxTop + boxHeight + 48;
  const colW = (W - PAD * 2 - 48) / 3;

  // KPI 1: Sub Centres in Govt buildings
  const scB25T = cellValue(state.buildings.sc.y25.total);
  const scB25G = cellValue(state.buildings.sc.y25.govt);
  const scB05T = cellValue(state.buildings.sc.y05.total);
  const scB05G = cellValue(state.buildings.sc.y05.govt);
  const scPct25 = scB25T && scB25G !== null ? (scB25G / scB25T) * 100 : null;
  const scPct05 = scB05T && scB05G !== null ? (scB05G / scB05T) * 100 : null;

  // KPI 2: PHC Doctors fill rate (or Nurses if doctors NAPP)
  const docSan25 = cellValue(state.staff.doctors.y25.san);
  const docPos25 = cellValue(state.staff.doctors.y25.pos);
  const docRate25 = docSan25 && docSan25 > 0 && docPos25 !== null ? (docPos25 / docSan25) * 100 : null;

  // KPI 3: Total Rural Facilities 2025
  const sc25 = cellValue(state.facilities.sc.y25) ?? 0;
  const phc25 = cellValue(state.facilities.phc.y25) ?? 0;
  const chc25 = cellValue(state.facilities.chc.y25) ?? 0;
  const totalFac25 = sc25 + phc25 + chc25;

  const kpis = [
    {
      label: 'SUB CENTRES IN GOVT BLDG',
      value: scPct25 !== null ? fmtPct(scPct25) : 'NAPP',
      sub:
        scPct25 !== null && scPct05 !== null
          ? `From ${scPct05.toFixed(1)}% in 2005 (${fmtSignedPp(scPct25 - scPct05)})`
          : scB25T
            ? `${fmtInt(scB25G ?? 0)} of ${fmtInt(scB25T)} centres`
            : '0 Sub Centres in 2025',
      color: scPct25 !== null && scPct25 >= 70 ? '#0F766E' : '#14213D',
    },
    {
      label: 'PHC DOCTORS FILLED (2025)',
      value: docRate25 !== null ? fmtPct(docRate25) : 'NAPP',
      sub:
        docRate25 !== null
          ? `${fmtInt(docPos25!)} in position / ${fmtInt(docSan25!)} san.`
          : '0 rural PHCs in 2025',
      color: docRate25 !== null && docRate25 < 65 ? '#D1495B' : '#0F766E',
    },
    {
      label: 'RURAL FACILITIES (2025)',
      value: fmtInt(totalFac25),
      sub: `${fmtInt(sc25)} ${FACILITY_LABELS.sc.short} · ${fmtInt(phc25)} PHCs · ${fmtInt(chc25)} CHCs`,
      color: '#14213D',
    },
  ];

  kpis.forEach((kpi, idx) => {
    const kx = PAD + idx * (colW + 24);
    ctx.fillStyle = '#14213D';
    ctx.fillRect(kx, kpiTop, colW, 2);

    ctx.fillStyle = '#434F63';
    ctx.font = '700 17px "Mukta", system-ui, sans-serif';
    ctx.fillText(kpi.label, kx, kpiTop + 34);

    ctx.fillStyle = kpi.color;
    ctx.font = '800 54px "Anek Latin", system-ui, sans-serif';
    ctx.fillText(kpi.value, kx, kpiTop + 100);

    ctx.fillStyle = '#434F63';
    ctx.font = '500 21px "Mukta", system-ui, sans-serif';
    wrapText(ctx, kpi.sub, kx, kpiTop + 138, colW, 28, 2);
  });

  // Bottom source & one-line caveat
  const footerTop = H - 148;
  ctx.fillStyle = 'rgba(20, 33, 61, 0.16)';
  ctx.fillRect(PAD, footerTop, W - PAD * 2, 2);

  const stateCav = (nationalData.stateCaveats[state.id] ?? [])[0];
  const caveatText = stateCav
    ? `Caveat: ${stateCav}`
    : 'Caveat: Rural areas only (2005 & 2025 endpoints); a filled post does not measure attendance or care quality.';

  ctx.fillStyle = '#8A5600';
  ctx.font = '600 20px "Mukta", system-ui, sans-serif';
  wrapText(ctx, caveatText, PAD, footerTop + 40, W - PAD * 2, 26, 2);

  ctx.fillStyle = '#434F63';
  ctx.font = '500 20px "Mukta", system-ui, sans-serif';
  ctx.fillText(
    'Source: Health Dynamics of India (Infrastructure & Human Resources) 2024–25, MoHFW.',
    PAD,
    H - 42
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode PNG'));
    }, 'image/png');
  });
}
