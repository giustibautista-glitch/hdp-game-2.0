const blackCards = require('../data/blackCards.json');
const whiteCards = require('../data/whiteCards.json');

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function createGameState() {
  return {
    blackDeck: shuffle(blackCards),
    whiteDeck: shuffle(whiteCards),
    round: 0,
    maxRounds: 30,
    pointsToWin: 6,
    judgeIndex: 0,
    currentBlackCard: null,
    submissions: {},
    shuffledSubmissions: [],
    phase: 'waiting', // waiting, submitting, judging, roundEnd, gameEnd
    winner: null,
    roundHistory: [],
    usedRandomCard: {},
  };
}

function dealCards(game, players) {
  players.forEach(p => {
    p.hand = [];
    for (let i = 0; i < 10; i++) {
      if (game.whiteDeck.length === 0) game.whiteDeck = shuffle(whiteCards);
      p.hand.push(game.whiteDeck.pop());
    }
    p.score = 0;
    p.isJudge = false;
  });
  game.usedRandomCard = {};
}

function startRound(game, players) {
  game.round++;
  game.submissions = {};
  game.shuffledSubmissions = [];
  game.phase = 'submitting';

  // Pick judge
  const activePlayers = players.filter(p => p.connected !== false);
  if (activePlayers.length === 0) return;
  game.judgeIndex = game.judgeIndex % activePlayers.length;
  activePlayers.forEach((p, i) => {
    p.isJudge = i === game.judgeIndex;
  });

  // Draw black card
  if (game.blackDeck.length === 0) game.blackDeck = shuffle(blackCards);
  game.currentBlackCard = game.blackDeck.pop();

  // Remontada bonus
  const scores = activePlayers.map(p => p.score);
  const maxScore = Math.max(...scores);
  activePlayers.forEach(p => {
    if (!p.isJudge && maxScore - p.score >= 3) {
      if (game.whiteDeck.length === 0) game.whiteDeck = shuffle(whiteCards);
      p.hand.push(game.whiteDeck.pop());
    }
  });
}

function submitCard(game, players, playerId, cardIds) {
  const player = players.find(p => p.id === playerId);
  if (!player || player.isJudge) return { error: 'Invalid player' };
  if (game.submissions[playerId]) return { error: 'Already submitted' };
  const pick = game.currentBlackCard.pick || 1;
  if (!Array.isArray(cardIds)) cardIds = [cardIds];
  if (cardIds.length !== pick) return { error: `Must pick ${pick} card(s)` };

  const cards = cardIds.map(id => player.hand.find(c => c.id === id)).filter(Boolean);
  if (cards.length !== pick) return { error: 'Card not in hand' };

  game.submissions[playerId] = { playerId, cards };
  player.hand = player.hand.filter(c => !cardIds.includes(c.id));
  // Draw replacement cards
  cards.forEach(() => {
    if (game.whiteDeck.length === 0) game.whiteDeck = shuffle(whiteCards);
    player.hand.push(game.whiteDeck.pop());
  });

  return { ok: true };
}

function allSubmitted(game, players) {
  const nonJudges = players.filter(p => !p.isJudge && p.connected !== false);
  return nonJudges.every(p => game.submissions[p.id]);
}

function shuffleSubmissions(game) {
  const entries = Object.values(game.submissions);
  game.shuffledSubmissions = shuffle(entries);
  game.phase = 'judging';
  return game.shuffledSubmissions.map(s => ({ cards: s.cards })); // anonymous
}

function judgePickWinner(game, players, submissionIndex) {
  const sub = game.shuffledSubmissions[submissionIndex];
  if (!sub) return { error: 'Invalid pick' };
  const winner = players.find(p => p.id === sub.playerId);
  if (!winner) return { error: 'Player not found' };

  winner.score++;
  const judge = players.find(p => p.isJudge);

  const historyEntry = {
    round: game.round,
    blackCard: game.currentBlackCard,
    winningCards: sub.cards,
    winner: winner.name,
  };
  game.roundHistory.push(historyEntry);

  // Rotate judge
  const activePlayers = players.filter(p => p.connected !== false);
  const currentJudgeIdx = activePlayers.findIndex(p => p.isJudge);
  game.judgeIndex = (currentJudgeIdx + 1) % activePlayers.length;

  // Check end conditions
  let gameOver = false;
  let gameWinner = null;
  if (winner.score >= game.pointsToWin) {
    gameOver = true;
    gameWinner = winner;
  } else if (game.round >= game.maxRounds) {
    gameOver = true;
    const maxScore = Math.max(...activePlayers.map(p => p.score));
    const topPlayers = activePlayers.filter(p => p.score === maxScore);
    gameWinner = topPlayers.length === 1 ? topPlayers[0] : null; // null = tie
  }

  game.phase = gameOver ? 'gameEnd' : 'roundEnd';

  return {
    ok: true,
    winner,
    historyEntry,
    gameOver,
    gameWinner,
    isTie: gameOver && !gameWinner,
  };
}

function useRandomCard(game, players, playerId) {
  if (game.usedRandomCard[playerId]) return { error: 'Already used' };
  const player = players.find(p => p.id === playerId);
  if (!player || player.hand.length === 0) return { error: 'No cards' };

  const replaceIndex = Math.floor(Math.random() * player.hand.length);
  if (game.whiteDeck.length === 0) game.whiteDeck = shuffle(whiteCards);
  player.hand[replaceIndex] = game.whiteDeck.pop();
  game.usedRandomCard[playerId] = true;
  return { ok: true, newCard: player.hand[replaceIndex] };
}

module.exports = {
  createGameState,
  dealCards,
  startRound,
  submitCard,
  allSubmitted,
  shuffleSubmissions,
  judgePickWinner,
  useRandomCard,
};
