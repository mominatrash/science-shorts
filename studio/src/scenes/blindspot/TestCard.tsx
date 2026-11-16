import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BRAND} from '../../lib/anim';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/**
 * هندسة التجربة (بإحداثيات الفيديو 1080×1920):
 * النقطة العمياء لكل عين على جهة الأذن، مركزها ~12–15° عن نقطة التركيز، وحوالي 1.5° لتحت،
 * وحجمها ~5.5° عرض × 7.5° طول.
 * - المسافة بين + والنقطة = 750px. على جوال عرض شاشته 6.5–7.5 سم يعني 4.5–5.2 سم،
 *   فالنقطة بتختفي على بُعد ≈ 17–20 سم (لـ15°)، أو لحد ~25 سم (لـ12°).
 * - لأنو المسافة بتتغيّر مع حجم الشاشة، الزوايا ثابتة: 750px ↔ ~15°، فكل الأحجام تحت محسوبة بالدرجات.
 * - قطر النقطة 64px ≈ 1.3° (أصغر بكتير من 5.5°)، فبتختفي كاملة على مدى مسافات واسع.
 * - النقطة أوطى من + بـ60px ≈ 1.2° (مركز النقطة العمياء تحت الأفق بشوي).
 * - خط التجربة التانية بيكمّل 200px (~4°) يمين النقطة و360px (~7°) يسارها: أكبر من نص عرض
 *   النقطة العمياء (~2.75°)، فالخط دايماً طالع من الجهتين، والمخ بيكمّله.
 * - الخلفية حوالين النقطة لون واحد، وما في ولا شي بيتحرك جنبها.
 * - النقطة يسار عمود أزرار تيك توك/إنستغرام (x<930)، والارتفاع y=860 فوق الأزرار.
 */
export const TEST = {y: 860, plusX: 130, dotX: 880, dotDy: 60, dotR: 32, lineFrom: 520, lineTo: 1080};

export const TestCard: React.FC<{line?: boolean; dot?: number; plus?: number; hint?: number; hintText?: string}> = ({line = false, dot = 1, plus = 1, hint = 1, hintText}) => {
  const {y, plusX, dotX, dotDy, dotR, lineFrom, lineTo} = TEST;
  return (
    <AbsoluteFill style={{background: '#151f30'}}>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <g opacity={plus}>
          <rect x={plusX - 36} y={y - 6} width={72} height={12} rx={4} fill="#ffffff" />
          <rect x={plusX - 6} y={y - 36} width={12} height={72} rx={4} fill="#ffffff" />
        </g>
        {line && <rect x={lineFrom} y={y + dotDy - 5} width={lineTo - lineFrom} height={10} fill="#ffffff" opacity={plus} />}
        <circle cx={dotX} cy={y + dotDy} r={dotR} fill={BRAND.orange} opacity={dot} />
      </svg>
      <div dir="rtl" style={{position: 'absolute', left: 60, right: 160, top: 1240, opacity: hint, fontFamily: 'Cairo', textAlign: 'center', color: '#ffffffd9', fontSize: 40, fontWeight: 800, lineHeight: 1.6}}>
        {hintText ?? <>سكّر عينك <span style={{color: BRAND.red}}>اليسار</span><br />ركّز بعينك <span style={{color: BRAND.cyan}}>اليمين</span> على <span style={{color: '#fff'}}>+</span><br />قرّب وبعّد الجوال <span style={{color: BRAND.orange}}>من 15 لـ 25 سم</span></>}
      </div>
    </AbsoluteFill>
  );
};

/** صورة ثابتة للتجربة (للتجريب على الجوال قبل الريندر) */
export const TestCardStill: React.FC<{line?: boolean}> = ({line = false}) => <TestCard line={line} />;
