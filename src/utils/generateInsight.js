/**
 * Generates structured cognitive analysis text for the results dashboard.
 * @param {Object} stats - Stats object returned by analyseLog
 * @param {String} movieTitle - Title of the movie watched
 * @returns {String} Insight text
 */
export function generateInsight(stats, movieTitle) {
  if (!stats || stats.totalReadings === 0) {
    return "No tracking data is available to draw insights.";
  }

  const { dominantEmotion, swings, emotionBreakdown } = stats;

  const EMOTION_MAP = {
    happy: {
      name: "Joy",
      desc: "stimulated your brain's dopamine pathways (nucleus accumbens), creating active engagement and cognitive pleasure. This suggests you found the film emotionally uplifting or highly entertaining."
    },
    fearful: {
      name: "Fear",
      desc: "triggered your amygdala, inducing a sustained physiological state of alertness. While normal for thrillers and horror, long periods of fear trigger cortisol release, keeping your neural pathways in a defensive survival state."
    },
    sad: {
      name: "Sadness",
      desc: "engaged your cingulate cortex, the area responsible for processing empathy and social connection. Feeling sadness indicates a high degree of narrative immersion, demonstrating strong emotional intelligence and active theory of mind."
    },
    surprised: {
      name: "Surprise",
      desc: "stimulated your prefrontal cortex through a series of unexpected events. This triggers rapid orientation responses, temporarily spiking neural plasticity as your brain attempts to update its prediction models of the plot."
    },
    angry: {
      name: "Anger",
      desc: "activated your amygdala, indicating friction or frustration. This is often associated with moral outrage at characters or tension with the narrative pacing, prompting cognitive alertness."
    },
    disgusted: {
      name: "Disgust",
      desc: "engaged your insula, which processes visceral responses. This indicates a strong physical reaction to intense scenes, showing that the movie effectively broke through standard visual barriers to trigger somatic responses."
    },
    neutral: {
      name: "Neutral Focus",
      desc: "allowed your prefrontal cortex to remain in a calm, analytical state. This suggests you were observing the movie with rational attention, processing details and structure rather than being overwhelmed by raw feeling."
    }
  };

  const primary = EMOTION_MAP[dominantEmotion] || EMOTION_MAP.neutral;
  
  let opening = `Your screening of "${movieTitle}" was characterized by a dominant state of ${primary.name}. This emotional response ${primary.desc}`;
  
  let swingsText;
  if (swings > 10) {
    swingsText = ` With ${swings} emotional shifts logged, your session represents an emotional rollercoaster. This rapid cognitive switching exercises neural flexibility, keeping your attention highly focused and preventing cognitive fatigue.`;
  } else if (swings > 3) {
    swingsText = ` With ${swings} emotional shifts, your session shows a healthy, moderated cognitive transition across different narrative beats.`;
  } else {
    swingsText = ` The low number of emotional shifts (${swings}) suggests a steady, highly focused cognitive state, indicating either deep analytical focus or a highly singular emotional tone throughout the film.`;
  }

  let secondaryText = "";
  if (emotionBreakdown.length > 1) {
    const second = emotionBreakdown[1];
    const secondaryEmo = EMOTION_MAP[second.emotion];
    if (secondaryEmo) {
      secondaryText = ` Additionally, a secondary emotional layer of ${secondaryEmo.name} (${second.percentage}%) provides cognitive balance, tempering the primary response and encouraging a more complex, reflective post-watch state.`;
    }
  }

  return `${opening}${swingsText}${secondaryText}`;
}
