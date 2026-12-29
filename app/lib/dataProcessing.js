import { parse } from 'pgn-parser';
import ecoData from './eco.json';

// This will be loaded the first time 
var ecoLookup = {};

export async function importPGN(file) {

    const reader = new FileReader();

    return new Promise((resolve) => {
        reader.onload = (e) => {
            const pgnData = e.target.result.toString();
            const games = parseGames(pgnData);
            resolve(games);
        }
        reader.readAsText(file);            
    });    
}

function parseGames(pgnData) {
    let games = parse(pgnData);
    // Append IDs
    let invalidGames = [];
    for(let i = 0; i < games.length; i++) {
        games[i].id = i;
        if (!games[i].headers || games[i].headers.length === 0) {
            games[i].headers = [];
            console.warn(`Game ${i} has no headers, skipping...`);
            invalidGames.push(i);
            continue; 
        } 
        if (!games[i].moves || games[i].moves.length === 0) {
            console.warn(`Game ${i} has no moves, skipping...`);
            invalidGames.push(i);
            continue; 
        }

    }
    games = games.filter(game => !invalidGames.includes(game.id));
    return games;
 }

export const headerMap = [
    {name: 'White Player', isName: true, sourceHeader: 'White'},
    {name: 'White ELO', isName: false, sourceHeader: 'WhiteElo'},
    {name: 'Black Player', isName: true, sourceHeader: 'Black'},
    {name: 'Black ELO', isName: false, sourceHeader: 'BlackElo'},
    {name: 'Date', isName: false, sourceHeader: 'Date'},
    {name: 'Event', isName: true, sourceHeader: 'Event'},
    {name: 'Round', isName: false, sourceHeader: 'Round'},
    {name: 'Site', isName: true, sourceHeader: 'Site'},
    {name: 'Result', isName: false, sourceHeader: 'Result'},
    {name: 'ECO', isName: false, sourceHeader: 'ECO'},
]

export function tabulateGames(headers, gameList) {
    let tabGames = [];
    for(let i = 0; i < gameList.length; i++) {
        // Each game will have the id and list of tags
        let tabGame = {
            id: gameList[i].id, 
            tags: [],
            opening: '',
        };
        // Add the data from the tags
        for (let j = 0; j < headers.length; j++) {
            const headerField = gameList[i].headers.find(field => field.name === headers[j].sourceHeader);
            if (!headerField) {
                tabGame.tags.push('');
            } else {
                tabGame.tags.push(headerField.value);
            }            
        }
        // Add the opening name
        const ecoHeader = gameList[i].headers.find(field => field.name === 'ECO');
        tabGame.opening = ecoHeader ? getOpeningFromECO(ecoHeader.value) : '{Unknown}';
        // Push to the array
        tabGames.push(tabGame);
    }
    return tabGames;
}

function parseGameDate(game) {
    const dateHeader = game.headers.find(header => header.name === 'Date');
    const match = dateHeader?.value.match(/^(\d{4})([.-])(\d{2})\2(\d{2})$/);
    if (!match) {
        return null;
    }

    const year = Number(match[1]);
    const month = Number(match[3]);
    const day = Number(match[4]);
    const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const daysInMonth = [31, isLeapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (year === 0 || month < 1 || month > 12 || day < 1 || day > daysInMonth[month - 1]) {
        return null;
    }

    return {
        year,
        month,
        isoDate: `${match[1]}-${match[3]}-${match[4]}`,
    };
}

export function getValidGameDates(games) {
    const dates = new Set();
    games.forEach(game => {
        const gameDate = parseGameDate(game);
        if (gameDate) {
            dates.add(gameDate.isoDate);
        }
    });
    return Array.from(dates).sort();
}

export function filterGamesByDateRange(games, startDate, endDate) {
    if (!startDate || !endDate || startDate > endDate) {
        return [];
    }

    return games.filter(game => {
        const gameDate = parseGameDate(game)?.isoDate;
        return gameDate && gameDate >= startDate && gameDate <= endDate;
    });
}

function getMinMaxDates(games) {
    let result = {
        minDate: new Date(),
        maxDate: new Date(0)
    };

    games.forEach(game => {
        const dateField = game.headers.find(header => header.name === 'Date');
        const date = new Date(dateField.value);
        if (date < result.minDate) {
            result.minDate = date;
        }
        if ( date > result.maxDate) {
            result.maxDate = date;
        }
    });
    return result;
}

export function getGamesForPlayer(games, userName) {
    if (!userName) {
        return [];
    }

    return games.filter(game => game.headers.some(header =>
        (header.name === 'White' || header.name === 'Black') && header.value === userName
    ));
}

function getIsUserWhite(game, userName) {
    const whitePlayerHeader = game.headers.find(header => header.name === 'White');
    return whitePlayerHeader?.value === userName;
}

function getGameResult(game, userName) {
    const gameResultHeader = game.headers.find(header => header.name === 'Result');
    const gameResult = gameResultHeader.value;
    const isUserWhite = getIsUserWhite(game, userName);

    if (gameResult === '1/2-1/2') { // Draw
        return 'draw';
    } else if (gameResult === '1-0' && isUserWhite || gameResult === '0-1' && !isUserWhite) { // Win
        return 'win';
    } else { // Loss  | /| || |_
        return 'loss';
    }
}

function getRatingDifferential(game, userName) {
    const isUserWhite = getIsUserWhite(game, userName);


    const whiteEloHeader = game.headers.find(header => header.name === 'WhiteElo');
    const whiteElo = (!whiteEloHeader || whiteEloHeader.value == 'UNR') ? 1200 : parseInt(whiteEloHeader.value); // Default unrated or missing to 1200
    const blackEloHeader = game.headers.find(header => header.name === 'BlackElo');
    const blackElo = (!blackEloHeader || blackEloHeader.value == 'UNR') ? 1200 : parseInt(blackEloHeader.value); // Default unrated or missing to 1200

    if (isUserWhite) {
        return blackElo - whiteElo;
    } else {
        return whiteElo - blackElo;
    }
}

function getRatingDifferentialBand(ratingDifferential) {
    if (ratingDifferential < -300) {
        return 'Less than -300';
    } else if (ratingDifferential < -200) {
        return '-300 to -200';
    } else if (ratingDifferential < -100) {
        return '-200 to -100';
    } else if (ratingDifferential < 0) {
        return '-100 to 0';
    } else if (ratingDifferential < 100) {
        return '0 to 100';
    } else if (ratingDifferential < 200) {
        return '100 to 200';
    } else if (ratingDifferential < 300) {
        return '200 to 300';
    } else {
        return 'Greater than 300';
    }
}

/** @returns {Record<string, { wins: number, draws: number, losses: number }>} */
export function getWinLossByQuarter(games, userName) {
    const winLossByQuarter = {};

    games.forEach(game => {
        const gameDate = parseGameDate(game);
        if (!gameDate) {
            return;
        }
        const quarter = gameDate.year.toString() + "Q" + Math.ceil(gameDate.month / 3).toString();

        // Initialize entry for the quarter if it doesn't exist
        if (!winLossByQuarter[quarter]) {
            winLossByQuarter[quarter] = { wins: 0, losses: 0, draws: 0};
        }

        // Update win/loss/draw counts based on games result
        const gameResult = getGameResult(game, userName);        
        if (gameResult === 'draw') { 
            winLossByQuarter[quarter].draws++;
        } else if (gameResult === 'win') { 
            winLossByQuarter[quarter].wins++;
        } else { 
            winLossByQuarter[quarter].losses++;
        }
    });
    return winLossByQuarter;
}

/** @returns {Record<string, Record<string, { wins: number, draws: number, losses: number }>>} */
export function getWinLossByQuarterRD(games, userName) {
    const winLossByQuarter = {};

    games.forEach(game => {
        const gameDate = parseGameDate(game);
        if (!gameDate) {
            return;
        }
        const quarter = gameDate.year.toString() + "Q" + Math.ceil(gameDate.month / 3).toString();
        const ratingDifferential = getRatingDifferential(game, userName);
        const ratingDifferentialBand = getRatingDifferentialBand(ratingDifferential);   

        if (!winLossByQuarter[quarter]) {
            winLossByQuarter[quarter] = {
                'Less than -300': { wins: 0, losses: 0, draws: 0 },
                '-300 to -200': { wins: 0, losses: 0, draws: 0 },
                '-200 to -100': { wins: 0, losses: 0, draws: 0 },
                '-100 to 0': { wins: 0, losses: 0, draws: 0 },
                '0 to 100': { wins: 0, losses: 0, draws: 0 },
                '100 to 200': { wins: 0, losses: 0, draws: 0 },
                '200 to 300': { wins: 0, losses: 0, draws: 0 },
                'Greater than 300': { wins: 0, losses: 0, draws: 0 }
            };
        }

        // Update win/loss/draw counts based on games result
        const gameResult = getGameResult(game, userName);        
        if (gameResult === 'draw') { 
            winLossByQuarter[quarter][ratingDifferentialBand].draws++;
        } else if (gameResult === 'win') { 
            winLossByQuarter[quarter][ratingDifferentialBand].wins++;
        } else { 
            winLossByQuarter[quarter][ratingDifferentialBand].losses++;
        }
    });
    return winLossByQuarter;
}

/** @returns {Record<string, { wins: number, draws: number, losses: number }>} */
export function getWinLossByColour(games, userName) {
    const winLossByColour = {};

    games.forEach(game => {
        const isUserWhite = getIsUserWhite(game, userName);
        const colour = isUserWhite ? 'White' : 'Black';

        // Initialize entry for the quarter if it doesn't exist
        if (!winLossByColour[colour]) {
            winLossByColour[colour] = { wins: 0, losses: 0, draws: 0};
        }

        // Update win/loss/draw counts based on games result
        const gameResult = getGameResult(game, userName);        
        if (gameResult === 'draw') { 
            winLossByColour[colour].draws++;
        } else if (gameResult === 'win') { 
            winLossByColour[colour].wins++;
        } else { 
            winLossByColour[colour].losses++;
        }
    });
    return winLossByColour;
}

/** @returns {Record<string, Record<string, { wins: number, draws: number, losses: number }>>} */
export function getWinLossByColourECO(games, userName) {
    const winLossByColourECO = { White: {}, Black: {} };

    games.forEach(game => {
        const isUserWhite = getIsUserWhite(game, userName);
        const colour = isUserWhite ? 'White' : 'Black';

        // ECO = Encyclopedia of Chess Openings code
        // TODO: Implement matching moves in json
        const ecoField = game.headers.find(header => header.name === 'ECO');
        if (!ecoField) {
            return; // only tabulate if valid ECO present
        }
        const eco = ecoField.value;

        // Initialize entry for the quarter if it doesn't exist
        if (!winLossByColourECO[colour].hasOwnProperty(eco)) {
            winLossByColourECO[colour][eco] = { wins: 0, losses: 0, draws: 0};
        }

        // Update win/loss/draw counts based on games result
        const gameResult = getGameResult(game, userName);        
        if (gameResult === 'draw') { 
            winLossByColourECO[colour][eco].draws++;
        } else if (gameResult === 'win') { 
            winLossByColourECO[colour][eco].wins++;
        } else { 
            winLossByColourECO[colour][eco].losses++;
        }
    });
    return winLossByColourECO;
}

export function getOpeningFromECO(eco) {
    // Create the lookup if does not exist
    if (Object.keys(ecoLookup).length === 0) {
        populateEcoLookup();
    }
    if (ecoLookup.hasOwnProperty(eco)) {
        return ecoLookup[eco];
    } else {
        return "<Unknown>";
    }
    
}

function populateEcoLookup() {
    // NOTE: This keeps only the "a" or unspecified SCID codes for simplicity
    for(let i = 0; i < ecoData.length; i++) {
        const eco = ecoData[i].eco;
        const scidEco = ecoData[i].scid;
        if (!ecoLookup[eco] && !!scidEco && (scidEco.length == 3 || scidEco.endsWith('a') )) {
            ecoLookup[eco] = ecoData[i].name;
        }
    }
}