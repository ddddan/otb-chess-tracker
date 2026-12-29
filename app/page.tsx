'use client';

import React, { useMemo, useState } from 'react';
 
import Image from "next/image";
import InputFileSelect from "@/app/ui/InputFileSelect";
import GameTable from "@/app/ui/GameTable";
import { importPGN, getGamesForPlayer, getWinLossByQuarter, getWinLossByColour, getWinLossByColourECO, getWinLossByQuarterRD } from "@/app/lib/dataProcessing";
import WinLossByQuarterChart from './ui/WinLossByQuarterChart';
import WinLossByColourChart from './ui/WinLossByColourChart';
import WinLossByColourECOChart from './ui/WinLossByColourECOChart';
import WinLossByQuarterRDChart from './ui/WinLossByQuarterRDChart';

interface PgnHeader {
  name: string;
  value: string;
}

interface ParsedGame {
  id: number;
  headers: PgnHeader[];
}

interface ResultCounts {
  wins: number;
  draws: number;
  losses: number;
}

interface ResultsByGroup {
  [group: string]: ResultCounts;
}

interface ResultsByColourECO {
  [colour: string]: ResultsByGroup;
}

export default function Home() {  
  const [hasLoadedFile, setHasLoadedFile] = useState(false);
  const [gameList, setGameList] = useState<ParsedGame[]>([]);
  const [playerName, setPlayerName] = useState('');
  const playerNames = useMemo(() => {
    const names = new Set<string>();
    gameList.forEach(game => {
      game.headers.forEach(header => {
        if ((header.name === 'White' || header.name === 'Black') && header.value) {
          names.add(header.value);
        }
      });
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [gameList]);
  const playerGames = useMemo(
    () => getGamesForPlayer(gameList, playerName),
    [gameList, playerName]
  );
  const visibleGames = playerName ? playerGames : gameList;
  const winLossByQuarter = useMemo<ResultsByGroup>(
    () => getWinLossByQuarter(playerGames, playerName),
    [playerGames, playerName]
  );
  const winLossByColour = useMemo<ResultsByGroup>(
    () => getWinLossByColour(playerGames, playerName),
    [playerGames, playerName]
  );
  const winLossByColourECO = useMemo<ResultsByColourECO>(
    () => getWinLossByColourECO(playerGames, playerName),
    [playerGames, playerName]
  );
  const winLossByQuarterRD = useMemo(
    () => getWinLossByQuarterRD(playerGames, playerName),
    [playerGames, playerName]
  );

  const handleSelectFile = async (file: File) => {
    setHasLoadedFile(false);
    setGameList([]);
    setPlayerName('');
    const importedGames = await importPGN(file);
    setGameList(importedGames);
    setHasLoadedFile(true);
  }



  return (
    <main className="flex min-h-screen flex-col items-center p-24">      
    <h1 className="mb-6 rounded-xl bg-white p-6 text-center text-4xl font-bold tracking-tight shadow-lg">
      OTB Chess Tracker
    </h1>
    <InputFileSelect onSelectFile={handleSelectFile} />
    {hasLoadedFile && (
      <>
      <div className="my-3 w-full max-w-xl rounded-xl bg-white p-6 shadow-lg">
        <label htmlFor="playerName" className="mb-2 block font-medium">
          Player to analyze
        </label>
        {playerNames.length > 0 ? (
          <>
            <select
              id="playerName"
              value={playerName}
              onChange={event => setPlayerName(event.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <option value="">Choose a player</option>
              {playerNames.map(name => <option key={name} value={name}>{name}</option>)}
            </select>
            <p className="mt-2 text-sm text-gray-600">
              Choose the name exactly as it appears in the PGN.
            </p>
          </>
        ) : (
          <p className="text-sm text-gray-600">No player names were found in the PGN headers.</p>
        )}
      </div>
      <GameTable gameList={visibleGames} />
      </>
    )}
    {hasLoadedFile && playerName &&
      <>
      <div className="mt-4 grid w-full grid-cols-1 gap-4 lg:grid-cols-2">
        <WinLossByQuarterChart winLossByQuarter={winLossByQuarter} />
        <WinLossByColourChart winLossByColour={winLossByColour} />
        <WinLossByColourECOChart winLossByColourECO={winLossByColourECO} colour="White" />
        <WinLossByColourECOChart winLossByColourECO={winLossByColourECO} colour="Black" />
        { /* <WinLossByQuarterRDChart winLossByQuarterRD={winLossByQuarterRD} /> */ }
      </div>
      </>
    }
    </main>
  );
}
