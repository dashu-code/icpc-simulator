(function (globalScope) {
  'use strict';

  function snapshot(events, now, teamCount, problemCount, freezeAt = Infinity) {
    const teams = [];
    for (let id = 0; id < teamCount; id += 1) {
      const cells = [];
      for (let p = 0; p < problemCount; p += 1) {
        cells.push({
          wrong: 0,
          ac: null,
          first: false,
          pending: 0,
          attempts: 0,
        });
      }
      teams.push({
        id: id,
        solved: 0,
        penalty: 0,
        last: 0,
        rank: 0,
        cells: cells,
      });
    }

    const problems = [];
    for (let p = 0; p < problemCount; p += 1) {
      problems.push({
        solved: 0,
        attempts: 0,
        first: null,
      });
    }

    const log = [];

    for (let i = 0; i < events.length; i += 1) {
      const event = events[i];
      if (event.t > now) {
        break;
      }

      const team = teams[event.team];
      const problem = problems[event.p];
      const cell = team.cells[event.p];

      if (cell.ac !== null) {
        continue;
      }

      if (event.t >= freezeAt) {
        cell.pending += 1;
        cell.attempts += 1;
        problem.attempts += 1;
        log.push({
          t: event.t,
          team: event.team,
          p: event.p,
          v: '?',
          first: false,
        });
        continue;
      }

      cell.attempts += 1;
      problem.attempts += 1;

      if (event.v === 'AC') {
        const minute = Math.floor(event.t / 60);
        const isFirst = problem.first === null;

        cell.ac = event.t;
        team.solved += 1;
        team.penalty += minute + 20 * cell.wrong;
        team.last = minute;
        problem.solved += 1;

        if (isFirst) {
          problem.first = event.team;
          cell.first = true;
        }

        log.push({
          t: event.t,
          team: event.team,
          p: event.p,
          v: 'AC',
          first: isFirst,
        });
      } else {
        if (event.v !== 'CE') {
          cell.wrong += 1;
        }
        log.push({
          t: event.t,
          team: event.team,
          p: event.p,
          v: event.v,
          first: false,
        });
      }
    }

    const order = teams.map(function (team) {
      return team.id;
    });

    order.sort(function (a, b) {
      const teamA = teams[a];
      const teamB = teams[b];

      if (teamA.solved !== teamB.solved) {
        return teamB.solved - teamA.solved;
      }
      if (teamA.penalty !== teamB.penalty) {
        return teamA.penalty - teamB.penalty;
      }
      if (teamA.last !== teamB.last) {
        return teamA.last - teamB.last;
      }
      return a - b;
    });

    for (let i = 0; i < order.length; i += 1) {
      const team = teams[order[i]];
      if (i === 0) {
        team.rank = 1;
        continue;
      }

      const previous = teams[order[i - 1]];
      if (
        team.solved === previous.solved &&
        team.penalty === previous.penalty &&
        team.last === previous.last
      ) {
        team.rank = previous.rank;
      } else {
        team.rank = i + 1;
      }
    }

    return {
      teams: teams,
      order: order,
      problems: problems,
      log: log,
    };
  }

  const api = { snapshot: snapshot };

  globalScope.ContestScore = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
