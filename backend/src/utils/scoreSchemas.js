/**
 * Sport-specific score schema definitions and validators.
 */

const SCORE_TEMPLATES = {
  Cricket: {
    innings: [
      {
        team: 'TEAM_A',
        runs: 0,
        wickets: 0,
        overs: 0,
        balls: 0,
        extras: 0,
        batsmen: [],
        bowlers: [],
      },
      {
        team: 'TEAM_B',
        runs: 0,
        wickets: 0,
        overs: 0,
        balls: 0,
        extras: 0,
        batsmen: [],
        bowlers: [],
      },
    ],
    currentInnings: 0,
    result: null,
  },

  Football: {
    teamA: { goals: 0, fouls: 0, yellowCards: 0, redCards: 0, shots: 0 },
    teamB: { goals: 0, fouls: 0, yellowCards: 0, redCards: 0, shots: 0 },
    half: 1,
    minute: 0,
    result: null,
  },

  Basketball: {
    teamA: { points: 0, quarters: [0, 0, 0, 0], rebounds: 0, assists: 0 },
    teamB: { points: 0, quarters: [0, 0, 0, 0], rebounds: 0, assists: 0 },
    currentQuarter: 1,
    result: null,
  },

  Badminton: {
    sets: [{ playerA: 0, playerB: 0 }],
    currentSet: 1,
    maxSets: 3,
    result: null,
  },

  Tennis: {
    sets: [{ playerA: 0, playerB: 0, games: [{ playerA: 0, playerB: 0 }] }],
    currentSet: 1,
    maxSets: 3,
    result: null,
  },

  'Table Tennis': {
    sets: [{ playerA: 0, playerB: 0 }],
    currentSet: 1,
    maxSets: 5,
    pointsToWin: 11,
    result: null,
  },

  Boxing: {
    rounds: [{ fighterA: 0, fighterB: 0, knockdowns: { a: 0, b: 0 } }],
    currentRound: 1,
    maxRounds: 12,
    result: null,
    method: null, // KO, TKO, Decision, etc.
  },

  Karate: {
    rounds: [{ fighterA: 0, fighterB: 0, warnings: { a: 0, b: 0 } }],
    currentRound: 1,
    maxRounds: 3,
    result: null,
  },

  Judo: {
    ippon: { a: 0, b: 0 },
    wazaAri: { a: 0, b: 0 },
    shido: { a: 0, b: 0 },
    goldenScore: false,
    result: null,
  },

  Swimming: {
    lanes: [],
    event: '',
    result: null,
  },

  Skating: {
    participants: [],
    event: '',
    result: null,
  },

  Squash: {
    sets: [{ playerA: 0, playerB: 0 }],
    currentSet: 1,
    maxSets: 5,
    pointsToWin: 11,
    result: null,
  },
};

function getScoreTemplate(sportName) {
  return JSON.parse(JSON.stringify(SCORE_TEMPLATES[sportName] || {}));
}

function validateScoreUpdate(sportName, scoreData) {
  // Basic structure validation
  if (!scoreData || typeof scoreData !== 'object') {
    return { valid: false, error: 'Score data must be an object' };
  }

  const template = SCORE_TEMPLATES[sportName];
  if (!template) {
    return { valid: true }; // Unknown sport, accept any valid JSON
  }

  return { valid: true };
}

module.exports = {
  SCORE_TEMPLATES,
  getScoreTemplate,
  validateScoreUpdate,
};
