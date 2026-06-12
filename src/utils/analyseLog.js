/**
 * Processes emotion logs to compute summary statistics, breakdowns, swings, and peaks.
 * @param {Array} emotionLog - Array of entries: { time_s, emotion, confidence, source }
 * @returns {Object} Stats object used by ResultsScreen
 */
export function analyseLog(emotionLog) {
  if (!emotionLog || emotionLog.length === 0) {
    return {
      totalReadings: 0,
      swings: 0,
      dominantEmotion: 'neutral',
      avgConfidence: 0,
      emotionBreakdown: [],
      peaks: []
    };
  }

  const totalReadings = emotionLog.length;

  // 1. Calculate average confidence
  let confidenceSum = 0;
  emotionLog.forEach(entry => {
    confidenceSum += entry.confidence || 0;
  });
  const avgConfidence = Math.round((confidenceSum / totalReadings) * 100);

  // 2. Count swings (emotion shifts)
  let swings = 0;
  for (let i = 1; i < emotionLog.length; i++) {
    if (emotionLog[i].emotion !== emotionLog[i - 1].emotion) {
      swings++;
    }
  }

  // 3. Emotion counts & breakdown
  const emotionCounts = {};
  emotionLog.forEach(entry => {
    const emo = entry.emotion || 'neutral';
    emotionCounts[emo] = (emotionCounts[emo] || 0) + 1;
  });

  // Find dominant emotion
  let dominantEmotion = 'neutral';
  let maxCount = -1;
  Object.entries(emotionCounts).forEach(([emo, count]) => {
    if (count > maxCount) {
      maxCount = count;
      dominantEmotion = emo;
    }
  });

  // Calculate percentages
  const emotionBreakdown = Object.entries(emotionCounts).map(([emotion, count]) => {
    const percentage = Math.round((count / totalReadings) * 100);
    return { emotion, percentage };
  }).sort((a, b) => b.percentage - a.percentage);

  // 4. Find peaks (strong reactions, confidence > 0.7 and not neutral)
  const peaks = emotionLog
    .filter(entry => entry.emotion !== 'neutral' && entry.confidence > 0.65)
    // Avoid listing duplicate consecutive peaks
    .filter((entry, idx, arr) => {
      if (idx === 0) return true;
      return entry.emotion !== arr[idx - 1].emotion || Math.abs(entry.time_s - arr[idx - 1].time_s) > 4;
    })
    .slice(0, 5);

  return {
    totalReadings,
    swings,
    dominantEmotion,
    avgConfidence,
    emotionBreakdown,
    peaks
  };
}
