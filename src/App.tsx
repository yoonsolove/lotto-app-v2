import React, { useState, useEffect } from 'react';

/** 공 색상 */
const getBallColor = (num: number) => {
  if (num <= 10) return 'gold';
  if (num <= 20) return 'deepskyblue';
  if (num <= 30) return 'salmon';
  if (num <= 40) return 'gray';
  return 'green';
};

/** 공통 파서 */
const parseNumbers = (s: string) =>
  s
    .split(',')
    .map(t => parseInt(t.trim(), 10))
    .filter(n => !Number.isNaN(n) && n >= 1 && n <= 45);

function App() {
  /** 기본 상태 */
  const [numbers, setNumbers] = useState<number[]>([]);
  const [history, setHistory] = useState<number[][]>([]);
  const [includeInput, setIncludeInput] = useState('');
  const [excludeInput, setExcludeInput] = useState('');
  const [includedNumbers, setIncludedNumbers] = useState<number[]>([]);
  const [excludedNumbers, setExcludedNumbers] = useState<number[]>([]);
  const [oddCount, setOddCount] = useState<number | null>(null);
  const [evenCount, setEvenCount] = useState<number | null>(null);
  const [lastDigitCount, setLastDigitCount] = useState<number | null>(null);
  const [rangeCount, setRangeCount] = useState<number | null>(null);
  const [sumMin, setSumMin] = useState<number | null>(null);
  const [sumMax, setSumMax] = useState<number | null>(null);
  const [maxConsecutive, setMaxConsecutive] = useState<number | null>(null);

  /** 새 필터(3) + 지난주 전체 제외 */
  const [maxAdjGap, setMaxAdjGap] = useState<number | null>(null);           // 숫자 간 최소/최대 중 '최대 인접 차이' 제한
  const [lastDigitMax, setLastDigitMax] = useState<number | null>(null);     // 동일 끝수 최대 개수
  const [carryOverMode, setCarryOverMode] = useState<'off'|'include'|'exclude'>('off'); // 이월수 포함/제외/미사용
  const [prevDrawInput, setPrevDrawInput] = useState('');                    // 지난 회차 입력 (예: 3,12,21,27,34,42)
  const [prevDrawNums, setPrevDrawNums] = useState<number[]>([]);            // 파싱된 지난 회차 번호
  const [excludeLastWeekAll, setExcludeLastWeekAll] = useState(false);       // 지난주 번호 하나라도 포함되면 탈락

  /** 하루 요약 알림(유지) */
  const [reminderOn, setReminderOn] = useState(true);
  useEffect(() => {
    if (!reminderOn) return;
    const interval = setInterval(() => {
      const now = new Date();
      if (now.getHours() === 23 && now.getMinutes() === 59) {
        alert(`📌 오늘 생성한 번호 수: ${history.length}개`);
      }
    }, 60 * 1000);
    return () => clearInterval(interval);
  }, [reminderOn, history.length]);

  /** 번호 생성 (체크 옵션에 따라 후보 풀 제한) */
  const generateLottoNumbers = () => {
    // 1..45 후보 구성
    let candidates: number[] = [];
    for (let n = 1; n <= 45; n++) candidates.push(n);

    // 지난주 전체 제외 체크되면 후보에서 완전 제거
    if (excludeLastWeekAll && prevDrawNums.length > 0) {
      candidates = candidates.filter(n => !prevDrawNums.includes(n));
    }

    // 이월수 모드가 exclude면 후보에서 제거(강한 제한)
    if (carryOverMode === 'exclude' && prevDrawNums.length > 0) {
      candidates = candidates.filter(n => !prevDrawNums.includes(n));
    }

    if (candidates.length < 6) {
      alert('후보 숫자가 6개 미만입니다. 지난주 번호/설정을 확인해주세요.');
      return;
    }

    const picked = new Set<number>();
    while (picked.size < 6) {
      const idx = Math.floor(Math.random() * candidates.length);
      picked.add(candidates[idx]);
    }
    const sorted = Array.from(picked).sort((a, b) => a - b);
    setNumbers(sorted);
    setHistory([sorted, ...history]);
  };

  /** 복사 */
  const copyToClipboard = () => {
    if (numbers.length > 0) {
      navigator.clipboard.writeText(numbers.join(', '));
      alert('복사 완료!');
    }
  };

  /** 유틸 */
  const getSum = (set: number[]) => set.reduce((a, b) => a + b, 0);
  const getMaxConsecutiveCount = (set: number[]) => {
    let max = 1, curr = 1;
    for (let i = 1; i < set.length; i++) {
      if (set[i] === set[i - 1] + 1) {
        curr += 1;
        max = Math.max(max, curr);
      } else {
        curr = 1;
      }
    }
    return max;
  };
  const countLastDigits = (set: number[]) => new Set(set.map(n => n % 10)).size;
  const countRanges = (set: number[]) => new Set(set.map(n => Math.floor((n - 1) / 10))).size;
  const checkMaxAdjacentGap = (set: number[], limit: number) => {
    for (let i = 1; i < set.length; i++) {
      if (Math.abs(set[i] - set[i - 1]) > limit) return false;
    }
    return true;
  };
  const checkLastDigitMax = (set: number[], max: number) => {
    const cnt: Record<number, number> = {};
    for (const n of set) {
      const d = n % 10;
      cnt[d] = (cnt[d] || 0) + 1;
      if (cnt[d] > max) return false;
    }
    return true;
  };

  /** 필터 적용 */
  const filterSets = (sets: number[][]) =>
    sets.filter(set => {
      // 기본 통계
      const odds = set.filter(n => n % 2 === 1).length;
      const evens = 6 - odds;
      const lastDigits = countLastDigits(set);
      const ranges = countRanges(set);
      const sum = getSum(set);
      const maxSeq = getMaxConsecutiveCount(set);

      // 포함/제외 수
      if (includedNumbers.length > 0 && !includedNumbers.some(n => set.includes(n))) return false;
      if (excludedNumbers.length > 0 && excludedNumbers.some(n => set.includes(n))) return false;


      // 홀짝/ ...
      return true; // 조건 통과
    });   // filterSets 함수 닫힘

  /** 렌더링 */
  return (
    <div style={{ padding: 20 }}>
      <h1>로또앱 v2</h1>
      <button onClick={generateLottoNumbers}>번호 생성</button>
      <button onClick={copyToClipboard}>복사</button>

      {numbers.length > 0 && (
        <div style={{ marginTop: 12 }}>
          {numbers.map(n => (
            <span
              key={n}
              style={{
                display: 'inline-block',
                marginRight: 6,
                padding: '6px 10px',
                borderRadius: '50%',
                background: getBallColor(n),
                color: 'white',
              }}
            >
              {n}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
export default App;
